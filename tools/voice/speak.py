"""Turns the lines of tools/voice/lines.ts into small MP3 files and the lists that src/voice reads.

    npx tsx tools/voice/lines.ts lines.json
    python tools/voice/speak.py lines.json --models <folder> [--lang vi] [--who dispatcher,man] [--minutes 4]

Everything runs on this computer, without an account. Nothing is played. It works in portions: after
--minutes it stops and says how much is left, and the next start goes on there. It needs `pip install -r
tools/voice/requirements.txt`, ffmpeg, and in the folder of the models:

    kokoro/model.onnx, kokoro/voices/<voice>.bin   onnx-community/Kokoro-82M-v1.0-ONNX          Apache 2.0
    refs/<name>.wav                                 made with tools/voice/patterns.py            see there
    small/    whisper for English                   Systran/faster-whisper-small                 MIT
    pho/      whisper for Vietnamese                quocphu/PhoWhisper-ct2-FasterWhisper, small  BSD-3
    turbo/    the second opinion                    deepdml/faster-whisper-large-v3-turbo-ct2    MIT

VieNeu-TTS v3 Turbo (Apache 2.0) loads itself at the first start.

Who speaks with which voice stands in voices.json. A line is spoken again only when its words or its voice
have changed. Every recording is turned back into words and compared with what should be said. What the
small recogniser doubts, the large one hears too. When both do not understand it, the line is spoken again
with other chance, up to --tries times, and the best one stays. What was measured is kept in made.json, and
`--report` prints it.
"""

import argparse
import collections
import gc
import hashlib
import json
import os
import re
import subprocess
import sys
import time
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
    """A recogniser always works on thirty seconds, full or not. So it hears several recordings at once."""

    def __init__(self, folder):
        from faster_whisper import WhisperModel

        self.m = WhisperModel(str(folder), device="cpu", compute_type="int8", cpu_threads=4)

    def words(self, clips, lang, gap=1.0):
        out = [""] * len(clips)
        i = 0
        while i < len(clips):
            x, at, n, j = [np.zeros(4800, np.float32)], [], 0.3, i
            while j < len(clips) and (j == i or n + len(clips[j]) / 16000 + gap < 29):
                long = len(clips[j]) / 16000
                at.append((n, n + long))
                x += [clips[j], np.zeros(int(gap * 16000), np.float32)]
                n += long + gap
                j += 1
            seg, _ = self.m.transcribe(np.concatenate(x), language=lang, beam_size=2, condition_on_previous_text=False, word_timestamps=True)
            for s in seg:
                for w in s.words or []:
                    m = (w.start + w.end) / 2
                    k = min(range(len(at)), key=lambda k: max(at[k][0] - m, m - at[k][1], 0))
                    out[i + k] += w.word
            i = j
        return [o.strip() for o in out]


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


# What stands on the screen is not always what a voice can read.
READ = {
    "en": [(r"\b115\b", "one one five"), (r"\b18:47\b", "eighteen forty seven"), (r"Nguyễn Trãi", "Nwin Try"), (r"\b(\d+)-(\d+)\b", r"\1 to \2")],
    "vi": [(r"\b115\b", "một một năm"), (r"\b18:47\b", "mười tám giờ bốn mươi bảy"), (r"\b1[.,]5 cm\b", "một phẩy năm xăng ti mét"), (r"(\d+) ?cm\b", r"\1 xăng ti mét"), (r"\b100\b", "một trăm"), (r"\b120\b", "một trăm hai mươi"),
           (r"\b68\b", "sáu mươi tám"), (r"\b86\b", "tám mươi sáu"), (r"\b(\d)\b", lambda m: NUMBERS_VI[int(m[1])])],
}


def readable(text, lang):
    for a, b in READ[lang]:
        text = re.sub(a, b, text)
    # Dots in the middle are pauses.
    return re.sub(r"\.\.\.\s*$", ".", text).replace("...", ",")


def wrong(want, got, lang, marks=True):
    """The share of letters that differ, over whole words: "do not" and "don't" are nearly the same to it."""
    a, b = " ".join(plain(want, lang, marks)), " ".join(plain(got, lang, marks))
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1] / max(1, len(a))


