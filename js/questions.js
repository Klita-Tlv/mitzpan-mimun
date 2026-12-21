/* השאלות ותנאי ההופעה שלהן. live = מזהי המסלולים שעדיין לא נפסלו לפי התשובות הקודמות. */
globalThis.MIMUN = globalThis.MIMUN || {};

(function (M) {
  const any = (live, ...ids) => ids.some(id => live.has(id));
  const UNKNOWN = ["unknown", "עדיין לא ידוע"];

  M.questions = [
    { id: "stage", short: "שלב העסק", title: "באיזה שלב העסק?", type: "choice",
      options: [["not_started", "עדיין לא התחיל לפעול", "רעיון, תכנון או הקמה"], ["m12", "פועל עד שנה"], ["m24", "פועל בין שנה לשנתיים"], ["m30", "פועל בין שנתיים לשנתיים וחצי"], ["more", "פועל יותר משנתיים וחצי"]] },
    { id: "activity", short: "פעילות", title: "מהי הפעילות העיקרית של העסק?", help: "בחירה אחת, הכי קרובה.", type: "choice", grid: true,
      options: () => M.sectors.map(s => [s.key, s.label, s.hint]).concat([UNKNOWN]) },
    { id: "purpose", short: "מטרת המימון", title: "למה נדרש המימון בעיקר?", type: "choice",
      options: a => (a.stage !== "not_started" ? [] : [["setup", "הקמת עסק"]]).concat([["invest", "השקעה או הרחבה"], ["equipment", "רכישת ציוד"], ["working", "הון חוזר", "כסף לשוטף: ספקים, שכר, מלאי"], UNKNOWN]) },
    { id: "amount", short: "סכום", title: "כמה מימון נדרש?", help: "אפשר לתת הערכה.", type: "number", suffix: "₪", options: [UNKNOWN] },

    { id: "region", short: "אזור", title: "היכן העסק פועל, או יפעל?", help: "לפי מיקום העסק, לא לפי מקום המגורים.", type: "choice", grid: true,
      show: (a, live) => any(live, "tkuma", "marom-oded", "galil", "koret-north"),
      options: [["galilee", "הגליל"], ["north", "חיפה והצפון, מחוץ לגליל"], ["tkuma", "חבל תקומה ועוטף עזה"], ["kiryat_gat", "קריית גת"], ["lachish", "יישוב אחר בחבל לכיש"], ["other", "אזור אחר"], UNKNOWN] },
    { id: "town", short: "יישוב", title: "באיזה יישוב?", help: "הרשימה כוללת את היישובים שבמסלול תקומה.", type: "select", placeholder: "בחירת יישוב",
      show: (a, live) => a.region === "tkuma" && live.has("tkuma"),
      list: () => M.tkumaTowns.map(t => [t, M.say(t)]).sort((x, y) => x[1].localeCompare(y[1], M.lang)),
      options: [["not_listed", "היישוב לא ברשימה"], UNKNOWN] },
    { id: "detail", short: "פירוט", title: a => M.sectors.find(s => s.key === a.activity).ask, type: "choice",
      show: (a, live) => {
        const s = M.sectors.find(s => s.key === a.activity);
        if (!s || !s.details) return false;
        const keys = s.details.map(d => d[0]);
        return M.tracks.some(t => live.has(t.id) && t.conditions.some(c => c.field === "activity" && c.value.some(v => keys.includes(v))));
      },
      options: a => M.sectors.find(s => s.key === a.activity).details.map(d => [d[0], d[1]]).concat([UNKNOWN]) },
    { id: "reserve", short: "מילואים", title: "האם היה שירות מילואים ב־2026?", type: "choice",
      show: (a, live) => live.has("koret-reserve"),
      options: [["me60", "כן, שירתתי 60 יום לפחות"], ["meless", "כן, שירתתי פחות מ־60 יום"], ["spouse60", "בן או בת הזוג שירתו 60 יום לפחות"], ["no", "לא"], UNKNOWN] },
    { id: "entity", short: "סוג העוסק", title: a => a.stage !== "not_started" ? "מה סוג העוסק?" : "איזה סוג עוסק מתוכנן?", type: "choice", grid: true,
      show: (a, live) => any(live, "spark-nitzotz", "spark-zarkor") && !(M.known(a.amount) && a.amount <= 40000),
      options: [["exempt", "עוסק פטור"], ["licensed", "עוסק מורשה"], ["company", "חברה בע״מ"], ["partnership", "שותפות"], ["nonprofit", "עמותה או חל״צ"], UNKNOWN] },
    { id: "turnover", short: "מחזור", title: "מה היה המחזור בשנה האחרונה?", help: "סך ההכנסות לפני הוצאות. הערכה מספיקה.", type: "choice",
      show: (a, live) => a.stage !== "not_started" && M.tracks.some(t => live.has(t.id) && t.conditions.some(c => c.field === "turnover")),
      options: [["t2", "עד 2 מיליון ₪"], ["t3", "2 עד 3 מיליון ₪"], ["t12", "3 עד 12 מיליון ₪"], ["t22", "12 עד 22 מיליון ₪"], ["t100", "22 עד 100 מיליון ₪"], ["more", "מעל 100 מיליון ₪"], UNKNOWN] },
    { id: "sole", short: "עסק יחיד", title: "האם זה יהיה העסק היחיד שלך?", type: "choice",
      show: (a, live) => a.stage === "not_started" && live.has("natan"), options: [["yes", "כן"], ["no", "לא"], UNKNOWN] },
    { id: "online", short: "מכירה באינטרנט", title: "איפה ייעשו המכירות?", type: "choice",
      show: (a, live) => a.stage === "not_started" && a.activity === "trade" && live.has("natan"), options: [["only", "רק באינטרנט"], ["partly", "גם באינטרנט"], ["no", "לא באינטרנט"], UNKNOWN] },
    { id: "status", short: "עולה או תושב חוזר", title: "האם יש לך מעמד עולה או תושב חוזר?", help: "רשות. התשובה משפיעה רק על הפניה לליווי עסקי ללא עלות.", type: "choice",
      options: [["oleh10", "עולה, עד 10 שנים בארץ"], ["oleh15", "עולה, 10 עד 15 שנים בארץ"], ["returning", "תושב חוזר, עד שנתיים"], ["no", "לא"], ["skip", "מעדיפים לא לענות"]] }
  ];

  /*
    עובר על השאלות לפי הסדר. כל שאלה נבדקת רק מול התשובות שלפניה,
    ותשובות לשאלות שכבר לא רלוונטיות נמחקות.
  */
  M.walk = function (answers, today) {
    const a = {}, asked = [];
    for (const q of M.questions) {
      const live = new Set(M.evaluateAll(a, today).filter(r => r.group !== "excluded").map(r => r.track.id));
      if (q.show && !q.show(a, live)) continue;
      const opts = M.optionsOf(q, a);
      let v = answers[q.id];
      if (q.type === "choice" && v !== undefined && !opts.some(o => o[0] === v)) v = undefined;
      if (v === undefined) return { answers: a, asked, next: q };
      a[q.id] = v;
      asked.push(q);
    }
    return { answers: a, asked, next: null };
  };
  M.optionsOf = (q, a) => typeof q.options === "function" ? q.options(a) : q.options || [];
  M.titleOf = (q, a) => typeof q.title === "function" ? q.title(a) : q.title;
  M.answerLabel = function (q, a) {
    const v = a[q.id];
    if (typeof v === "number") return M.money(v);
    const o = M.optionsOf(q, a).concat(q.list ? q.list() : []).find(o => o[0] === v);
    return o ? o[1] : "";
  };
})(MIMUN);
