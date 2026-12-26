"""Turns the lines of tools/voice/lines.ts into small MP3 files and the lists that src/voice reads.

    npx tsx tools/voice/lines.ts lines.json
    python tools/voice/speak.py lines.json --models <folder> [--lang vi] [--who dispatcher,man] [--limit 20]

Everything runs on this computer, without an account. Nothing is played. Needs `pip install -r
tools/voice/requirements.txt`, ffmpeg, and in the folder of the models:

    kokoro/model.onnx, kokoro/voices/<voice>.bin   onnx-community/Kokoro-82M-v1.0-ONNX   (Apache 2.0)
    refs/<name>.wav                                 made with tools/voice/patterns.py     (see there)
    turbo/                                          deepdml/faster-whisper-large-v3-turbo-ct2 (MIT)

VieNeu-TTS v3 Turbo (Apache 2.0) loads itself at the first start.

Who speaks with which voice stands in voices.json. A line is spoken again only when its words or its voice
have changed. Every recording is turned back into words and compared with what should be said; when it does
not fit, the line is spoken again with other chance, up to --tries times, and the best one stays. What was
measured is kept in made.json, and `--report` prints it.
"""

import argparse
import collections
import hashlib
import json
import os
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

os.environ.setdefault("OMP_NUM_THREADS", "4")
import numpy as np
import soundfile as sf

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / "public" / "voice"
RATE = 24000


def words_id(text, lang):
    """The same as `wordsId` in src/voice/index.ts."""
    h = 0x811C9DC5
    for c in f"{lang} {unicodedata.normalize('NFC', text)}":
        h = ((h ^ ord(c)) * 0x01000193) & 0xFFFFFFFF
    digits = "0123456789abcdefghijklmnopqrstuvwxyz"
    s = ""
    while h:
        h, r = divmod(h, 36)
        s = digits[r] + s
    return s or "0"


assert (words_id("Ép tim", "vi"), words_id("Push", "en")) == ("j2ant7", "1sxxcra")


# ---------------------------------------------------------------- Speaking


class Kokoro:
    def __init__(self, models):
        import onnxruntime as ort
        from kokoro_onnx import Kokoro as K

        voices = models / "kokoro" / "voices.npz"
        if not voices.exists():
            np.savez(voices, **{f.stem: np.fromfile(f, dtype=np.float32).reshape(-1, 1, 256) for f in (models / "kokoro" / "voices").glob("*.bin")})
        o = ort.SessionOptions()
        o.intra_op_num_threads = 4
        self.k = K.from_session(ort.InferenceSession(str(models / "kokoro" / "model.onnx"), o, providers=["CPUExecutionProvider"]), str(voices))

    def say(self, text, v, seed):
        # The same words always sound the same here. Another try changes the pace by a hair.
        name = v["voice"]
        style = self.k.get_voice_style(name) if isinstance(name, str) else sum(self.k.get_voice_style(n) * w for n, w in name.items())
        british = (name if isinstance(name, str) else next(iter(name)))[0] == "b"
        a, sr = self.k.create(text, voice=style, speed=v.get("speed", 1) * (1 + 0.03 * seed), lang="en-gb" if british else "en-us")
        return a, sr, 1.0


class VieNeu:
    def __init__(self, models):
        from vieneu import Vieneu

        self.v = Vieneu()
        self.refs = models / "refs"

    def say(self, text, v, seed):
        np.random.seed(seed + 1)
        who = {"ref_audio": str(self.refs / f"{v['ref']}.wav")} if "ref" in v else {"voice": v["voice"]}
        a = self.v.infer(text, temperature=v.get("chance", 0.7), **who)
        # The pace is set afterwards: this voice has no dial for it.
        return np.asarray(a, dtype=np.float32), 48000, v.get("speed", 1)


ENGINES = {"kokoro": Kokoro, "vieneu": VieNeu}


# ---------------------------------------------------------------- Sound


