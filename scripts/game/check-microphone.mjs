/**
 * Proves that in the game the microphone is open only while the player may speak, through a whole run of each
 * emergency and out of it by every way. In a real browser, with a stand-in for the microphone and for the
 * recognition of speech. Start the site first, then:
 *
 *     node scripts/game/check-microphone.mjs http://localhost:3100
 *
 * The stand-in takes a real (artificial) microphone track for every recognition and gives it back when the
 * recognition ends, so a live track means an open ear.
 */
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:3100";
const only = process.argv[3];
const browser = await chromium.launch({
  args: ["--mute-audio", "--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
});
const failed = [];

const standIn = () => {
  const mic = (window.mic = { started: 0, tracks: [], open: new Set() });
  class Recognition extends EventTarget {
    static async available() {
      return "unavailable";
    }
    start() {
      if (mic.open.has(this)) throw new DOMException("already started", "InvalidStateError");
      mic.started++;
      mic.open.add(this);
      this.wanted = true;
      navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
        this.tracks = stream.getTracks();
        mic.tracks.push(...this.tracks);
        if (!this.wanted) return this.finish();
        this.onstart?.();
        this.onaudiostart?.();
      });
    }
    finish() {
      this.wanted = false;
      for (const t of this.tracks ?? []) t.stop();
      if (mic.open.delete(this)) this.onend?.();
    }
    stop() {
      setTimeout(() => this.finish(), 60);
    }
    abort() {
      this.finish();
    }
  }
  window.SpeechRecognition = window.webkitSpeechRecognition = Recognition;
};

const state = (page) => page.evaluate(() => ({ started: window.mic.started, live: window.mic.tracks.filter((t) => t.readyState === "live").length, open: window.mic.open.size }));
const live = (page) => page.waitForFunction(() => window.mic.tracks.some((t) => t.readyState === "live"), null, { timeout: 30000 });
const closed = async (page, wait = 400) => {
  await page.waitForTimeout(wait);
  const s = await state(page);
  return s.live === 0 && s.open === 0;
};
/** The sign with the button to turn it off. */
const sign = (page) => page.getByRole("button", { name: "The microphone is on" });
const press = (page, name) => page.getByRole("button", { name }).first().evaluate((el) => el.click());

/** Goes into the street, until something has happened. Time runs as fast as the machine can count. */
async function enter(page, level, arrive = () => page.goto(`${base}/game?measure`)) {
  await arrive();
  await page.getByRole("button", { name: "Go out into the street" }).waitFor({ timeout: 90000 });
  await page.waitForFunction(() => !document.querySelector("[data-stage]"), null, { timeout: 60000 }).catch(() => undefined);
  await page.waitForTimeout(800);
  await page.getByRole("radio", { name: level }).click();
  await press(page, "Go out into the street");
  await page.waitForFunction(() => !!window.run);
  await run(page, () => window.run.phase === "down", 60);
  await run(page, () => false, 3);
}
/** Lets the run go on, without waiting for the clock, until `done` is true. */
const run = (page, done, seconds, act) =>
  page.evaluate(
    ([done, seconds, act]) => {
      const r = window.run, stage = r.stage, f = (0, eval)(`(${done})`), a = act ? (0, eval)(`(${act})`) : null;
      // Everybody moves as always, only no picture is drawn.
      stage.frame = (dt) => {
        stage.time += dt;
        for (const x of stage.all) x.write(stage.crowd);
      };
      try {
        for (let i = 0; i < seconds * 60; i++) {
          if (r.over || f()) return true;
          a?.(r);
          r.update(1 / 60);
        }
        return f();
      } finally {
        delete stage.frame;
      }
    },
    [done.toString(), seconds, act?.toString()],
  );
