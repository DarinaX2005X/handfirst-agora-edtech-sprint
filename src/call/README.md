# The call to the ambulance

The learner speaks, types or chooses; a dispatcher answers, asks and understands. Everything runs in the
browser: no server, no key, no network. Nothing here dials a number.

| Part | What it does |
| --- | --- |
| `talk.ts`, `react.ts` | A whole call with a mouth and an ear. **A screen needs only this** |
| `call.ts` | The same call without sound: words in, words out. For the game and for tests |
| `dispatcher.ts` | What is known, what is missing, what comes next |
| `understand/` | From free speech to facts, in English and Vietnamese |
| `context.ts` | The same sentence in the light of the call: "it's out" after five blows on the back |
| `hearing/` | The speech recognition of all browsers behind one interface |
| `situations.ts` | Seven emergencies with their truth, their address and what changes in them |
| `answers.ts` | Four answers of one kind to every question, the true one to be found in the scene |
| `address.ts` | An address in its two halves: the street, and the number or what stands there |
| `lines/` | Every line of the dispatcher, the people of the street, the ill person, a doctor and the crew |
| `street.ts` | What the player says to the people around, and what they answer |
| `review.ts` | What was said at once, what only after a question, what never |

## On a screen

```tsx
"use client";
import { useTalk } from "@/call/react";

const { talk, call, state } = useTalk({ lang: "en", situation: "father", aloud: true });
```

- `talk.start()` from a click. The dispatcher picks up, speaks, and then the microphone opens by itself.
- `talk.notice` has to stand on the screen **before** `start()` when `aloud` is on: it says to whom the browser sends the sound of the voice.
- `talk.say(text)` for the text field, `talk.choose(id)` for one of `call.choices`. Both work at any time, also while the dispatcher speaks, and both are complete ways through the call.
- `talk.speak(true | false)` switches the microphone, `talk.done()` ends a turn at once.
- `talk.mute(true | false)` switches the voice of the dispatcher off and on.
- `talk.hangUp()` gives `"stay"` the first time (the dispatcher asks to stay on the line) and `"ended"` the second time, or at once when `call.mayHangUp` is true.

What to show:

| | |
| --- | --- |
| `call.scene` | What the learner sees and knows. It changes during the call: "She does not react any more" |
| `call.now.text` | What the dispatcher says. `call.now.parts[state.part]` is the sentence that sounds now, for `state.partMs` milliseconds. A part with `slot: "place"` is the address the caller gave: it is shown large and not spoken |
| `state.turn` | `dispatcher`, `learner` or `nobody` |
| `state.ear` | `stage` (`asking`: the browser asks for the microphone; `listening`), `voice` (somebody speaks right now), `words` so far |
| `state.failure` | Speaking does not work here. `FAILURE_WORDS[failure][lang]` says it, and typing goes on |
| `call.facts` | What the dispatcher has been told: `fact`, `short`, `fresh`, and `was` when it is not so any more and nobody has said it yet. Names in `FACT_NAMES` |
| `call.open` | What is still missing |
| `call.choices` | Four answers of one kind to what is asked now, in a new order every time. Nothing tells which is true |
| the first of them with `news` | Something has just happened: "Wait, she has just fallen down!" It stands apart, above the four. Whoever presses or says it makes the dispatcher drop his question; he comes back to it later |
| `call.asks` | What they are about: `street`, `number`, `near`, `awake`, `age`, `change`, … Four numbers can be laid out differently from four sentences |
| `call.log` | Everything that was said |
| `call.review` | After the end, see below |

`situation: null` is a free call: the learner tells whatever he likes. `own: "12 Hàng Bạc"` puts the learner's
own address into a situation; `own: ""` says that it is his own and still unknown to us.

### The end

`call.review.facts` has one entry for each fact that was needed: `when` is `"at-once"`, `"asked"`, `"never"`, or
`"no-time"` when the crew came before it (`stillAsked` is the question they interrupted),
`said` are the learner's own words, `right` is false when it was not what could be seen (a gasp taken for
breathing). `better` is one good way to say it all, with the place and the person of this call, as things stood at
its end: whoever choked and passed out is not "awake" any more. `placeAfter`:
milliseconds until the ambulance knew where to go. `place`: the address it was sent to at last, whether it was the
right one and when it was sure. `cost`: one sentence about what a wrong address has cost, or null. `changes`: what changed and whether the learner told it.
`weakest`: the choice that helped least, with the reason.

## In the game

```ts
import { createCall } from "@/call";

const call = createCall({ lang: "vi", situation: mySituation }); // the shape of `Situation`
call.onEvent((e) => { if (e.type === "dispatcher") play(e.utterance.parts); });
call.start();
await call.say("đường Nguyễn Trãi trước nhà thuốc có người ngất xỉu");
call.change({ id: "worse", after: 0, see, truth: { breathing: "none" }, tells: ["stopped-breathing"], say: [] });
call.quiet(); // nobody spoke for some seconds: while the player pushes, the dispatcher counts and goes on
```

What the player says to the people around goes through `hearStreet`, see `street.ts`.

### Where the answers come from

A situation brings the material, and the four answers are made from it:

```ts
const mine: Situation = {
  …, truth,
  address: { street, number, near },                 // what is true
  asks: {                                             // the true one first, then what one could mix it up with
    street: [here, roundTheCorner, …], number: [this, nextDoor, …], near: [thisShop, theShopOpposite, …],
  },
  hidden: { awake, breathing },                       // what nobody can know before looking closer, and what one sees then
};
```