def trim(a, sr):
    """Takes away the silence around the words, and leaves a breath of it."""
    w = int(sr * 0.01)
    level = np.sqrt(np.convolve(a.astype(np.float64) ** 2, np.ones(w) / w, "same") + 1e-12)
    loud = np.flatnonzero(level > max(level.max() * 0.018, 1e-4))
    if not len(loud):
        return a
    i, j = max(0, loud[0] - int(sr * 0.03)), min(len(a), loud[-1] + int(sr * 0.09))
    a = a[i:j].copy()
    for n, side in ((int(sr * 0.008), 1), (int(sr * 0.05), -1)):
        ramp = np.linspace(0, 1, n)
        if side == 1:
            a[:n] *= ramp
        else:
            a[-n:] *= ramp[::-1]
    return a


# The line of a telephone: no lows, no highs, everything equally loud, a little rough.
PHONE = "highpass=f=320:p=2,lowpass=f=3300:p=2,acompressor=threshold=-24dB:ratio=5:attack=4:release=90:makeup=6,equalizer=f=1500:t=q:w=1:g=3,asoftclip=type=tanh:threshold=0.8"
ROOM = "highpass=f=70"


def save(a, sr, v, pace, file):
    """Pace, pitch, loudness, then MP3. Returns how long it is."""
    chain = []
    pitch = 2 ** (v.get("pitch", 0) / 12)
    if abs(pace - 1) > 0.005 or abs(pitch - 1) > 0.002:
        chain.append(f"rubberband=tempo={pace:.4f}:pitch={pitch:.4f}:formant=preserved:pitchq=quality")
    chain.append(PHONE if v.get("phone") else ROOM)
    chain.append(f"loudnorm=I={-17 + v.get('loud', 0)}:TP=-1.5:LRA=11")
    chain.append("alimiter=limit=0.85")
    raw = trim(a, sr).astype(np.float32).tobytes()
    file.parent.mkdir(parents=True, exist_ok=True)
    out = ["-ar", "16000", "-b:a", "24k"] if v.get("phone") else ["-ar", str(RATE), "-b:a", "40k"]
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-af", ",".join(chain), "-ac", "1", *out, "-map_metadata", "-1", str(file)], input=raw, check=True)
    x = heard_samples(file)
    return len(x) / 16000


def heard_samples(file):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(file), "-f", "f32le", "-ar", "16000", "-ac", "1", "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, dtype=np.float32)


# ---------------------------------------------------------------- Measuring


class Ear:
    def __init__(self, models):
        from faster_whisper import WhisperModel

        self.m = WhisperModel(str(models / "turbo"), device="cpu", compute_type="int8", cpu_threads=4)

    def words(self, x, lang):
        # Short sounds need silence around them, or the recogniser makes something up.
        x = np.concatenate([np.zeros(8000, np.float32), x, np.zeros(12000, np.float32)])
        seg, _ = self.m.transcribe(x, language=lang, beam_size=3, condition_on_previous_text=False, without_timestamps=True)
        return " ".join(s.text.strip() for s in seg)


NUMBERS = "zero one two three four five six seven eight nine ten eleven twelve".split()
NUMBERS_VI = "không một hai ba bốn năm sáu bảy tám chín mười".split()
SAME = {"vô": "vào", "mà": "mà", "ừ": "ừ", "hả": "hả", "colour": "color", "metres": "meters", "centimetres": "centimeters", "ok": "okay"}


def plain(s, lang, marks=True):
    s = unicodedata.normalize("NFC", s.lower().replace("’", "'"))
    s = re.sub(r"(\d+)", r" \1 ", re.sub(r"[^\w\s']", " ", s)).replace("'", "")
    out = []
    for w in s.split():
        if w.isdigit() and int(w) < 11:
            w = (NUMBERS if lang == "en" else NUMBERS_VI)[int(w)]
        w = SAME.get(w, w)
        if not marks:
            w = "".join(c for c in unicodedata.normalize("NFD", w) if not unicodedata.combining(c)).replace("đ", "d")
        out.append(w)
    return out


