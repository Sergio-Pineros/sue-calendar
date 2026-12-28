import "fake-indexeddb/auto";
import { voicePrompt, phrase } from "./voice";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  fresh,
  englishDate,
  voiceLabels,
  tagLabels,
  answerLabels,
  intentionLabels,
  blankCurve,
  stroke,
  remaining,
  toggleTimer,
  manual,
  suggest,
  lastCues,
  type Book,
  type Run,
} from "./model";
import { Vault, pack, unpack } from "./vault";
const iso = "2026-12-27";
const at = "2026-12-27T09:00:00.000Z";
const now = Date.parse(at);
const book: Book = {
  ...fresh(),
  days: {
    [iso]: {
      am: { value: 0, at },
      pm: { value: 95, at: "2026-12-27T20:00:00.000Z" },
    },
  },
};
test("zero is a real reading, and the latest explicit update wins", () => {
  assert.equal(manual(book.days[iso])?.state, "sharp");
  assert.equal(manual({ am: book.days[iso].am })?.state, "fried");
  assert.equal(
    manual(book.days[iso], { state: "steady", at: "2026-12-27T21:00:00.000Z" })
      ?.state,
    "steady",
  );
  assert.equal(manual(undefined), null);
});
test("strokes can run backwards without filling gaps", () => {
  const curve = stroke(stroke(blankCurve(), 18, 18, 0), 18, 2, 100);
  assert.deepEqual(
    [curve[0], curve[2], curve[10], curve[18], curve[20]],
    [null, 100, 50, 0, null],
  );
  assert.equal(stroke(curve, 20, 20, 70)[19], null);
});
test("recommendations age out, respect silence and learn only from useful sessions", () => {
  const b = fresh();
  b.days[iso] = { am: { value: 30, at } };
  assert.equal(suggest(b, iso, "Crear", [], now).duration, 5);
  assert.equal(suggest(b, iso, "Crear", [], now + 5 * 3600000).duration, 15);
  const session = {
    project: "Corto",
    started: at,
    energy: 15,
    minutes: 15 as const,
    elapsed: 900000,
    answer: "Me sirvió" as const,
    cue: "Toma tres",
  };
  b.days[iso].sessions = [session, session, { ...session, elapsed: 100 }];
  assert.equal(suggest(b, iso, "Crear", [], now).duration, 5);
  b.days[iso].sessions.push({ ...session, cue: "Volver a editar" });
  b.voice = "En silencio";
  assert.equal(suggest(b, iso, "Crear", [], now).duration, 15);
  assert.equal(suggest(b, iso, "Pausar", [], now).duration, 5);
  assert.equal(suggest(b, iso, "Crear", [], now).text, "");
  assert.equal(lastCues(b.days, iso)[0].cue, "Volver a editar");
});
test("timer handles sleep, pause and resume", () => {
  const t: Run = {
    project: "Prueba",
    started: at,
    minutes: 5,
    left: 300000,
    until: now + 300000,
  };
  const paused = toggleTimer(t, now + 30000);
  assert.equal(remaining(paused, now + 900000), 270000);
  const resumed = toggleTimer(paused, now + 900000);
  assert.equal(remaining(resumed, now + 901000), 269000);
  assert.equal(remaining(resumed, now + 1500000), 0);
});
test("journal survives reload, rejects stale writers and round-trips a private backup", async () => {
  const one = await Vault.connect(),
    stale = await Vault.connect();
  const b = structuredClone(book);
  const photo = "data:image/jpeg;base64,aW1hZ2U=";
  b.days[iso].photo = true;
  b.days[iso].note = "private note 72";
  await one.vault.save(b, { [iso]: photo });
  await assert.rejects(stale.vault.save(fresh()));
  stale.vault.close();
  one.vault.close();
  const { vault, book: loaded } = await Vault.connect();
  assert.deepEqual(loaded, b);
  assert.equal(await vault.photo(iso), photo);
  const original = await vault.snapshot(b);
  const file = await pack(original, "arboles-en-julio");
  assert.equal((await file.text()).includes("private note 72"), false);
  await assert.rejects(unpack(file, "other-password"));
  const restored = await unpack(file, "arboles-en-julio");
  assert.deepEqual(restored, original);
  await vault.save(fresh(), {}, true);
  await assert.rejects(vault.photo(iso));
  await vault.save(restored.book, restored.photos, true);
  assert.equal(await vault.photo(iso), photo);
  await vault.save(fresh(), { [iso]: null });
  await assert.rejects(vault.photo(iso));
  vault.close();
});

test("the experimental voice chooses from fixed options and can be silenced", () => {
  const prompt = voicePrompt("Crear", "Curiosa", 5);
  assert.match(prompt, /Create/);
  assert.match(prompt, /5-minute/);
  assert.equal(phrase("Crear", "Curiosa", 1), "What if you try two versions?");
  assert.equal(phrase("Crear", "Directa", 20), "");
  assert.equal(phrase("Pausar", "En silencio", 0), "");
});

test("English presentation preserves the stored journal vocabulary", () => {
  assert.equal(fresh().voice, "Cercana");
  assert.equal(voiceLabels.Cercana, "Warm");
  assert.equal(tagLabels.Descanso, "Rest");
  assert.equal(answerLabels["Me sirvió"], "It helped");
  assert.equal(intentionLabels.Crear, "Create");
  assert.equal(englishDate(iso, true), "December 27, 2026");
});