/** Dials, answers aloud. The call begins only after two seconds of ringing. */
async function speakAloud(page) {
  await page.evaluate(() => {
    const r = window.run;
    r.noticed = true;
    r.takePhone();
    for (const d of r.number) r.call.press(d);
    r.call.dial();
  });
  await page.waitForFunction(() => window.run.call?.stage === "talk", null, { timeout: 15000 });
  const before = await state(page);
  if (before.started) throw new Error("the microphone was opened before anybody pressed");
  await page.getByRole("button", { name: "Speak", exact: true }).click();
  if ((await state(page)).started) throw new Error("the microphone was opened before the notice was accepted");
  await page.getByRole("button", { name: "Speak", exact: true }).click();
  await live(page);
}
const speaker = async (page) => {
  await press(page, "Turn on the speaker");
  await press(page, "Put it down");
};

async function check(name, act) {
  if (only && !name.includes(only)) return;
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, permissions: ["microphone"] });
  const page = await context.newPage();
  await page.addInitScript(standIn);
  try {
    const told = await act(page);
    // Long enough for anything that would open it again by itself.
    const good = (await closed(page, 2500)) && told !== false;
    const s = await state(page);
    if (!good || !s.started) failed.push(name);
    console.log(`${good && s.started ? "ok  " : "FAIL"} ${name}: ${s.live} live, ${s.open} open, started ${s.started}${told === false ? ", and it did not do what it should" : ""}`);
  } catch (error) {
    failed.push(name);
    console.log(`FAIL ${name}: ${error.message.split("\n")[0]}`);
  }
  await context.close();
}

/** One act of a player who knows what to do. */
const helps = {
  Easy: (r) => {
    const o = (id) => r.view.options.find((x) => x.id === id);
    const q = r.view.question;
    if (q) return q.answers.find((a) => (r.body.heart === "beats" && !q.tall ? /^Yes/ : /^(No, not|A man|We )/).test(a.label.en))?.run();
    if (o("clear")) return o("clear").run();
    const next = r.view.options.find((x) => x.next && x.id !== "push" && x.id !== "keep" && x.id !== "call") ?? o("push");
    if (next && r.mode !== "push") next.run();
    if (r.pushes) r.press(Math.floor(r.now * 3.7) % 2 === 0);
  },
  Medium: (r) => {
    const o = (id) => r.view.options.find((x) => x.id === id);
    if (r.mode === "hit") {
      r.press(Math.floor(r.now * 1.6) % 2 === 0);
      if (r.five >= 5) o("switch")?.run();
    } else (o("blows") ?? o("go"))?.run();
  },
  Hard: (r) => {
    const o = (id) => r.view.options.find((x) => x.id === id);
    const q = r.view.question;
    if (q) return q.answers.find((a) => /^(Two people|Pressure)/.test(a.label.en))?.run();
    if (r.mode === "hit") r.press(true);
    else (o("press") ?? o("go"))?.run();
  },
};
const place = (page) => page.evaluate(() => window.run.call.tell("86 Nguyen Trai"));

for (const level of ["Easy", "Medium", "Hard"]) {
  await check(`${level}: a whole run, to its end`, async (page) => {
    await enter(page, level);
    await speakAloud(page);
    const seen = await sign(page).isVisible();
    await place(page);
    await speaker(page);
    // The answer of the dispatcher, and then the ear is open again.
    await live(page);
    await run(page, () => false, 20, helps[level]);
    // With the hands at work the ear stays open, and the sign stays on the screen.
    const working = await page.evaluate(() => ({ on: window.run.over || !!window.run.view.phone?.ear.on }));
    const still = (await page.evaluate(() => window.run.over)) || (await sign(page).isVisible());
    const over = await run(page, () => window.run.over, 500, helps[level]);
    await page.waitForTimeout(600);
    const gone = !(await sign(page).isVisible());
    if (!(seen && working.on && still && over && gone))
      console.log(`     sign ${seen}, open while the hands work ${working.on}, sign meanwhile ${still}, reached the end ${over}, sign gone ${gone}; ${await page.evaluate(() => `${window.run.phase} ${window.run.mode} ${window.run.view.options.map((o) => o.id)} ${window.run.log.map((e) => e.act)}`)}`);
    return seen && working.on && still && over && gone;
  });
  await check(`${level}: nothing is done until the end`, async (page) => {
    await enter(page, level);
    await speakAloud(page);
    await place(page);
    await speaker(page);
    await live(page);
    await run(page, () => window.run.phase === "crew", 500);
    const quiet = await closed(page);
    return (await run(page, () => window.run.over, 200)) && quiet;
  });
  await check(`${level}: the phone is put away without the speaker`, async (page) => {
    await enter(page, level);
    await speakAloud(page);
    await press(page, "Put it down");
    const off = await closed(page);
    return off && !(await sign(page).isVisible());
  });
}