def wrong(want, got, lang, marks=True):
    """The share of letters that differ, over whole words: "do not" and "don't" are nearly the same to it."""
    a, b = " ".join(plain(want, lang, marks)), " ".join(plain(got, lang, marks))
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1] / max(1, len(a))


def pitch(x):
    import librosa

    f, _, _ = librosa.pyin(np.asarray(x), fmin=65, fmax=520, sr=16000, frame_length=1024, hop_length=320)
    f = f[~np.isnan(f)]
    if len(f) < 5:
        return 0, 0
    s = 12 * np.log2(f / np.median(f))
    return round(float(np.median(f))), round(float(np.percentile(s, 90) - np.percentile(s, 10)), 1)


# ---------------------------------------------------------------- The work


def voice_of(voices, line):
    """The voice of a person in a state of mind: what the person has, and on top what the mood does to it."""
    who = voices[line["lang"]].get(line["who"]) or voices[line["lang"]]["*"]
    mood = dict(voices["moods"].get(line["mood"], {}))
    own = dict(who)
    special = own.pop("moods", {}).get(line["mood"], {})
    v = {**own, **special}
    v["speed"] = round(own.get("speed", 1) * special.get("speed", mood.get("speed", 1)), 3)
    v["pitch"] = round(own.get("pitch", 0) + special.get("pitch", mood.get("pitch", 0)), 2)
    v["loud"] = own.get("loud", 0) + special.get("loud", mood.get("loud", 0))
    return v


