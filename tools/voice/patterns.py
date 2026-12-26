"""Makes the patterns for people who are afraid, in a hurry or weak: a few seconds each, once.

    pip install crispasr numpy soundfile
    python tools/voice/patterns.py <voxcpm2-q8_0.gguf> <models>/refs [name ...]

The voice that speaks all lines (VieNeu, see speak.py) has no dial for a state of mind, but it speaks as its
pattern does, also in another language. VoxCPM2 (Apache 2.0, the file from cstr/voxcpm2-GGUF) follows a
description in words. On a laptop it needs two to five minutes for one sentence, so it makes only these.
No living person's voice is in them: every voice is made up from its description. VoxCPM2 puts a mark into
its sound that tells a machine that it is synthetic, and this stays in.
"""

import os
import sys
import time

import numpy as np
import soundfile as sf

PEOPLE = {
    "relative-afraid": ("A woman in her twenties, very frightened, voice shaking, close to tears, speaking fast", "Please, somebody help my dad! He just fell down, and I don't know what to do!"),
    "man-urgent": ("A man in his forties, rough low voice, loud and urgent, speaking fast", "Hey, over here! Somebody has fallen down, we need help right now!"),
    "woman-worried": ("A woman in her forties, worried and excited, loud warm voice, speaking quickly", "Oh my God, what happened to him? He was fine just a minute ago!"),
    "ill-man-weak": ("A sick man of sixty, very weak and breathless, speaking slowly and quietly with pauses", "My chest hurts. It feels so heavy. I can hardly breathe."),
    "old-woman-worried": ("An old woman of seventy five, thin trembling voice, worried", "What is the matter with him? Poor man, he looks so pale."),
    "young-woman-afraid": ("A young woman, screaming for help, terrified, high voice", "He can't breathe! He is choking! Please do something, quickly!"),
    "young-man-urgent": ("A young man of twenty, nervous, bright voice, speaking fast", "I am calling the ambulance now! Tell me the address, quick!"),
    "ill-woman-weak": ("A sick woman of fifty, weak and tired, speaking slowly and quietly, short of breath", "I feel so dizzy. Everything is turning. Please stay with me."),
    "eater-relieved": ("A man of thirty, out of breath, exhausted and deeply relieved", "I can breathe again. I really thought that was the end."),
}
SEED = 11


def main():
    from crispasr import Session

    model, out, *only = sys.argv[1:]
    os.makedirs(out, exist_ok=True)
    s = Session(model, n_threads=4)
    s.set_tts_steps(8)
    for name, (how, words) in PEOPLE.items():
        file = os.path.join(out, f"{name}-en-{SEED}.wav")
        if (only and name not in only) or os.path.exists(file):
            continue
        began = time.time()
        s.set_tts_seed(SEED)
        a = s.synthesize(f"({how}){words}")
        sf.write(file, a / max(1e-4, np.abs(a).max()) * 0.7, s.output_sample_rate())
        print(f"{name}: {len(a) / s.output_sample_rate():.1f} s in {time.time() - began:.0f} s", flush=True)


if __name__ == "__main__":
    main()
