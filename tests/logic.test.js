const test = require("node:test"), assert = require("node:assert");
const cfg = require("../config.json"), spec = require("./cases.json");
const L = require("../web/logic.js")({ thresholds: cfg.thresholds_days, caps: cfg.caps });
const ctx = { built: "2026-12-27", today: "2026-12-29" };
const P = (name, o = {}) => ({ name, ring: "Keep", state: "live", turn: true, turn_channel: "text", turn_date: "2026-12-10", days: 17, channel: "text", last: "2026-12-10", seen: "Close", since_me: 40, group: null, channels: { text: "2026-12-10" }, ...o });
const people = (list, acts = {}) => list.map((p) => L.derive(p, acts[p.name], ctx));
const names = (w) => w.items.map((p) => p.name);

test("ring rules match the shared cases", () => {
  const S = require("../web/logic.js")({ thresholds: spec.thresholds, caps: cfg.caps });
  for (const c of spec.cases) {
    assert.equal(S.classify(c.days, c.ring), c.state, JSON.stringify(c));
    assert.equal(S.seenAs(c.days), c.seen, JSON.stringify(c));
    assert.equal(S.urgent({ ...c }), c.urgent, JSON.stringify(c));
  }
});
const five = ["A", "B", "C", "D", "E"].map((n, i) => P(n, { since_me: 50 - i }));
test("done picks keep their place and pull nobody in", () => {
  const w = L.week(people(five, { B: { done: "2026-12-29" } }), ["A", "B", "C"], []);
  assert.deepEqual(names(w), ["A", "B", "C"]); assert.equal(w.done, 1); assert.equal(w.queue.length, 2); assert.equal(w.complete, false);
});
test("three done finishes the week", () => {
  const d = { done: "2026-12-28" }, w = L.week(people(five, { A: d, B: d, C: d }), ["A", "B", "C"], []);
  assert.equal(w.complete, true); assert.equal(w.items.length, 3); assert.equal(w.queue[0].name, "D");
});
test("one more adds exactly one, and stays after it's done", () => {
  const d = { done: "2026-12-28" }, w = L.week(people(five, { A: d, B: d, C: d }), ["A", "B", "C"], ["D"]);
  assert.deepEqual(names(w), ["A", "B", "C", "D"]); assert.equal(w.complete, false);
  const w2 = L.week(people(five, { A: d, B: d, C: d, D: d }), ["A", "B", "C"], []);
  assert.deepEqual(names(w2), ["A", "B", "C", "D"]); assert.equal(w2.complete, true);
});
test("snoozing swaps in the next person", () => {
  const w = L.week(people(five, { A: { snoozeUntil: "2027-01-10" } }), ["A", "B", "C"], []);
  assert.deepEqual(names(w), ["B", "C", "D"]);
});
test("empty, short and fully snoozed weeks don't break", () => {
  assert.deepEqual(L.week([], [], []).items, []); assert.equal(L.week([], ["Gone"], []).complete, false);
  assert.equal(L.week(people([P("A")]), ["A"], []).goal, 1);
  assert.equal(L.week(people([P("A")], { A: { snoozeUntil: "2027-02-01" } }), ["A"], []).items.length, 0);
});
test("someone moved out of rings leaves every list", () => {
  const l = people([P("A")], { A: { ring: "Out" } });
  assert.equal(L.week(l, ["A"], []).items.length, 0); assert.equal(L.needsYou(l).length, 0); assert.equal(L.urgent(l[0]), false);
});
test("logging clears a turn only if it's after they wrote", () => {
  const p = P("A"), log = (d) => L.derive(p, L.addLog({ name: "A" }, "call", d), ctx);
  assert.equal(log("2026-12-09").turn, true); assert.equal(log("2026-12-10").turn, false);
  const r = log("2026-12-28"); assert.equal(r.days, 0); assert.equal(r.last, "2026-12-28"); assert.equal(r.since_me, 0);
});
test("an older log never hides a newer one", () => {
  let a = L.addLog({ name: "A" }, "call", "2026-12-28"); a = L.addLog(a, "inperson", "2026-12-20");
  assert.equal(a.logged.date, "2026-12-28"); assert.equal(a.logs.length, 2);
  assert.equal(L.addLog(a, "call", "2026-12-28").logs.length, 2);
  assert.equal(L.addLog({ logged: { channel: "voice", date: "2026-10-16" } }, "call", "2026-12-28").logs.length, 2);
});
test("derive never changes its input", () => {
  const p = P("A"), before = JSON.stringify(p); L.derive(p, L.addLog({ ring: "Inner" }, "call", "2026-12-28"), ctx); assert.equal(JSON.stringify(p), before);
});
test("moving rings re-judges the state", () => {
  assert.equal(L.derive(P("A", { turn: false }), { ring: "Inner" }, ctx).state, "dormant");
});
test("headline follows the numbers", () => {
  assert.match(L.summary(people([P("A", { turn: false })])).head, /everyone/);
  assert.match(L.summary(people([P("A")])).head, /One reply is/);
  assert.doesNotMatch(L.summary(people([P("A", { ring: "Close" })])).head, /good/);
  assert.match(L.summary(people([P("A", { ring: "Close", turn: false, state: "dormant" })])).head, /1 person close to you has gone quiet/);
  assert.match(L.summary(people([P("A", { turn: false, state: "drifting" })])).head, /nobody's waiting/);
});
test("search is forgiving and ranks first names first", () => {
  const l = [P("Mary Anna"), P("Anna Cable"), P("Zoë Hill")];
  assert.deepEqual(L.search(l, "ann").map((p) => p.name), ["Anna Cable", "Mary Anna"]);
  assert.equal(L.search(l, "zoe h")[0].name, "Zoë Hill"); assert.equal(L.search(l, "qq").length, 0); assert.equal(L.search(l, " ").length, 3);
});
test("dates cross month and year ends", () => { assert.equal(L.addDays("2026-12-29", 14), "2027-01-12"); });

const saver = (write) => L.makeSaver({ write, sleep: () => Promise.resolve() });
test("a save retries, then succeeds", async () => {
  let n = 0; const s = saver(async () => { if (++n < 3) throw { code: "unavailable" }; });
  assert.deepEqual(await s.save("a", { x: 1 }), { ok: true }); assert.equal(n, 3);
});
test("a failed save falls back to the last saved copy", async () => {
  let ok = true; const s = saver(async () => { if (!ok) throw { code: "unavailable" }; });
  await s.save("a", { x: 1 }); ok = false;
  const r = await s.save("a", { x: 2 }); assert.equal(r.ok, false); assert.deepEqual(r.fallback, { x: 1 });
});
test("full storage doesn't retry", async () => {
  let n = 0; const s = saver(async () => { n++; throw { code: "quota_exceeded" }; }); assert.equal((await s.save("a", {})).ok, false); assert.equal(n, 1);
});
test("quick taps save the last one", async () => {
  const w = []; const s = saver(async (k, d) => { w.push(d.x); });
  await Promise.all([1, 2, 3].map((x) => s.save("a", { x }))); assert.equal(w.at(-1), 3);
});