A change (`changes`, or `call.change()` at any moment) brings its `news` in the words of the caller, what it makes true
and, if somebody has to look closer again, what is `hidden`. The four answers go on belonging to the question.
`news.test.ts` lets every change happen at every moment of every emergency and compares the buttons with the question
on the screen.

What is missing in `asks` is made from `truth`: ages, states of the person, dangers, numbers of people. As long as
something is hidden, "I do not know yet" is the right answer, and the dispatcher tells how to find it out. In a
scene that one walks through, `looks: "told"` leaves the looking to the player: `call.look("breathing")` opens what
was hidden. A wrong address is read back, and only the wrong half is asked for again. If nobody corrects it, the
crew stands somewhere else (`call.lost()`) and the dispatcher asks once more.

`npx tsx scripts/call/choices.ts en` prints all answers of all emergencies, `play.ts en father` a whole call.

## An example

What recognition gives, without any punctuation, and what comes back (`npx tsx scripts/call/talk.ts en free "…"`):

```text
D  Ambulance service. Where exactly are you?
L  come quickly please come quickly
D  I am here and I will help you. One breath. Now tell me where you are.
L  my father he fell down in the kitchen
D  At home, good. Which street and which number?
L  14 cheetham hill road
D  This is the address I have. 14 Cheetham Hill Road. Is it right?
L  yes
D  The ambulance is on its way. Is he awake? Does he answer you?
L  no he doesn't wake up
D  Is he breathing normally?
L  he makes strange sounds like snoring
D  Gasping now and then is not breathing. His heart has stopped. Put the phone on speaker …
L  what if i break his ribs
D  You cannot make it worse. A rib heals. Push on. …
```

## Understanding

`understand({ text, lang, asked })` gives `facts`, `unknown` (what the caller says not to know), `acts` (yes, afraid,
tired, "she has stopped breathing", …) and the caller's own words for each of them. `asked` matters: "no" means
nothing without the question.

The Vietnamese rules are written in real Vietnamese. `vi.words.ts` lets them meet words without tone marks, with
wrong ones and in chat shorthand.

People seldom name an illness: "his words come out as mush", "cục thịt nó chặn ngang họng". `cues.ts` puts such
pictures together from groups of words when the rules proper have found nothing.

`understand/sentences/` holds 1,768 sentences of frightened people, most of them written by somebody who has not seen the rules.
220 of them (`held-*.jsonl`) stay unread by whoever works on the rules: `scripts/call/score.ts en held` prints
only numbers. `score.ts en build` shows every mistake of the others, `choices.ts en` what is understood of every
sentence on the buttons, and `check:microphone` proves in a browser that the ear is open only when it may be.

What a sentence means only at this point of the call is added by `context.ts`: "she can't say a word" is a blocked
throat while somebody chokes and a lost consciousness everywhere else, "I don't think he's breathing" counts as no,
a child that cries is awake, and "breaths done" is no news about the breathing. `understand/address.ts` and `apart`
in `understand/index.ts` keep the names of streets out of the facts: Gò Vấp stumbles, and Burnside does not burn.

`readers.test.ts` holds what people who had not seen the rules typed into the call and what had gone wrong, and
`scripts/call/storm.ts` makes calls out of sentences in any order. `walks.test.ts` sends twelve kinds of people through every emergency and judges each instruction by the rules of the
lessons.

A language model may take the place of the rules: `model.understand` in `understand/index.ts` has the same
output, a time limit and a check of every value. It is switched off.

## Voices

`src/voice` plays recordings from `public/voice`. A line without one takes the same time in silence, so a screen
works before the voices are there. A recording knows its words: when a sentence is changed, the old recording is
silent instead of saying something else than the screen.

A text on a page that can be heard as well, for a lesson:

```tsx
import { useVoice } from "@/voice/react";

const line = useVoice(step.line, lang);
{line.there && <button aria-pressed={line.on} onClick={line.toggle}>…</button>}
```

`there` is false until exactly these words have a recording. One mouth serves the teacher and the dispatcher, so a
new line ends the old one. A short word while both hands are at work: `void voice().play([{ text }], lang)`;
`voice().busy` tells whether somebody speaks already. In a call `talk.mute(true)` switches the dispatcher's voice
off, `state.muted` tells it, and the words keep their time.

Hundreds of recordings do not come one by one. `src/voice/lists.ts` says which lines belong together: an emergency, a
lesson, a practice, the street of the game. While the site is built, `api/voice` puts each list into one file, and
`loadPack("call-father", "en")` brings it with one request. A line that is not in it is fetched by itself.

People in a scene are many mouths, each at its place:

```ts
import { crowd } from "@/voice";

const people = crowd();
await people.ready(texts, "vi");                 // behind the loading screen, before any click
people.unlock();                                 // from the first click
people.hear(camera.position, ahead);             // with every frame
const said = people.say("cook", W.cookRuns, "vi", () => cook.root); // null: show the words as before
```

`tools/voice/lines.ts` collects every spoken line of the site, `voices.json` says who speaks how, and `speak.py`
makes the files on an ordinary laptop, turns each one back into words and speaks again what cannot be understood.
`made.json` keeps what was measured. All voices are generated by speech models. No recording of a person was made for this project.