await check("the button of the sign", async (page) => {
  await enter(page, "Easy");
  await speakAloud(page);
  await sign(page).click();
  const off = await closed(page);
  // The dispatcher goes on talking, and nobody listens again.
  await page.getByPlaceholder("In your own words").fill("a man has collapsed");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(9000);
  return off;
});
await check("the way out of the game", async (page) => {
  await enter(page, "Easy");
  await speakAloud(page);
  // First back to the choice of place and level, and from there to the site.
  await page.getByRole("button", { name: "Leave" }).click();
  await page.getByRole("button", { name: "Go out into the street" }).waitFor({ timeout: 20000 });
  const off = await closed(page);
  await page.getByRole("link", { name: "Leave" }).click();
  await page.waitForURL(`${base}/`, { timeout: 60000 });
  return off;
});
await check("back in the browser, as a visitor who came from the first page", async (page) => {
  await enter(page, "Medium", async () => {
    await page.goto(`${base}/`);
    await page.waitForFunction(() => !document.querySelector("[data-stage]"), null, { timeout: 90000 });
    await page.locator('a[href="/game"]').first().evaluate((el) => el.click());
    await page.waitForURL(`${base}/game`, { timeout: 60000 });
    await page.evaluate(() => history.replaceState(history.state, "", "/game?measure"));
  });
  await speakAloud(page);
  await page.goBack();
  await page.waitForURL(`${base}/`, { timeout: 60000 });
});
await check("the run begins anew", async (page) => {
  await enter(page, "Easy");
  await speakAloud(page);
  // The end of a run offers the next one; here the old run is replaced while its call goes on.
  await page.evaluate(() => (window.old = window.run));
  await page.evaluate(() => window.run.end());
  await page.getByRole("button", { name: "Once more" }).click({ timeout: 20000 });
  await page.waitForFunction(() => window.run && window.run !== window.old, null, { timeout: 20000 });
  return await page.evaluate(() => window.old.call.stage === "ended" && !window.run.call);
});
await check("the run breaks", async (page) => {
  await enter(page, "Hard");
  await speakAloud(page);
  await page.evaluate(() => {
    window.run.happen = () => {
      throw new Error("broken on purpose");
    };
  });
  await page.getByRole("button", { name: "Go out into the street" }).waitFor({ timeout: 20000 });
});
await check("the tab is hidden and shown again", async (page) => {
  await enter(page, "Easy");
  await speakAloud(page);
  const show = (hidden) =>
    page.evaluate((hidden) => {
      Object.defineProperty(document, "visibilityState", { value: hidden ? "hidden" : "visible", configurable: true });
      Object.defineProperty(document, "hidden", { value: hidden, configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    }, hidden);
  await show(true);
  const off = await closed(page);
  await show(false);
  await page.waitForTimeout(3000);
  return off;
});
await check("the page is left and comes back", async (page) => {
  await enter(page, "Easy");
  await speakAloud(page);
  await page.evaluate(() => dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true })));
  const off = await closed(page);
  await page.evaluate(() => dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
  await page.waitForTimeout(3000);
  return off;
});

// A browser that does not want to close must not hold up whoever waits for the result.
await Promise.race([browser.close(), new Promise((go) => setTimeout(go, 8000))]);
if (failed.length) {
  console.log(`\n${failed.length} failed: ${failed.join("; ")}`);
  process.exitCode = 1;
} else console.log("\nThe microphone is closed after every way out.");
process.exit();
