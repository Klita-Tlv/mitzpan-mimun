/* בדיקות. הרצה: node tests/run.js */
const path = require("path"), assert = require("assert");
["data/tracks.js", "data/sectors.js", "js/rules.js", "js/questions.js"].forEach(f => require(path.join(__dirname, "..", f)));
const M = globalThis.MIMUN;
const NOW = new Date("2026-12-22T12:00:00");
const run = (a, now = NOW) => Object.fromEntries(M.evaluateAll(a, now).map(r => [r.track.id, r]));
let n = 0;
const t = (name, f) => { f(); n++; console.log("✓", name); };

t("תקינות המאגר", () => {
  const kinds = ["verified", "case_by_case", "unpublished", "conflict"];
  const fields = M.questions.map(q => q.id).concat("seniority");
  const keys = new Set(M.sectors.flatMap(s => [s.key, ...(s.details || []).map(d => d[0])]));
  for (const tr of M.tracks) {
    assert(/^https:/.test(tr.info) && /^\d{4}-\d\d-\d\d$/.test(tr.checkedAt), tr.id);
    for (const c of tr.conditions) {
      assert(kinds.includes(c.kind) && c.ask, tr.id);
      if (c.kind !== "case_by_case") assert(fields.includes(c.field), tr.id + " " + c.field);
      if (c.kind === "verified") assert(c.fail, tr.id); else assert(!c.fail, tr.id + ": רק verified יכול לפסול");
      if (c.field === "activity") c.value.forEach(v => assert(keys.has(v), v));
    }
  }
  assert.equal(M.tkumaTowns.length, 47); assert.equal(new Set(M.tkumaTowns).size, 47);
  assert.equal(M.tracks.length, 12);
});
t("בית קפה בשדרות: תקומה מתאים לבדיקה", () => {
  const r = run({ stage: "not_started", activity: "hospitality", detail: "food", purpose: "setup", amount: 300000, region: "tkuma", town: "שדרות", entity: "licensed" }).tkuma;
  assert.equal(r.group, "match"); assert(r.canApply);
});
t("אולם אירועים במרכז: הקרן לתיירות מפנה לקרן", () => {
  const r = run({ stage: "more", activity: "hospitality", detail: "events_hall", purpose: "invest", amount: 400000, region: "other", turnover: "t12" })["marom-tourism"];
  assert.equal(r.group, "contact"); assert(!r.canApply);
});
t("נגרייה, 150,000: זרקור חלקי עד 100,000", () => {
  const r = run({ stage: "more", activity: "industry", purpose: "equipment", amount: 150000, region: "other", entity: "licensed", turnover: "t2" })["spark-zarkor"];
  assert.equal(r.group, "partial"); assert.equal(r.cap, 100000);
});
t("מסחר מעל 100 מיליון, בלי מילואים: רק קרן נתן, כפנייה לקרן", () => {
  const r = run({ stage: "more", activity: "trade", purpose: "invest", amount: 500000, region: "other", reserve: "no", entity: "company", turnover: "more" });
  assert(Object.values(r).every(x => x.group === (x.track.id === "natan" ? "contact" : "excluded")));
});
t("ותק 24-30: ניצוץ וזרקור מפנים לקרן", () => {
  const r = run({ stage: "m30", activity: "health", amount: 30000, turnover: "t2", entity: "licensed" });
  assert.equal(r["spark-nitzotz"].group, "contact"); assert.equal(r["spark-zarkor"].group, "contact");
});
t("חנות שמוכרת רק באינטרנט נשארת מסחר ונפסלת בקרן נתן", () => {
  const a = { stage: "not_started", activity: "trade", purpose: "setup", online: "only", sole: "yes" };
  assert.equal(run(a).natan.group, "excluded"); assert.equal(run({ ...a, online: "partly" }).natan.group, "contact"); assert.equal(run({ ...a, online: "no" }).natan.group, "match");
});
t("עסק פעיל לא נפסל בקרן נתן לפי ותק", () => assert.equal(run({ stage: "more", activity: "health" }).natan.group, "contact"));
t("40,000: פוסל את הגליל ואת JFNA", () => {
  const r = run({ stage: "more", activity: "industry", amount: 40000, region: "galilee" });
  assert.equal(r.galil.group, "excluded"); assert.equal(r["koret-jfna"].group, "excluded");
});
t("תקרת תקומה לפי מחזור", () => {
  const a = { stage: "more", activity: "industry", purpose: "invest", amount: 700000, region: "tkuma", town: "שדרות", entity: "company" };
  assert.equal(run({ ...a, turnover: "t22" }).tkuma.group, "match");
  const p = run({ ...a, turnover: "t2" }).tkuma;
  assert.equal(p.group, "partial"); assert.equal(p.cap, 500000);
  assert.equal(run({ ...a, turnover: "t12" }).tkuma.group, "contact");
});
t("'עדיין לא ידוע' לא פוסל אף מסלול", () => {
  const a = Object.fromEntries(M.questions.map(q => [q.id, "unknown"]));
  a.stage = "more"; assert(Object.values(run(a)).filter(r => !["spark-nitzotz", "ogen-jupiter"].includes(r.track.id)).every(r => r.group === "contact"));
});
t("אחרי 60 יום בלי בדיקה הכול מפנה לקרן", () => {
  const a = { stage: "not_started", activity: "health", purpose: "setup", amount: 100000, region: "tkuma", town: "שדרות", sole: "yes", entity: "licensed" };
  assert(Object.values(run(a, new Date("2027-03-15"))).every(r => ["contact", "excluded"].includes(r.group)));
});
t("תנאי המילואים מפסיק לסנן ב-2027", () => {
  const a = { stage: "more", activity: "health", reserve: "no" };
  assert.equal(run(a)["koret-reserve"].group, "excluded"); assert.equal(run(a, new Date("2027-01-02"))["koret-reserve"].group, "contact");
});
t("רהב מוסתר", () => assert(!run({}).hasOwnProperty("ogen-rahav")));
t("השאלון תמיד מסתיים, בכל צירוף אקראי", () => {
  let seed = 7; const rnd = k => (seed = (seed * 48271) % 2147483647) % k; let max = 0, sum = 0; const N = 4000;
  for (let i = 0; i < N; i++) {
    let ans = {}, w, steps = 0;
    while ((w = M.walk(ans, NOW)).next) {
      assert(++steps < 14); const q = w.next, o = M.optionsOf(q, w.answers).concat(q.list ? q.list() : []);
      ans = { ...w.answers, [q.id]: q.type === "number" && rnd(4) ? (rnd(90) + 1) * 10000 : o[rnd(o.length)][0] };
    }
    assert.deepEqual(M.walk(w.answers, NOW).answers, w.answers); max = Math.max(max, steps); sum += steps;
  }
  console.log("  מספר שאלות: ממוצע", (sum / N).toFixed(1), "מרבי", max);
});
t("כל המשפטים מתורגמים לחמש השפות", () => {
  const { all } = require("./strings.js");
  for (const l of Object.keys(M.languages)) if (l !== "he") {
    const missing = all.filter(s => !M.tr[l][s]), extra = Object.keys(M.tr[l]).filter(s => !all.includes(s));
    assert.deepEqual([missing, extra], [[], []], l);
  }
});
console.log(n + " בדיקות עברו");