def top(row, i):
    while i + 1 < len(row) and row[i + 1] > row[i]:
        i += 1
    return i


def pitch(x):
    """The middle height of the voice in Hz, and how far it goes up and down, in semitones."""
    w, hop = 1024, 320
    x = np.asarray(x, dtype=np.float64)
    if len(x) < w * 4:
        return 0, 0
    f = np.lib.stride_tricks.sliding_window_view(x, w)[::hop] * np.hanning(w)
    loud = np.sqrt((f**2).mean(1))
    f = f[loud > loud.max() * 0.08]
    # How much each piece is like itself a little later, corrected for the window.
    ac = np.fft.irfft(np.abs(np.fft.rfft(f, 2 * w)) ** 2)[:, :w]
    wc = np.fft.irfft(np.abs(np.fft.rfft(np.hanning(w), 2 * w)) ** 2)[:w]
    a, b = 16000 // 500, 16000 // 65
    r = (ac / ac[:, :1])[:, a:b] / (wc / wc[0])[a:b]
    best = r.max(1)
    # The first peak that is nearly as high as the highest, or it would fall by an octave.
    at = np.array([a + top(row, np.flatnonzero(row >= 0.9 * m)[0]) for row, m in zip(r, best)])
    hz = 16000 / at[best > 0.55]
    if len(hz) < 5:
        return 0, 0
    s = 12 * np.log2(hz / np.median(hz))
    return round(float(np.median(hz))), round(float(np.percentile(s, 90) - np.percentile(s, 10)), 1)


# ---------------------------------------------------------------- The work


