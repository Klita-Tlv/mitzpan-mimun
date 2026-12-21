/* מעבר בין מסכים והצגת תוצאות. התשובות נשמרות רק במשתנה answers, בזיכרון. */
{
  const M = MIMUN, T = M.text, say = M.say, $ = id => document.getElementById(id);
  let answers = {}, current = null, position = -1;

  /* בונה אלמנט. טקסט עובר תרגום לשפה הנוכחית, ונכנס תמיד כטקסט ולא כ־HTML */
  const el = (tag, props, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (k === "class") e.className = v; else if (k === "on") e.addEventListener("click", v); else e.setAttribute(k, v);
    }
    e.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false).map(k => typeof k === "string" ? say(k).replace(/ ₪/g, "\u00a0₪") : k));
    return e;
  };
  const date = s => M.lang === "he" ? s.split("-").reverse().map(Number).join(".") : new Intl.DateTimeFormat(M.languages[M.lang][1], { day: "numeric", month: "long", year: "numeric", calendar: "gregory" }).format(new Date(s + "T12:00:00")).replace(/\sг\.$/, " года");
  const show = id => { document.body.dataset.screen = id; for (const s of ["intro", "ask", "results"]) $(s).hidden = s !== id; reveal(); };
  /* בטלפון שורת השפות נגללת. מוודא שהשפה שנבחרה נראית */
  const reveal = () => { const b = document.querySelector("#langs [aria-pressed=true]"), bar = $("langs"); if (b) bar.scrollLeft += b.getBoundingClientRect().left + b.offsetWidth / 2 - bar.getBoundingClientRect().left - bar.clientWidth / 2; };
  const remember = n => { try { history.pushState({ n }, ""); } catch (e) { /* בלי היסטוריה עדיין אפשר לחזור בכפתור */ } };

  /* כמה שאלות יישארו לכל היותר, אם שאר התשובות יהיו "לא ידוע" */
  const estimate = a => {
    let w = M.walk(a);
    while (w.next) w = M.walk({ ...w.answers, [w.next.id]: w.next.id === "status" ? "skip" : w.next.id === "stage" ? "more" : "unknown" });
    return w.asked.length;
  };

  /* מציג את השאלה q, שכבר נענתה או שהיא הבאה בתור */
  function ask(q) {
    const walk = M.walk(answers);
    const i = walk.asked.indexOf(q), n = i < 0 ? walk.asked.length : i;
    const before = {}; walk.asked.slice(0, n).forEach(x => before[x.id] = walk.answers[x.id]);
    const total = Math.max(n + 1, estimate(answers));
    current = q; position = n;
    show("ask");
    $("ask").querySelector(".leaves").setAttribute("class", "leaves g" + Math.min(5, Math.ceil(n / total * 5.5)));
    $("ask").querySelector(".stem").style.strokeDashoffset = 44 * (1 - n / total);
    $("q-count").textContent = say(T.count, { n: n + 1, total });
    $("q-bar").style.width = Math.max(4, n / total * 100) + "%";
    $("q-title").textContent = say(M.titleOf(q, before));
    $("q-help").textContent = say(q.help || "");
    const chosen = walk.answers[q.id];
    const options = M.optionsOf(q, before).map(([key, label, hint]) =>
      el("button", { type: "button", class: "opt" + (["unknown", "not_listed", "skip"].includes(key) ? " unsure" : ""), "aria-pressed": chosen === key, on: () => answer(q, key) }, label, hint && el("small", {}, hint)));
    const list = el("div", { class: "opts" + (q.grid ? " grid" : ""), role: "group", "aria-labelledby": "q-title" }, options);
    $("q-body").replaceChildren(...(q.type === "choice" ? [list] : [entry(q, chosen), list]));
    /* מפעיל מחדש את אנימציית הכניסה */
    for (const x of ["q-title", "q-body"]) { $(x).style.animation = "none"; void $(x).offsetWidth; $(x).style.animation = ""; }
    $("q-title").focus({ preventScroll: true });
    scrollTo(0, 0);
  }

  function entry(q, chosen) {
    const error = el("p", { class: "error", id: "q-error", role: "alert" });
    let control, read;
    if (q.type === "select") {
      control = el("select", { id: "q-input", "aria-labelledby": "q-title", "aria-describedby": "q-error" }, el("option", { value: "" }, q.placeholder), q.list().map(([v, t]) => el("option", { value: v }, t)));
      if (q.list().some(o => o[0] === chosen)) control.value = chosen;
      read = () => control.value || (error.textContent = say(T.selectError), null);
    } else {
      control = el("input", { id: "q-input", type: "text", inputmode: "numeric", autocomplete: "off", maxlength: "13", "aria-label": say(T.amountLabel), "aria-describedby": "q-error" });
      const digits = () => control.value.replace(/\D/g, "").slice(0, 10);
      const pretty = () => { control.value = digits() ? M.number(+digits()) : ""; };
      if (typeof chosen === "number") { control.value = chosen; pretty(); }
      control.addEventListener("input", pretty);
      read = () => {
        const v = +digits();
        if (v) return v;
        error.textContent = say(T.amountError);
        return null;
      };
    }
    const submit = () => { error.textContent = ""; const v = read(); if (v === null) { control.setAttribute("aria-invalid", "true"); control.focus(); } else answer(q, v); };
    control.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); submit(); } });
    return el("div", { class: "entry" }, q.type === "select" ? control : el("div", { class: "field" }, control, el("span", { "aria-hidden": "true" }, q.suffix)), error, el("button", { type: "button", class: "go", on: submit }, T.next));
  }

  function answer(q, value) {
    const walk = M.walk({ ...answers, [q.id]: value });
    answers = walk.answers;
    remember(walk.asked.length);
    /* אחרי שינוי תשובה ממשיכים לשאלה הראשונה שחסרה, או חזרה לתוצאות */
    if (walk.next) ask(walk.next); else results();
  }

  function back() {
    const asked = M.walk(answers).asked;
    if (position > 0) ask(asked[position - 1]); else home();
  }
  function home() { show("intro"); $("intro-title").focus({ preventScroll: true }); scrollTo(0, 0); }

  const link = (url, text, cls) => el("a", { class: "go" + (cls || ""), href: url, target: "_blank", rel: "noopener noreferrer", "aria-label": say(text) + ", " + say(T.newTab) }, text);
  const dots = items => el("ul", { class: "dots" }, items.map(i => el("li", {}, i)));

  function card(r) {
    const t = r.track, contact = r.group === "contact";
    const terms = el("dl", { class: "terms" }, t.terms.map(([k, v]) => el("div", {}, el("dt", {}, k), el("dd", {}, v))));
    const inner = [
      r.ask.length ? [el("h4", {}, T.ask), dots(r.ask)] : null,
      r.check.length ? [el("h4", {}, T.check), dots(r.check)] : null,
      terms
    ].flat();
    return el("article", { class: "card " + r.group, "aria-labelledby": "t-" + t.id },
      r.cap ? el("span", { class: "tag" }, say(T.upTo, { cap: M.money(r.cap), amount: M.money(answers.amount) })) : null,
      el("h3", { id: "t-" + t.id }, t.name),
      el("p", { class: "by" }, t.operator),
      el("p", { class: "why" }, t.reason),
      r.ok.length ? el("div", {}, el("h4", {}, T.why), dots(r.ok)) : null,
      contact ? el("details", {}, el("summary", {}, T.more), inner) : inner,
      el("div", { class: "acts" },
        r.canApply ? link(t.apply.url, T.apply) : null,
        link(t.info, contact ? T.page : T.info, r.canApply ? " ghost" : "")),
      t.apply.note ? el("p", { class: "note" }, t.apply.note) : null,
      el("p", { class: "legal" }, say(T.legal, { d: date(t.checkedAt) })));
  }

  function results() {
    const walk = M.walk(answers), a = walk.answers, all = M.evaluateAll(a);
    const by = g => all.filter(r => r.group === g).sort((x, y) => x.ask.length - y.ask.length);
    const out = by("excluded"), n = all.length - out.length;
    show("results"); current = null; position = walk.asked.length;
    $("r-title").textContent = say(n > 1 ? T.found : n ? T.found1 : T.none, { n });
    $("r-sub").textContent = say(n ? T.foundSub : T.noneSub) + (M.lang === "he" ? "" : " " + say(T.translated));
    const parts = [];
    for (const g of ["match", "partial", "contact"]) {
      const list = by(g);
      if (list.length) parts.push(el("section", { class: "group", "aria-labelledby": "g-" + g }, el("h2", { id: "g-" + g }, T.groups[g][0]), el("p", {}, T.groups[g][1]), list.map(card)));
    }
    if (["oleh10", "oleh15", "returning"].includes(a.status)) {
      parts.push(el("section", { class: "card refer" }, el("h2", {}, M.referral.name), el("p", { class: "why" }, M.referral.text), a.status === "oleh15" ? el("p", {}, T.referOld) : null, el("div", { class: "acts" }, link(M.referral.url, T.referGo))));
    }
    if (out.length) parts.push(el("details", n ? {} : { open: "" }, el("summary", {}, say(out.length > 1 ? T.out : T.out1, { n: out.length })), el("ul", { class: "out" }, out.map(r => el("li", {}, el("strong", {}, say(r.track.name) + ", " + say(r.track.operator)), r.fail.map(x => say(x)).join(". ") + ".")))));
    $("r-cards").replaceChildren(...parts);
    $("r-answers").replaceChildren(...walk.asked.map(q => el("li", {}, el("span", {}, q.short, el("strong", {}, M.answerLabel(q, a))), el("button", { type: "button", class: "plain", "aria-label": say(T.change) + ": " + say(q.short), on: () => { remember(-2); ask(q); } }, T.change))));
    $("r-title").focus({ preventScroll: true });
    scrollTo(0, 0);
  }

  /* מסך הסיסמה. מסתיר את האתר ממי שהגיע במקרה. הקוד עצמו גלוי, ולכן זו לא הגנה על מידע סודי. */
  const hex = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
  async function checkWord(word) {
    const [salt, want] = M.site.gate.split(":");
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(word), "PBKDF2", false, ["deriveBits"]);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: hex(salt), iterations: 600000 }, key, 256));
    return hex(want).every((b, i) => b === bits[i]);
  }
  const setLocked = on => { document.body.classList.toggle("locked", on); $("gate").hidden = !on; $("welcome").hidden = on; };
  $("gate").addEventListener("submit", async e => {
    e.preventDefault();
    const input = $("gate-word");
    $("gate-error").hidden = true; $("gate-go").disabled = true;
    const ok = await checkWord(input.value.trim()).catch(() => false);
    $("gate-go").disabled = false;
    input.value = "";
    if (ok) { input.removeAttribute("aria-invalid"); setLocked(false); $("intro-title").focus({ preventScroll: true }); scrollTo(0, 0); }
    else { $("gate-error").hidden = false; input.setAttribute("aria-invalid", "true"); input.focus(); }
  });
  setLocked(!!M.site.gate);

  $("start").addEventListener("click", () => { const w = M.walk(answers); remember(w.asked.length); if (w.next) ask(w.next); else results(); });
  $("back").addEventListener("click", back);
  $("restart").addEventListener("click", () => { answers = {}; home(); });
  /* כפתור "אחורה" של הדפדפן חוזר שאלה אחת. בהיסטוריה נשמר רק מספר השלב, בלי תשובות. */
  addEventListener("popstate", () => {
    if (!$("results").hidden) { const asked = M.walk(answers).asked; ask(asked[asked.length - 1]); }
    else if (!$("ask").hidden) back();
  });

  /* קישור הדילוג מעביר מיקוד בלי לשנות את כתובת העמוד */
  document.querySelector(".skip").addEventListener("click", e => { e.preventDefault(); $("main").focus(); });

  /* שפות: אוסף פעם אחת את הטקסטים הקבועים שב־index.html, ומחליף אותם בכל מעבר שפה */
  const HE = /[א-ת]/, fixed = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode, key = node.data.trim();
    if (HE.test(key) && !node.parentElement.closest("script,noscript,#langs")) fixed.push([key, v => { node.data = v; }]);
  }
  document.querySelectorAll("[aria-label]").forEach(e => { const key = e.getAttribute("aria-label"); if (HE.test(key)) fixed.push([key, v => e.setAttribute("aria-label", v)]); });
  M.fixedTexts = fixed.map(f => f[0]);

  function setLang(code, byUser) {
    M.lang = code;
    const root = document.documentElement;
    root.lang = code; root.dir = code === "he" ? "rtl" : "ltr";
    document.title = say(T.title);
    fixed.forEach(([key, set]) => set(say(key)));
    $("logo").replaceChildren(el("img", { src: M.site.logo, alt: say(M.site.logoAlt), width: 640, height: 159 }));
    $("checked").textContent = say(T.checked, { d: date(M.tracks.filter(t => t.visible).map(t => t.checkedAt).sort()[0]) });
    document.querySelectorAll("#langs button").forEach(b => b.setAttribute("aria-pressed", b.lang === code));
    M.refreshA11y();
    if (!byUser) return;
    /* הכתובת שומרת רק את קוד השפה, כדי שאפשר יהיה לשתף קישור בשפה מסוימת. התשובות לא נכנסות אליה. */
    try { history.replaceState(history.state, "", code === "he" ? location.pathname + location.search : "#" + code); } catch (e) { /* השפה עדיין מתחלפת */ }
    if (!$("ask").hidden) ask(current); else if (!$("results").hidden) results();
    document.querySelector(`#langs [lang=${code}]`).focus({ preventScroll: true });
  }
  $("langs").append(...Object.entries(M.languages).map(([code, [name]]) => el("button", { type: "button", lang: code, on: () => setLang(code, true) }, name)));
  const asked = location.hash.slice(1);
  document.body.dataset.screen = "intro";
  setLang(M.languages[asked] ? asked : "he");
}
