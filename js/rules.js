/* כללי ההתאמה. פונקציות טהורות: תשובות ומסלול נכנסים, קבוצה וסיבות יוצאות. */
globalThis.MIMUN = globalThis.MIMUN || {};

(function (M) {
  const known = v => v !== undefined && v !== null && v !== "unknown";
  const MIL = 1000000;
  const SENIORITY = { m12: [0, 12], m24: [12, 24], m30: [24, 30], more: [30, Infinity] };
  const TURNOVER = { t2: [0, 2 * MIL], t3: [2 * MIL, 3 * MIL], t12: [3 * MIL, 12 * MIL], t22: [12 * MIL, 22 * MIL], t100: [22 * MIL, 100 * MIL], more: [100 * MIL, Infinity] };

  /* ערכים מספריים נשמרים כטווח [מ, עד] */
  function range(field, a) {
    if (field === "seniority") return a.stage === "not_started" ? [0, 0] : SENIORITY[a.stage];
    if (field === "turnover") {
      if (a.stage === "not_started") return [0, 0];
      return TURNOVER[a.turnover];
    }
  }

  function detailsOf(a) {
    const s = M.sectors.find(s => s.key === a.activity);
    return s && s.details ? s.details.map(d => d[0]) : [];
  }

  /* true, false או undefined כשאי אפשר לדעת */
  function test(c, a) {
    const v = c.value;
    if (c.field === "activity") {
      if (!known(a.activity)) return undefined;
      let hit = v.includes(a.activity) || v.includes(a.detail);
      if (!hit && !known(a.detail) && detailsOf(a).some(d => v.includes(d))) return undefined;
      return c.op === "in" ? hit : !hit;
    }
    if (["lte", "gte", "gt", "between"].includes(c.op)) {
      const r = range(c.field, a);
      if (!r) return undefined;
      if (c.op === "lte") return r[1] <= v ? true : r[0] >= v ? false : undefined;
      if (c.op === "gte") return r[0] >= v ? true : r[1] <= v ? false : undefined;
      if (c.op === "gt") return r[1] > v;
      return r[0] < v[1] && r[1] > v[0];
    }
    const x = a[c.field];
    if (!known(x)) return undefined;
    return c.op === "in" ? v.includes(x) : !v.includes(x);
  }

  /* האם התנאי חל בכלל: true, false או undefined */
  function applies(c, a) {
    if (c.skipFor && Object.entries(c.skipFor).some(([f, vals]) => vals.includes(a[f]))) return false;
    if (!c.when) return true;
    for (const [f, vals] of Object.entries(c.when)) {
      if (!known(a[f])) return undefined;
      if (!vals.includes(a[f])) return false;
    }
    return true;
  }

  /* התקרה כטווח: [נמוכה, גבוהה] */
  function capRange(cap, a) {
    if (!cap) return null;
    if (cap.type === "fixed") return [cap.value, cap.value];
    if (cap.type === "byEntity") {
      const x = cap.values[a.entity];
      if (x) return [x, x];
      const all = Object.values(cap.values);
      return [Math.min(...all), Math.max(...all)];
    }
    if (cap.type === "byPurpose") {
      if (known(a.purpose)) { const x = cap.values[a.purpose] || cap.other; return [x, x]; }
      const all = Object.values(cap.values).concat(cap.other);
      return [Math.min(...all), Math.max(...all)];
    }
    const r = range("turnover", a) || [0, Infinity];
    return r.map(t => Math.max(cap.fixed, t * cap.percentOfTurnover / 100));
  }

  const day = d => new Date(d + "T23:59:59");

  M.evaluate = function (track, a, today) {
    today = today || new Date();
    const out = { track, group: "match", ask: [], check: [], ok: [], fail: [], cap: null, canApply: false };
    const age = (today - new Date(track.checkedAt + "T00:00:00")) / 86400000;
    const stale = age > M.settings.staleAfterDays;
    const expired = track.apply.validUntil && today > day(track.apply.validUntil);

    for (const c of track.conditions) {
      if (c.kind === "case_by_case") {
        const show = !c.only || Object.entries(c.only).every(([f, vals]) => vals.includes(a[f]) || (vals.includes("unknown") && !known(a[f])));
        if (show) out.check.push(c.ask);
        continue;
      }
      const on = applies(c, a);
      if (on === false) continue;
      const result = test(c, a);
      if (c.kind === "verified") {
        const lapsed = c.validUntil && today > day(c.validUntil);
        if (lapsed) { out.ask.push(c.ask); continue; }
        if (result === false && on) out.fail.push(c.fail);
        else if (result === true) { if (c.ok && on && !(c.field === "turnover" && a.stage === "not_started")) out.ok.push(c.ok); }
        else out.ask.push(c.ask);
      } else if (result === true) out.ask.push(c.ask);
    }

    const amount = known(a.amount) ? a.amount : null;
    const cap = capRange(track.amount.cap, a);
    let partial = false;
    if (amount !== null) {
      if (track.amount.min && amount < track.amount.min) out.fail.push(M.say("הסכום המזערי במסלול הוא {min}", { min: M.money(track.amount.min) }));
      if (cap && amount > cap[1]) { partial = true; out.cap = cap[1]; }
      else if (cap && amount > cap[0]) out.ask.push(track.amount.cap.type === "byEntity" ? "מה התקרה לסוג העוסק שלך?" : "התקרה תלויה במחזור או במטרת המימון. האם היא מכסה את הסכום שביקשת?");
      /* כשסוג העוסק לא ברור, לא מציגים סכום מדויק כהבטחה */
      if (partial && cap[0] !== cap[1]) out.ask.push("מה התקרה המדויקת במקרה שלך?");
    }

    if (stale) out.ask.unshift("המידע לא נבדק לאחרונה. כדאי לוודא את כל התנאים באתר הקרן.");
    if (expired) out.ask.unshift("מועד ההגשה שפורסם עבר. האם אפשר עדיין להגיש?");

    if (out.fail.length) out.group = "excluded";
    else if (!track.apply.shown || stale || expired || out.ask.length) out.group = "contact";
    else if (partial) out.group = "partial";
    out.canApply = (out.group === "match" || out.group === "partial") && !!track.apply.url;
    return out;
  };

  M.evaluateAll = (a, today) => M.tracks.filter(t => t.visible).map(t => M.evaluate(t, a, today));
  /* שפות. המפתח של כל תרגום הוא המשפט בעברית. משפט בלי תרגום יוצג בעברית. */
  M.languages = { he: ["עברית", "he-IL"], en: ["English", "en-GB"], ru: ["Русский", "ru-RU"], fr: ["Français", "fr-FR"], es: ["Español", "es-ES"], am: ["አማርኛ", "am-ET"] };
  M.lang = "he";
  M.tr = M.tr || {};
  M.say = function (s, vars) {
    let out = (M.tr[M.lang] || {})[s] || s;
    for (const [k, v] of Object.entries(vars || {})) out = out.replaceAll("{" + k + "}", v);
    return out;
  };
  M.number = n => new Intl.NumberFormat(M.languages[M.lang][1], { useGrouping: "always" }).format(n);
  M.money = n => M.lang === "en" ? "₪" + M.number(n) : M.number(n) + "\u00a0₪";
  M.known = known;
})(MIMUN);