def voice_of(voices, line):
    """The voice of a person in a state of mind. A pattern (`ref`) has the state of mind in it already."""
    own = dict(voices[line["lang"]][line["who"]])
    special = own.pop("moods", {}).get(line["mood"], {})
    if "voice" in special or "ref" in special:
        own = {k: v for k, v in own.items() if k not in ("voice", "ref")}
    v = {**own, **special}
    mood = {} if "ref" in v else voices["moods"].get(line["mood"], {})
    v["speed"] = round(v.get("speed", 1) * mood.get("speed", 1), 3)
    v["pitch"] = round(v.get("pitch", 0) + mood.get("pitch", 0), 2)
    v["loud"] = v.get("loud", 0) + mood.get("loud", 0)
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
    ap.add_argument("--minutes", type=float, default=10**9)
    ap.add_argument("--tries", type=int, default=4)
    ap.add_argument("--good", type=float, default=0.06, help="wrong letters that are still fine")
    ap.add_argument("--report", action="store_true")
    ap.add_argument("--bad", type=float, help="list what is worse than this")
    ap.add_argument("--write", action="store_true", help="only write the lists again")
    o = ap.parse_args()
    began = time.time()

    lines = json.loads(Path(o.lines).read_text("utf8"))
    voices = json.loads((HERE / "voices.json").read_text("utf8"))
    file = HERE / "made.json"
    made = json.loads(file.read_text("utf8")) if file.exists() else {}

    # Two people who say the same words need two files.
    taken = {}
    for x in lines:
        base = words_id(x.get("shown") or x["text"], x["lang"])
        x["voice"] = voice_of(voices, x)
        x["say"] = readable(x["text"], x["lang"])
        n, who = 1, json.dumps([x["voice"], x["say"]], sort_keys=True, ensure_ascii=False)
        while taken.setdefault((x["lang"], base, n), who) != who:
            n += 1
        x["id"] = f"{x['lang']}/{base}" + (f"-{n}" if n > 1 else "")
        x["mark"] = hashlib.sha1(who.encode()).hexdigest()[:10]

    if o.report:
        report(made, lines)
    if o.bad is not None:
        for i, x in {x["id"]: x for x in lines}.items():
            m = made.get(i)
            if m and m["wrong"] > o.bad:
                print(f"{m['wrong']:.2f} {i} {x['who']}/{x['mood']}, {m['tries']} tries: {x['say']}\n     heard: {m['heard']}")
    if o.report or o.bad is not None:
        return
    if o.write:
        return keep(made, lines, file)

    def open_lines():
        todo = {}
        for x in lines:
            if (o.lang and x["lang"] != o.lang) or (o.who and x["who"] not in o.who.split(",")) or (o.mood and x["mood"] not in o.mood.split(",")):
                continue
            m = made.get(x["id"])
            fresh = not m or m["mark"] != x["mark"] or not (OUT / f"{x['id']}.mp3").exists()
            if fresh or (m["wrong"] > o.good and m["tries"] < o.tries):
                todo[x["id"]] = (0 if fresh else m["tries"], x)
        # First everything once, then the doubtful ones again.
        return sorted(todo.values(), key=lambda t: (t[0] > 0, t[1]["lang"], t[1]["voice"]["engine"], t[1]["who"], t[1]["mood"]))

    todo = open_lines()
    print(f"{len(todo)} to speak", flush=True)
    if not todo:
        return keep(made, lines, file)
    lang, engine = todo[0][1]["lang"], todo[0][1]["voice"]["engine"]
    todo = [t for t in todo if t[1]["lang"] == lang and t[1]["voice"]["engine"] == engine][: o.limit]

    # Speak for a little more than half of the time, then hear it all.
    mouth = ENGINES[engine](o.models)
    takes = []
    for t, x in todo:
        if takes and time.time() - began > o.minutes * 60 * 0.6:
            break
        trial = OUT / f"{x['id']}.try.mp3"
        try:
            a, sr, pace = mouth.say(x["say"], x["voice"], t)
            save(np.asarray(a), sr, x["voice"], pace, trial)
        except Exception as e:  # noqa: BLE001  one bad take must not end a night's work
            print("   ", x["id"], e, flush=True)
            continue
        s = heard_samples(trial)
        takes.append({"x": x, "try": t, "file": trial, "s": s, "wrong": 9, "heard": ""})
    del mouth
    gc.collect()
    spoke = time.time() - began

    def hear(folder, some):
        if not some:
            return
        ear = Ear(o.models / folder)
        for k, heard in zip(some, ear.words([k["s"] for k in some], lang)):
            want, seconds = k["x"]["say"], len(k["s"]) / 16000
            # Tone marks are what a recogniser guesses first, so they count half.
            bad = (wrong(want, heard, lang) + wrong(want, heard, lang, False)) / 2 if lang == "vi" else wrong(want, heard, lang)
            letters = len(re.sub(r"\W", "", want))
            # Far too long means that it has stammered or added something.
            if seconds > 1.4 + letters * 0.17:
                bad += 0.3
            if bad < k["wrong"]:
                k["wrong"], k["heard"] = round(bad, 3), heard
        del ear
        gc.collect()

    hear("pho" if lang == "vi" else "small", takes)
    hear("turbo", [k for k in takes if k["wrong"] > o.good][: 40])
    better = 0
    for k in takes:
        x, m = k["x"], made.get(k["x"]["id"])
        same = m and m["mark"] == x["mark"]
        target = OUT / f"{x['id']}.mp3"
        if same and target.exists() and m["wrong"] <= k["wrong"] + 0.001:
            k["file"].unlink()
            m["tries"] = k["try"] + 1
            continue
        better += 1
        os.replace(k["file"], target)
        f0, span = pitch(k["s"])
        seconds = len(k["s"]) / 16000
        made[x["id"]] = {"mark": x["mark"], "ms": round(seconds * 1000), "wrong": k["wrong"], "heard": k["heard"], "f0": f0, "range": span, "pace": round(len(re.sub(r"\W", "", x["say"])) / max(0.1, seconds), 1), "tries": k["try"] + 1}
        if k["wrong"] > 0.15:
            print(f"    {x['id']} {x['who']}/{x['mood']} wrong {k['wrong']:.2f} «{x['say']}» heard «{k['heard']}»", flush=True)
    keep(made, lines, file)
    print(f"{lang} {engine}: {len(takes)} spoken in {spoke:.0f} s, {better} kept, heard in {time.time() - began - spoke:.0f} s, {len(open_lines())} left", flush=True)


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
