/* מחשב את הערך של gate ב־text/he.js. הרצה: node tests/password.js הסיסמה-החדשה */
const { pbkdf2Sync, randomBytes } = require("crypto");
const word = process.argv[2];
if (!word) { console.log("שימוש: node tests/password.js הסיסמה-החדשה"); process.exit(1); }
const salt = randomBytes(16).toString("hex");
console.log(`gate: "${salt}:${pbkdf2Sync(word, Buffer.from(salt, "hex"), 600000, 32, "sha256").toString("hex")}"`);
