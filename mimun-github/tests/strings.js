/* אוסף את כל המשפטים שצריכים תרגום. הרצה: node tests/strings.js מדפיס מה חסר בכל שפה */
const fs = require("fs"), path = require("path"), at = f => path.join(__dirname, "..", f);
["data/tracks.js", "data/sectors.js", "text/he.js", "text/en.js", "text/ru.js", "text/fr.js", "text/es.js", "text/am.js", "js/rules.js", "js/questions.js"].forEach(f => require(at(f)));
const M = globalThis.MIMUN, HE = /[א-ת]/, all = new Set();
const add = s => { if (typeof s === "string" && HE.test(s)) all.add(s.trim()); };
const deep = (x, skip = []) => { if (typeof x === "string") add(x); else if (x && typeof x === "object") Object.entries(x).forEach(([k, v]) => skip.includes(k) || deep(v, skip)); };
deep(M.text); deep(M.site); add("הסכום המזערי במסלול הוא {min}");
M.tracks.filter(t => t.visible).forEach(t => deep(t, ["info", "url", "id", "field", "value", "source"]));
deep(M.referral, ["url"]);
M.sectors.forEach(s => { add(s.label); add(s.hint); add(s.ask); (s.details || []).forEach(d => add(d[1])); });
for (const q of M.questions) {
  [q.short, q.help, q.placeholder].forEach(add);
  for (const stage of ["more", "not_started"]) for (const activity of ["hospitality"]) { add(M.titleOf(q, { stage, activity })); M.optionsOf(q, { stage, activity }).forEach(o => { add(o[1]); add(o[2]); }); }
}
const rules = fs.readFileSync(at("js/rules.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
for (const m of rules.matchAll(/"([^"]*[א-ת][^"]*)"/g)) add(m[1]);
const html = fs.readFileSync(at("index.html"), "utf8").replace(/<noscript>[\s\S]*?<\/noscript>|<head>[\s\S]*?<\/head>/g, "");
for (const m of html.matchAll(/>([^<]*[א-ת][^<]*)</g)) add(m[1]);
for (const m of html.matchAll(/aria-label="([^"]*[א-ת][^"]*)"/g)) add(m[1]);
all.delete("עברית"); M.tkumaTowns.forEach(add);
module.exports = { M, all: [...all] };
if (require.main === module) {
  if (process.argv[2] === "list") console.log([...all].filter(s => !M.tkumaTowns.includes(s)).map((s, i) => i + "\t" + s).join("\n"));
  else for (const l of Object.keys(M.languages)) if (l !== "he") { const miss = [...all].filter(s => !M.tr[l][s]); console.log(l, "חסרים:", miss.length, miss.slice(0, 20)); }
}
