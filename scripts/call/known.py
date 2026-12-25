"""Makes src/call/understand/vi.known.ts: the everyday syllables of Vietnamese.

    pip install wordfreq && python scripts/call/known.py

A word in this list means itself and is never read as a misspelt other word ("cầu" is not "cậu").
"""
import re
import unicodedata
from pathlib import Path
from wordfreq import top_n_list, zipf_frequency

OUT = Path(__file__).resolve().parents[2] / "src/call/understand/vi.known.ts"
MARKED = re.compile(r"[a-zà-ỹđ]+")


def bare(s: str) -> str:
    s = "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")
    return unicodedata.normalize("NFC", s.replace("đ", "d"))


words = set()
for w in top_n_list("vi", 60000):
    for x in MARKED.findall(w.lower()):
        x = unicodedata.normalize("NFC", x)
        # Two forms of one syllable are both in use: hoà and hòa.
        if bare(x) != x and len(x) <= 7 and zipf_frequency(x, "vi") >= 2.6:
            words.add(x)

lines, line = [], ""
for w in sorted(words, key=lambda w: (bare(w), w)):
    if len(line) + len(w) > 118:
        lines.append(line)
        line = ""
    line += (" " if line else "") + w
lines.append(line)
OUT.write_text(
    "/**\n * The everyday syllables of Vietnamese that carry a mark. Made by scripts/call/known.py from the word\n"
    " * frequencies of the package wordfreq (Robyn Speer, data under CC BY-SA 4.0; so is this list).\n */\n"
    "export const VI_KNOWN = `\n" + "\n".join(lines) + "\n`;\n",
    encoding="utf-8",
    newline="\n",
)
print(len(words), "syllables")
