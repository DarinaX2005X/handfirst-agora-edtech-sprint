<div align="center">

<a href="https://handfirst.vercel.app"><img src="docs/cover.jpg" width="100%" alt="Handfirst: a woman pushes on a cushion at home, and the same woman pushes on the chest of a man in the street"></a>

# Handfirst

First aid you learn with your own hands. A website for people who have never taken a course, for those who took one years ago, and for the trainers who teach them.

**[Open Handfirst](https://handfirst.vercel.app)** &nbsp;·&nbsp; [First lesson](https://handfirst.vercel.app/lessons/cardiac-arrest) &nbsp;·&nbsp; [Emergency call](https://handfirst.vercel.app/call) &nbsp;·&nbsp; [The game](https://handfirst.vercel.app/game) &nbsp;·&nbsp; [Tiếng Việt](https://handfirst.vercel.app/vi)

</div>

https://github.com/user-attachments/assets/63fd0d1d-f96d-4d16-bc4d-164dfdde8ace

You understand a skill in about five minutes. Then you kneel down, push on a cushion, and the camera of your laptop counts your pushes and tells you what to change. Later you use what you have learned on a street in Ho Chi Minh City or Lisbon, where somebody goes down in front of you.

Everything runs in the browser, in English and Vietnamese, with no account and nothing to install.

## Try it

**In one minute.** Open [the first lesson](https://handfirst.vercel.app/lessons/cardiac-arrest), go to the step *Speed* and push on the chest with the space bar. The site shows your speed. It is right between 100 and 120 pushes a minute.

**With your hands.** Put a firm cushion on the floor and the laptop in front of it. Go to the last step of the lesson, *Practise*, and choose the camera. After a few even pushes the number begins to count, and the site says whether you are too slow, too fast or bend your arms. If you only want to watch, press *Watch an example*.

**In the street.** Open [the game](https://handfirst.vercel.app/game), choose *Easy* and walk along the lit stones. After a few seconds somebody near you needs help. The dispatcher will ask for the street and the house number, and both are on the walls around you.

## What is in it

<img src="docs/lessons.jpg" width="100%" alt="The page My lessons: nine lessons by topic, each with its picture and state">

| | |
| --- | --- |
| **Nine lessons** | Chest compressions for an adult, a child and a baby, the defibrillator, heavy bleeding, back blows, abdominal thrusts, a choking baby, turning somebody onto the side. Each has its own room and at least one task that only this skill needs. |
| **Practice at home** | Seven skills on a cushion, a towel or a chair. The camera, or a phone under the cushion, counts and corrects while you push. |
| **The emergency call** | You talk to a dispatcher in your own words, by voice or by typing. Seven emergencies, and one that you make up. Nothing is ever dialled. |
| **The game** | A 3D street in Ho Chi Minh City or Lisbon, with people who help, panic and give bad advice. The dispatcher asks where you are, and the answer hangs on a wall around you. Three levels, and a look back at every decision with its time. |
| **My lessons** | What you have done, where you stopped and which skill is fading. The site asks again after 3, 10, 30 and 90 days. |
| **Together** | Two to six people train one rescue around one laptop. |
| **For trainers** | A class with a link and a code. The trainer sees who has practised, what most people still do wrong, and when it is time for the next course. |

<img src="docs/game.jpg" width="100%" alt="The game: a man lies on an evening street in Ho Chi Minh City, people stand around him">

## How it works

```mermaid
flowchart TB
  subgraph Browser["In the browser"]
    direction TB
    camera["Camera"] --> points["MediaPipe<br/>points of the body"]
    camera --> motion["Movement in a<br/>small grey picture"]
    points --> judges["Judges: pushes, speed,<br/>pauses, straight arms"]
    motion --> judges
    judges --> advice["Advice on the screen<br/>and by voice"]
    voice["Your words"] --> facts["Facts: place, age,<br/>breathing, bleeding"]
    facts --> dispatcher["Dispatcher:<br/>next question or order"]
    stage["Figures, rooms and street<br/>computed by code, three.js"]
  end
  Browser -- "only for classes:<br/>a first name and results" --> server["Next.js on Vercel"] --> db["SQLite at Turso"]
```

**Counting pushes.** `src/practice` makes a small grey copy of every camera picture and looks for the parts that go down and up together. MediaPipe finds the body and says whose movement it is and where the hands are. The first even pushes teach the counter how strongly this person presses in this picture, so it needs no calibration. The pictures are thrown away in the browser and never sent. On films of people it had never seen it counted 62 of 69 pushes, and none too many.

**Understanding a call.** `src/call` turns free speech into facts with rules in both languages, without a language model. That makes the answer instant, free of charge and predictable, and the next order always follows from a guideline. The price is work: every new way to say something is a rule and a test. A language model can take the place of the rules through one function.

**Drawing people.** No model, texture or motion was bought or downloaded. `scripts/figures` computes every body from distance fields, `src/stage` bends it with its own solver and lights it with two tones. A pose is written the way one would say it: where the hips, hands and feet are. Tests measure where the heel of the hand lies and whether the camera can see it.

**No waiting later.** One loading screen prepares everything a page can show and draws every state once out of sight. After that no switch loads or compiles anything.

**Speaking.** About 1,500 lines were recorded ahead with open speech models and checked by speech recognition. If the words of a line change, its old recording stays silent.

| Folder | What is there |
| --- | --- |
| `src/lessons`, `src/words`, `src/data` | The medical steps with their sources, all texts in both languages, numbers and addresses |
| `src/lesson`, `src/shelf`, `src/landing`, `src/ui` | The screens |
| `src/stage` | Figures, rooms, light and poses |
| `src/practice` | Camera, phone sensors and the judges of each skill |
| `src/call`, `src/voice` | The dispatcher, speech recognition and the recorded voices |
| `src/game` | The street, its people, the three emergencies and the look back |
| `src/class` | Classes, families and the page for trainers |

`src/practice`, `src/call` and `src/class` have their own README with the details.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```sh
git clone https://github.com/DarinaX2005X/handfirst-agora-edtech-sprint.git
cd handfirst-agora-edtech-sprint
npm install
npm run dev
```

Open http://localhost:3100. No key and no setting is needed. Classes are kept in the file `.data/classes.db`, and everything a learner does stays in the browser. The camera, the microphone and the sensors of a phone work on `localhost` and on addresses with `https`.

For a build as on the published site use `npm run build` and `npm start`. `npm run check` runs the types, the linter and the tests. [.env.example](.env.example) explains the settings for publishing, and [src/class/README.md](src/class/README.md) goes through publishing on Vercel step by step.

## Good to know

- Handfirst is for practising. In a real emergency call the ambulance: 115 in Vietnam, 112 in Europe, 911 in the United States.
- Practise on a cushion and never on a healthy person.
- The depth of a push and a certificate belong to a course with a trainer.
- Speech recognition comes from your browser. Where it has none, you type.

## Thanks to

**In the product:** [Next.js](https://nextjs.org), [React](https://react.dev), [three.js](https://threejs.org), [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) and the [libSQL client](https://github.com/tursodatabase/libsql-client-ts) (MIT), [MediaPipe](https://github.com/google-ai-edge/mediapipe) with its models for body and hands (Apache 2.0), the fonts [Phudu](https://github.com/duongtrtype/DTPhudu) and [Signika](https://github.com/googlefonts/Signika) (SIL OFL 1.1) through [Fontsource](https://fontsource.org), word lists from [wordfreq](https://github.com/rspeer/wordfreq) (CC BY-SA 4.0) and [SCOWL](http://wordlist.aspell.net/) (its own notice), edge smoothing after FXAA by Timothy Lottes. The site runs on [Vercel](https://vercel.com), classes are kept at [Turso](https://turso.tech).

**Voices:** [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), [VieNeu-TTS v3 Turbo](https://huggingface.co/pnnbao-ump/VieNeu-TTS-v3-Turbo) and [VoxCPM2](https://huggingface.co/openbmb/VoxCPM2) (Apache 2.0), run with kokoro-onnx, [ONNX Runtime](https://onnxruntime.ai) and CrispASR (MIT), checked with [faster-whisper](https://github.com/SYSTRAN/faster-whisper) (MIT) and [PhoWhisper](https://github.com/VinAIResearch/PhoWhisper) (BSD-3-Clause). All voices are generated by speech models, and no recording of a person was made for this project.

**Films for testing the camera:** films of the U.S. Armed Forces through [DVIDS](https://www.dvidshub.net) (public domain), [one by Robert Jensterle](https://commons.wikimedia.org/wiki/File:Temeljni_postopki_o%C5%BEivljanja_in_uporaba_defibrilatorja_(HQ).webm) (CC BY 3.0) and [one by Universiteit van Nederland](https://commons.wikimedia.org/wiki/File:Hoe_moet_je_reanimeren_-_EHBO.webm) (CC BY-SA 4.0). Only numbers computed from them are in the repository. All of them are listed in [src/practice/CREDITS.md](src/practice/CREDITS.md).

**Medical sources:** the guidelines of [Resuscitation Council UK](https://www.resus.org.uk), the [European Resuscitation Council](https://www.erc.edu), [ANZCOR](https://www.anzcor.org), the American Heart Association and the [IFRC](https://www.ifrc.org), first aid advice of [St John Ambulance](https://www.sja.org.uk/first-aid-advice/), the [British Red Cross](https://www.redcross.org.uk/first-aid) and the [NHS](https://www.nhs.uk), and for Vietnam the Ministry of Health and the hospitals and newspapers named beside each step. All sources with their links are in [src/data/sources.ts](src/data/sources.ts). The texts are written in my own words, and the rights stay with the publishers.

**Development:** TypeScript, [Playwright](https://playwright.dev) (Apache 2.0), [Vitest](https://vitest.dev), ESLint, tsx, esbuild, meshoptimizer (MIT), Python, NumPy, SoundFile and FFmpeg. AI coding assistants: Claude Code and Codex.

## Licence

The code and the texts are under the [MIT licence](LICENSE). Parts made by others keep their own licences, see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
