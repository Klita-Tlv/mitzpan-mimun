/*
  מאגר המסלולים. כאן מעדכנים תנאים, סכומים, קישורים ותאריכי בדיקה.
  אין צורך לגעת בקבצים אחרים. הסבר מלא: README.md

  kind של תנאי:
    verified     תנאי סף מפורש באתר הקרן. רק הוא יכול לפסול.
    case_by_case הקרן בודקת פרטנית. מופיע ב"מה עוד לבדוק".
    unpublished  לא נמצא מידע. מפנה לקרן כשהתשובה רלוונטית.
    conflict     מקורות סותרים או ניסוח עמום. מפנה לקרן כשהתשובה בתחום הזה.
*/
globalThis.MIMUN = globalThis.MIMUN || {};

(function () {
  const SPARK_INFO = "https://www.sparkil.org/he/הלוואה/";
  const OGEN = "https://lp.ogen.org/loans-programs/";
  const KORET = "https://www.kiedf.com/our-loans";
  const CHECKED = "2026-12-21";

  const sparkExcluded = {
    field: "activity", op: "notIn", kind: "verified",
    value: ["insurance_portfolio", "real_estate", "tech_startup", "virtual_currency"],
    fail: "הפעילות נמצאת ברשימת התחומים ש־SparkIL לא מממנת",
    ask: "SparkIL לא מממנת כמה תחומי פעילות. כדאי לבדוק שהעסק לא נכלל בהם."
  };
  const sparkCommon = [
    { field: "turnover", op: "lte", value: 2000000, skipFor: { entity: ["exempt"] }, kind: "verified",
      ok: "המחזור הוא עד 2 מיליון ₪", fail: "המחזור גבוה מ־2 מיליון ₪", ask: "המסלול מיועד לעסק עם מחזור של עד 2 מיליון ₪." },
    sparkExcluded,
    { kind: "case_by_case", ask: "SparkIL לא מממנת בין השאר תמ״א ופינוי־בינוי, תרופות, נשק, הימורים, מתכות יקרות ואבני חן." },
    { field: "entity", op: "in", value: ["partnership", "nonprofit"], kind: "unpublished", ask: "מה התקרה לסוג ההתאגדות שלך? היא לא פורסמה." },
    { kind: "case_by_case", ask: "ההלוואה ניתנת רק לפי מדד חברתי, למשל פריפריה, בריאות, חינוך או חקלאות." },
    { kind: "case_by_case", ask: "נדרש ערב עם הכנסה נטו של 5,000 ₪ בחודש לפחות." },
    { kind: "case_by_case", ask: "לקוחות עוגן פעילים אינם יכולים להגיש בקשה.", source: OGEN }
  ];

  MIMUN.tracks = [
    {
      id: "natan", name: "קרן נתן", operator: "קרן נתן (חל״צ)", visible: true, checkedAt: CHECKED,
      info: "https://nksf.org.il/get-loan/",
      apply: { shown: true, url: "https://nksf.org.il/request-loan/", note: "אפשר לפנות ישירות, או דרך מעוף או מט״י." },
      reason: "הלוואה ללא ריבית להקמת עסק חדש ויחיד.",
      conditions: [
        { field: "stage", op: "in", value: ["m12", "m24", "m30", "more"], kind: "conflict", ask: "הקרן מממנת הקמה של עסק חדש. האם עסק שכבר פועל עדיין נחשב חדש?" },
        { field: "sole", op: "in", value: ["yes"], when: { stage: ["not_started"] }, kind: "verified", ok: "זה העסק היחיד שלך", fail: "הקרן מממנת רק עסק יחיד של היזם", ask: "ההלוואה מיועדת לעסק יחיד של היזם." },
        { field: "activity", op: "notIn", kind: "verified", value: ["real_estate", "brokerage", "law", "accounting", "architecture", "consulting", "ip_patents"],
          fail: "הקרן לא תומכת בתחום הפעילות הזה", ask: "הקרן לא תומכת בנדל״ן, במקצועות חופשיים, בקניין רוחני ובפטנטים." },
        { field: "activity", op: "in", value: ["other_professional"], kind: "conflict", ask: "האם המקצוע שלך נחשב מקצוע חופשי? הקרן לא תומכת במקצועות חופשיים, והרשימה שפרסמה אינה סגורה." },
        { field: "online", op: "notIn", value: ["only"], when: { stage: ["not_started"], activity: ["trade"] }, kind: "verified", fail: "הקרן לא תומכת בעסקים המבוססים על אינטרנט", ask: "הקרן לא תומכת בעסקים המבוססים על אינטרנט." },
        { field: "online", op: "in", value: ["partly"], kind: "conflict", ask: "האם עסק שמוכר גם באינטרנט נחשב מבוסס אינטרנט? בעסקים כאלה הקרן לא תומכת." },
        { kind: "case_by_case", ask: "נדרשות אזרחות ותושבות בישראל, וניסיון מוכח בתחום העסק." },
        { kind: "case_by_case", ask: "הקרן לא תומכת בעסקים המבוססים על אינטרנט, על קניין רוחני או על פטנטים." },
        { kind: "case_by_case", ask: "צריך למצות קודם אפשרויות מימון אחרות, כמו הון עצמי ובנקים." },
        { kind: "case_by_case", ask: "נדרשים ערבים. בני זוג אינם יכולים לערוב זה לזה." }
      ],
      amount: { cap: { type: "fixed", value: 240000 } },
      terms: [["סכום", "עד 240,000 ₪"], ["ריבית", "ללא ריבית וללא הצמדה"], ["החזר", "עד 100,000 ₪: 36 תשלומים. מעל זה: עד 60"], ["עלות", "ללא עלות"]]
    },
    {
      id: "spark-nitzotz", name: "ניצוץ", operator: "SparkIL", visible: true, checkedAt: CHECKED,
      info: SPARK_INFO,
      apply: { shown: true, url: null, note: "ההגשה רק דרך יועץ עסקי ממאגר עוגן. היועץ גובה תשלום נפרד." },
      reason: "הלוואה ללא ריבית לעסק בהקמה או בתחילת הדרך.",
      conditions: [
        { field: "seniority", op: "lte", value: 30, kind: "verified", ok: "העסק בהקמה או פועל עד שנתיים וחצי", fail: "העסק פועל יותר משנתיים וחצי", ask: "המסלול מיועד לעסק בהקמה או לעסק שפועל עד שנתיים וחצי." },
        { field: "seniority", op: "between", value: [24, 30], kind: "conflict", source: OGEN, ask: "האם המסלול מתאים לוותק שלך? לפי SparkIL הוא עד שנתיים וחצי, ולפי עוגן עד שנתיים." },
        ...sparkCommon
      ],
      amount: { cap: { type: "byEntity", values: { exempt: 40000, licensed: 90000, company: 90000 } } },
      terms: [["סכום", "עוסק פטור: עד 40,000 ₪. מורשה או חברה: עד 90,000 ₪"], ["ריבית", "ללא ריבית"], ["החזר", "5 שנים"], ["עלות", "5% דמי הקמה, שיורדים מההלוואה"]]
    },
    {
      id: "spark-zarkor", name: "זרקור", operator: "SparkIL", visible: true, checkedAt: CHECKED,
      info: SPARK_INFO,
      apply: { shown: true, url: "https://ogen.my.site.com/smartlead/s/?source=spark", note: "אפשר להגיש לבד, מהמחשב בלבד, או דרך יועץ ממאגר עוגן." },
      reason: "הלוואה ללא ריבית לעסק קטן שכבר פועל.",
      conditions: [
        { field: "seniority", op: "gte", value: 24, kind: "verified", ok: "העסק פועל מספיק זמן", fail: "המסלול מיועד לעסק ותיק יותר", ask: "המסלול מיועד לעסק שפועל יותר משנתיים וחצי." },
        { field: "seniority", op: "between", value: [24, 30], kind: "conflict", source: OGEN, ask: "האם המסלול מתאים לוותק שלך? לפי SparkIL הוא מעל שנתיים וחצי, ולפי עוגן מעל שנתיים." },
        ...sparkCommon
      ],
      amount: { cap: { type: "byEntity", values: { exempt: 40000, licensed: 100000, company: 100000 } } },
      terms: [["סכום", "עוסק פטור: עד 40,000 ₪. מורשה או חברה: עד 100,000 ₪"], ["ריבית", "ללא ריבית"], ["החזר", "5 שנים"], ["עלות", "5% דמי הקמה, שיורדים מההלוואה"]]
    },
    {
      id: "galil", name: "קרן הגליל", operator: "קרן הגליל", visible: true, checkedAt: CHECKED,
      info: "https://galileefund.org/loan",
      apply: { shown: true, url: "https://prod-ogen.formtitan.com/ftproject/galil", note: "ההגשה ישירה." },
      reason: "הלוואה ללא ריבית לעסקים קטנים בגליל.",
      conditions: [
        { field: "region", op: "in", value: ["galilee", "north"], kind: "verified", ok: "העסק פועל בצפון", fail: "הקרן מיועדת לעסקים בגליל", ask: "הקרן מיועדת לעסקים בגליל." },
        { field: "region", op: "in", value: ["north"], kind: "conflict", ask: "האם היישוב שלך נכלל באזור שהקרן פועלת בו? הגבולות לא פורסמו." },
        { kind: "case_by_case", only: { purpose: ["setup", "invest", "equipment", "unknown"] }, ask: "תנאי סף: המימון צריך להוסיף מקומות עבודה או לשמור עליהם." },
        { field: "activity", op: "notIn", value: ["trade"], when: { purpose: ["setup", "invest", "equipment"] }, kind: "verified", fail: "הקרן לא מממנת השקעה בחנות או במסחר", ask: "הקרן לא מממנת השקעה או הרחבה בחנות או במסחר." },
        { kind: "case_by_case", only: { purpose: ["working"] }, ask: "הלוואה להון חוזר ניתנת רק בגלל אירוע חיצוני, חד־פעמי ובלתי צפוי." },
        { kind: "case_by_case", only: { purpose: ["setup", "invest", "equipment", "unknown"] }, ask: "ההלוואה תכסה עד 80% מההשקעה." },
        { kind: "case_by_case", ask: "נדרש ערב בגיל 24 עד 67, עם הכנסה נטו של 8,000 ₪ בחודש לפחות." },
        { kind: "case_by_case", ask: "צריך למצות קודם אפשרויות מימון אחרות, ובלי הלוואה פעילה בעוגן." }
      ],
      amount: { min: 100000, cap: { type: "byPurpose", values: { working: 120000 }, other: 180000 } },
      terms: [["סכום", "100,000 עד 180,000 ₪. להון חוזר: עד 120,000 ₪"], ["ריבית", "ללא ריבית"], ["החזר", "עד 48 חודשים. להון חוזר: עד 18"], ["עלות", "470 ₪ פתיחת תיק, ועוד 6% ומע״מ"]]
    },
    {
      id: "koret-north", name: "הלוואות צמיחה לעסקים בצפון", operator: "קרנות קורת", visible: true, checkedAt: CHECKED,
      info: KORET, apply: { shown: false, url: null, note: "באתר לא נמצא קישור הגשה ישיר." },
      reason: "הלוואה לעסקים שפועלים עד 40 ק״מ מגבול הצפון.",
      conditions: [
        { field: "region", op: "in", value: ["galilee", "north"], kind: "verified", fail: "המסלול מיועד לעסקים עד 40 ק״מ מגבול הצפון", ask: "המסלול מיועד לעסקים עד 40 ק״מ מגבול הצפון." },
        { field: "region", op: "in", value: ["galilee", "north"], kind: "unpublished", ask: "האם העסק נמצא עד 40 ק״מ מגבול הצפון? רשימת היישובים לא פורסמה." },
        { field: "turnover", op: "gt", value: 3000000, kind: "conflict", ask: "האם יש תקרת מחזור של 3 מיליון ₪? היא מופיעה בראש העמוד, ולא ברור אם היא חלה על המסלול." },
        { kind: "case_by_case", ask: "נדרש ערב אחד." }
      ],
      amount: { cap: { type: "fixed", value: 300000 } },
      terms: [["סכום", "300,000 ₪"], ["ריבית", "4%"], ["החזר", "60 חודשים"], ["ליווי", "ליווי עסקי ללא עלות"]]
    },
    {
      id: "koret-reserve", name: "הלוואות צמיחה למילואימניקים ולמשפחותיהם", operator: "קרנות קורת", visible: true, checkedAt: CHECKED,
      info: KORET, apply: { shown: false, url: null, note: "באתר לא נמצא קישור הגשה ישיר." },
      reason: "הלוואה למשרתי מילואים ולבני משפחותיהם.",
      conditions: [
        { field: "reserve", op: "in", value: ["me60", "spouse60"], validUntil: "2026-12-31", kind: "verified", ok: "היו 60 ימי מילואים לפחות ב־2026", fail: "נדרשים 60 ימי מילואים לפחות ב־2026", ask: "נדרשים 60 ימי מילואים מצטברים לפחות ב־2026. כדאי לוודא שהתנאי עדיין בתוקף." },
        { field: "reserve", op: "in", value: ["spouse60"], kind: "conflict", ask: "האם שירות של בן או בת הזוג מזכה אותך? הקרן לא מפרטת מי נחשב משפחה." },
        { field: "turnover", op: "gt", value: 3000000, kind: "conflict", ask: "האם יש תקרת מחזור של 3 מיליון ₪? היא מופיעה בראש העמוד, ולא ברור אם היא חלה על המסלול." },
        { kind: "case_by_case", ask: "נדרש ערב אחד, בן או בת זוג." }
      ],
      amount: { cap: { type: "fixed", value: 300000 } },
      terms: [["סכום", "300,000 ₪"], ["ריבית", "4%"], ["החזר", "60 חודשים"], ["ליווי", "ייעוץ עסקי ללא עלות"]]
    },
    {
      id: "marom-tourism", name: "הקרן לתיירות", operator: "מרום, הסוכנות היהודית", visible: true, checkedAt: CHECKED,
      info: "https://marom.jewishagency.org/fund/הקרן-לתיירות",
      apply: { shown: true, url: "https://lln.tfaforms.net/2333", note: "ההגשה בטופס של הסוכנות היהודית." },
      reason: "הלוואה לעסקי תיירות, בילוי ופנאי בכל הארץ.",
      conditions: [
        { field: "activity", op: "in", value: ["lodging", "food", "events_hall", "travel_agency", "leisure"], kind: "verified", fail: "הקרן מיועדת לתיירות, לבילוי ולפנאי", ask: "הקרן מיועדת לעסקי תיירות, בילוי ופנאי." },
        { field: "activity", op: "in", value: ["food", "events_hall"], kind: "conflict", ask: "האם הפעילות שלך נחשבת תיירות, בילוי ופנאי, או תחום משיק? הקרן לא מפרטת." },
        { field: "stage", op: "in", value: ["not_started"], kind: "conflict", ask: "האם הקרן מממנת הקמה? בנק הפועלים כותב שכן, ובעמוד של מרום ההקמה לא מוזכרת." },
        { field: "turnover", op: "gt", value: 15000000, kind: "conflict", ask: "האם המחזור מתאים? לפי בנק הפועלים, הקרנות מיועדות ככלל לעסקים עם מחזור של עד 15 מיליון ₪." },
        { kind: "case_by_case", ask: "הביטחונות נקבעים בנפרד לכל בקשה: ערבים, פיקדון או שניהם." },
        { kind: "case_by_case", ask: "כדאי לוודא את תקופת ההחזר והגרייס. מרום ובנק הפועלים מפרסמים נתונים שונים." }
      ],
      amount: { cap: { type: "fixed", value: 650000 } },
      terms: [["סכום", "עד 650,000 ₪"], ["ריבית", "פריים + 0.5%"], ["החזר", "עד 84 חודשים לפי מרום, עד 72 לפי בנק הפועלים"], ["גרייס", "עד 24 חודשים לפי מרום, עד שנה לפי בנק הפועלים"]]
    },
    {
      id: "tkuma", name: "הלוואה בערבות מדינה: מסלול תקומה", operator: "הקרן לעסקים בערבות מדינה", visible: true, checkedAt: CHECKED,
      info: "https://govextra.gov.il/newgloans/rebirth-track/",
      apply: { shown: true, url: "https://mofhashkal.my.site.com/hashkal", validUntil: "2027-06-30", note: "לפי אתר הקרן, אפשר להגיש עד 30.6.2027." },
      reason: "הלוואה לעסק שפועל בחבל תקומה, עובר אליו או קם בו.",
      conditions: [
        { field: "region", op: "in", value: ["tkuma"], kind: "verified", fail: "המסלול מיועד ליישובי חבל תקומה", ask: "המסלול מיועד ל־47 יישובים בחבל תקומה." },
        { field: "town", op: "notIn", value: ["not_listed"], when: { region: ["tkuma"] }, kind: "verified", ok: "היישוב נמצא ברשימה הרשמית", fail: "היישוב לא נמצא ברשימה הרשמית", ask: "האם היישוב נמצא ברשימה הרשמית של הקרן?" },
        { field: "turnover", op: "lte", value: 100000000, kind: "verified", fail: "המחזור גבוה מ־100 מיליון ₪", ask: "המסלול מיועד לעסק עם מחזור של עד 100 מיליון ₪." },
        { kind: "case_by_case", ask: "העסק צריך להיות רשום בכתובת ביישוב מהרשימה. מי שעובר או מקים שם יציג את הרישום לפני אישור ההלוואה." },
        { kind: "case_by_case", only: { entity: ["exempt", "unknown"] }, ask: "עוסק פטור יכול להגיש, אבל יצטרך לעבור לעוסק מורשה או לחברה כדי לקבל את ההלוואה." },
        { kind: "case_by_case", ask: "נדרשת ערבות אישית, וייתכן שתידרש בטוחה של עד 10%." },
        { kind: "case_by_case", ask: "הלוואות קודמות בערבות מדינה נספרות בתוך התקרה." }
      ],
      amount: { cap: { type: "maxOf", fixed: 500000, percentOfTurnover: 8 } },
      terms: [["סכום", "עד 500,000 ₪ או 8% מהמחזור ללא מע״מ, לפי הגבוה"], ["ריבית", "פריים + 1%"], ["החזר", "עד 7 שנים"], ["גרייס", "עד 9 חודשים, מהם 6 על הקרן בלבד"]]
    },
    {
      id: "marom-oded", name: "קרן עודד", operator: "מרום, הסוכנות היהודית", visible: true, checkedAt: CHECKED,
      info: "https://marom.jewishagency.org/fund/oded",
      apply: { shown: true, url: "https://lln.tfaforms.net/2333", note: "ההגשה בטופס של הסוכנות היהודית." },
      reason: "הלוואה להקמה או להרחבה של עסק בקריית גת ובחבל לכיש.",
      conditions: [
        { field: "region", op: "in", value: ["kiryat_gat", "lachish"], kind: "verified", ok: "העסק נמצא באזור של הקרן", fail: "הקרן מיועדת לקריית גת ולחבל לכיש", ask: "הקרן מיועדת לקריית גת ולחבל לכיש." },
        { field: "region", op: "in", value: ["lachish"], kind: "conflict", ask: "האם היישוב שלך נכלל בחבל לכיש לפי הקרן? רשימת היישובים לא פורסמה." },
        { field: "purpose", op: "in", value: ["working"], kind: "conflict", ask: "האם הקרן מממנת גם הון חוזר? באתר מוזכרות הקמה והרחבה." },
        { kind: "case_by_case", ask: "הביטחונות והעמלות לא פורסמו." }
      ],
      amount: { cap: { type: "fixed", value: 400000 } },
      terms: [["סכום", "עד 400,000 ₪"], ["ריבית", "פריים + 1%"], ["החזר", "עד 72 חודשים"], ["גרייס", "עד 12 חודשים"]]
    },
    {
      id: "koret-jfna", name: "הלוואות צמיחה עם בנק לאומי ו־JFNA", operator: "קרנות קורת", visible: true, checkedAt: CHECKED,
      info: KORET, apply: { shown: false, url: null, note: "באתר לא נמצא קישור הגשה ישיר." },
      reason: "הלוואה לעסקים ולמלכ״רים בכל הארץ.",
      conditions: [
        { field: "turnover", op: "lte", value: 22000000, kind: "verified", ok: "המחזור הוא עד 22 מיליון ₪", fail: "המחזור גבוה מ־22 מיליון ₪", ask: "המסלול מיועד לעסק עם מחזור של עד 22 מיליון ₪." },
        { field: "stage", op: "in", value: ["not_started"], kind: "unpublished", ask: "האם המסלול פתוח גם לעסק שעדיין לא פועל? באתר אין תנאי ותק." },
        { kind: "case_by_case", ask: "נדרשים ביטחונות של 15%, ערבות אישית וערבות של בני הזוג." }
      ],
      amount: { min: 50000, cap: { type: "fixed", value: 750000 } },
      terms: [["סכום", "50,000 עד 750,000 ₪"], ["ריבית", "פריים + 1.8%"], ["החזר", "עד 5 שנים"], ["עלות", "1% מהאשראי שאושר"]]
    },
    {
      id: "ogen-jupiter", name: "יופיטר", operator: "עוגן", visible: true, checkedAt: CHECKED,
      info: OGEN, apply: { shown: true, url: null, note: "ההגשה דרך יועץ עסקי שאושר על ידי עוגן." },
      reason: "הלוואה לעסק בהקמה או בשנה הראשונה.",
      conditions: [
        { field: "seniority", op: "lte", value: 12, kind: "verified", ok: "העסק בהקמה או בשנה הראשונה", fail: "העסק פועל יותר משנה", ask: "המסלול מיועד לעסק בהקמה או לעסק שפועל עד שנה." },
        { field: "turnover", op: "lte", value: 12000000, kind: "verified", fail: "המחזור גבוה מ־12 מיליון ₪", ask: "המסלול מיועד לעסק עם מחזור של עד 12 מיליון ₪." },
        { field: "entity", op: "in", value: ["nonprofit"], kind: "conflict", ask: "האם עמותה או חל״צ יכולה להגיש? באתר מוזכרים עוסק מורשה, חברה ושותפות." },
        { kind: "case_by_case", only: { entity: ["exempt", "unknown"] }, ask: "עוסק פטור יכול להגיש, אבל יצטרך לעבור לעוסק מורשה או לחברה לפני קבלת הכסף." },
        { kind: "case_by_case", only: { purpose: ["setup", "invest", "equipment", "unknown"] }, ask: "במימון השקעה צריך להביא לפחות 20% הון עצמי." },
        { kind: "case_by_case", ask: "נדרש ערב אחד." }
      ],
      amount: { cap: { type: "fixed", value: 300000 } },
      terms: [["סכום", "עד 300,000 ₪"], ["ריבית", "פריים + 2.75%"], ["החזר", "5 שנים"], ["גרייס", "באישור ועדת האשראי"]]
    },
    {
      /* מוסתר בעמוד של עוגן ב־21.12.2026. להפוך ל־visible: true רק אם המסלול חוזר לעמוד. */
      id: "ogen-rahav", name: "רהב", operator: "עוגן", visible: false, checkedAt: CHECKED,
      info: OGEN, apply: { shown: false, url: null, note: "" }, reason: "", conditions: [], amount: {}, terms: []
    }
  ];

  MIMUN.referral = {
    name: "מרכזי מעלו״ת",
    text: "ליווי וייעוץ עסקי לעולים ולתושבים חוזרים, גם לפני שפותחים עסק. השירות ללא עלות, למעט השתתפות של 250 ₪ בהכנת תוכנית עסקית ותשלום סמלי בסדנאות ובקורסים.",
    url: "https://www.gov.il/he/service/business-centers-new-immigrants-and-returning-residents"
  };
  MIMUN.settings = { staleAfterDays: 60 };
})();