def report(made, lines):
    by = collections.defaultdict(list)
    for x in lines:
        m = made.get(x["id"])
        if m:
            by[x["lang"], x["who"]].append(m)
    for (lang, who), ms in sorted(by.items()):
        med = lambda k: sorted(m[k] for m in ms)[len(ms) // 2]
        bad = sum(m["wrong"] > 0.15 for m in ms)
        print(f"{lang} {who:13}{len(ms):4} lines, {sum(m['ms'] for m in ms) / 1000:6.0f} s, {med('f0'):4} Hz, melody {med('range'):4}, {med('pace'):4} letters/s, not understood {bad:3}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("lines")
    ap.add_argument("--models", type=Path, required=True)
    ap.add_argument("--lang")
    ap.add_argument("--who")
    ap.add_argument("--mood")
    ap.add_argument("--limit", type=int, default=10**9)
    ap.add_argument("--tries", type=int, default=4)
    ap.add_argument("--good", type=float, default=0.06, help="wrong letters that are still fine")
    ap.add_argument("--report", action="store_true")
    ap.add_argument("--bad", type=float, help="list what is worse than this")
    o = ap.parse_args()

    lines = json.loads(Path(o.lines).read_text("utf8"))
    voices = json.loads((HERE / "voices.json").read_text("utf8"))
    file = HERE / "made.json"
    made = json.loads(file.read_text("utf8")) if file.exists() else {}

    # Two people who say the same words need two files.
    taken = {}
    for x in lines:
        base = words_id(x.get("shown") or x["text"], x["lang"])
        x["voice"] = voice_of(voices, x)
        n, who = 1, json.dumps([x["voice"], x["text"]], sort_keys=True)
        while taken.setdefault((x["lang"], base, n), who) != who:
            n += 1
        x["id"] = f"{x['lang']}/{base}" + (f"-{n}" if n > 1 else "")
        x["mark"] = hashlib.sha1(who.encode()).hexdigest()[:10]

    if o.report:
        report(made, lines)
    if o.bad is not None:
        for x in lines:
            m = made.get(x["id"])
            if m and m["wrong"] > o.bad:
                print(f"{m['wrong']:.2f} {x['id']} {x['who']}/{x['mood']}: {x['text']}\n     heard: {m['heard']}")
    if o.report or o.bad is not None:
        return

    todo = {}
    for x in lines:
        if (o.lang and x["lang"] != o.lang) or (o.who and x["who"] not in o.who.split(",")) or (o.mood and x["mood"] not in o.mood.split(",")):
            continue
        if made.get(x["id"], {}).get("mark") != x["mark"] or not (OUT / f"{x['id']}.mp3").exists():
            todo[x["id"]] = x
    todo = sorted(todo.values(), key=lambda x: (x["lang"], x["voice"]["engine"], x["who"], x["mood"]))[: o.limit]
    print(f"{len(todo)} to speak", flush=True)

    ear = Ear(o.models) if todo else None
    engines = {}
    for n, x in enumerate(todo, 1):
        v = x["voice"]
        if v["engine"] not in engines:
            engines.clear()  # one voice in memory at a time
            engines[v["engine"]] = ENGINES[v["engine"]](o.models)
        best = None
        target = OUT / f"{x['id']}.mp3"
        for t in range(o.tries):
            trial = target.with_suffix(f".try{t}.mp3")
            try:
                a, sr, pace = engines[v["engine"]].say(x["text"], v, t)
                seconds = save(np.asarray(a), sr, v, pace, trial)
            except Exception as e:  # noqa: BLE001  one bad take must not end a night's work
                print("   ", x["id"], e, flush=True)
                continue
            s = heard_samples(trial)
            heard = ear.words(s, x["lang"])
            # Tone marks are what a recogniser guesses first, so they count half.
            bad = (wrong(x["text"], heard, x["lang"]) + wrong(x["text"], heard, x["lang"], False)) / 2 if x["lang"] == "vi" else wrong(x["text"], heard, "en")
            letters = len(re.sub(r"\W", "", x["text"]))
            speech = letters / max(0.1, seconds)
            # Far too long means that it has stammered or added something.
            if seconds > 1.2 + letters * 0.16:
                bad += 0.3
            if best is None or bad < best["wrong"] - 0.001:
                best = {"wrong": round(bad, 3), "heard": heard, "ms": round(seconds * 1000), "pace": round(speech, 1), "try": t, "x": s}
            if bad <= o.good:
                break
        if not best:
            continue
        os.replace(target.with_suffix(f".try{best['try']}.mp3"), target)
        for f in target.parent.glob(f"{target.stem}.try*.mp3"):
            f.unlink()
        f0, span = pitch(best.pop("x"))
        made[x["id"]] = {"mark": x["mark"], "ms": best["ms"], "wrong": best["wrong"], "heard": best["heard"], "f0": f0, "range": span, "pace": best["pace"], "tries": best["try"] + 1}
        if n % 10 == 0 or n == len(todo):
            keep(made, lines, file)
        print(f"{n}/{len(todo)} {x['id']} {x['who']}/{x['mood']} {best['ms']} ms, {f0} Hz, wrong {best['wrong']:.2f}" + (f"  «{x['text']}» heard «{best['heard']}»" if best["wrong"] > 0.15 else ""), flush=True)
    keep(made, lines, file)


def keep(made, lines, file):
    """Writes what src/voice reads, and throws away the recordings of lines that nobody says any more."""
    now = {x["id"] for x in lines}
    for i in [i for i in made if i not in now]:
        del made[i]
        (OUT / f"{i}.mp3").unlink(missing_ok=True)
    file.write_text(json.dumps(dict(sorted(made.items())), ensure_ascii=False, separators=(",", ":")).replace('},"', '},\n"') + "\n", "utf8", newline="\n")
    for lang in ("en", "vi"):
        table = {x["key"]: [x["id"].split("/")[1], made[x["id"]]["ms"]] for x in lines if x["lang"] == lang and made.get(x["id"], {}).get("mark") == x["mark"]}
        OUT.mkdir(parents=True, exist_ok=True)
        (OUT / f"{lang}.json").write_text(json.dumps(table, ensure_ascii=False, separators=(",", ":")), "utf8", newline="\n")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf8")
    main()
