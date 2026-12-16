/**
 * ترقية قاعدة D1 الموجودة مسبقاً إلى مخطط وقت التشغيل الحالي.
 *
 * SQLite لا يدعم ALTER TABLE ... ADD COLUMN IF NOT EXISTS، لذا يقرأ هذا
 * السكربت أعمدة كل جدول أولاً ويضيف الناقص فقط، ثم يطبّق ملف المخطط الكامل
 * (CREATE IF NOT EXISTS + الفهارس + البذور الآمنة).
 *
 * الاستخدام:
 *   node scripts/d1-migrate.mjs --local    (قاعدة التطوير المحلية)
 *   node scripts/d1-migrate.mjs --remote   (قاعدة mirad-db على Cloudflare)
 */
import { execSync } from "node:child_process"

const DB = "mirad-db"
const LOCAL = process.argv.includes("--local")
const target = LOCAL ? "--local" : "--remote"
const npx = process.platform === "win32" ? "npx.cmd" : "npx"

function shellQuote(arg) {
  return /[\s"]/.test(arg) ? `"${arg.replace(/"/g, '\\"')}"` : arg
}

function run(args) {
  const command = [npx, "--no-install", "wrangler", ...args].map(shellQuote).join(" ")
  return execSync(command, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, WRANGLER_HIDE_BANNER: "true" },
  })
}

/** يستخرج مصفوفة JSON من خرج wrangler (قد تسبقها أسطر تحذير). */
function parseJson(text) {
  const start = text.indexOf("[\n")
  if (start < 0) throw new Error("unexpected wrangler output")
  return JSON.parse(text.slice(start))
}

function execute(command, json = false) {
  const args = ["d1", "execute", DB, target]
  if (json) args.push("--json")
  args.push("--command", command)
  const output = run(args)
  return json ? parseJson(output) : output
}

// الأعمدة التي أُضيفت بعد الإصدار الأول من مخطط SQLite.
const REQUIRED_COLUMNS = {
  banners: [
    "slot TEXT NOT NULL DEFAULT 'home'",
    "subtitle_ar TEXT",
    "alt_ar TEXT",
    "auto_play INTEGER NOT NULL DEFAULT 1",
  ],
  catalog_items: ["is_deleted INTEGER NOT NULL DEFAULT 0"],
  reviews: [
    "author_name TEXT",
    "status TEXT NOT NULL DEFAULT 'pending'",
    "source TEXT NOT NULL DEFAULT 'submission'",
  ],
  orders: [
    "order_number TEXT",
    "shipping_company TEXT",
    "tracking_number TEXT",
    "delivery_notes TEXT",
  ],
  order_items: ["section TEXT"],
}

console.log(`target: ${LOCAL ? "local" : "remote"} ${DB}`)

for (const [table, columns] of Object.entries(REQUIRED_COLUMNS)) {
  const rows = execute(`PRAGMA table_info('${table}')`, true)[0]?.results ?? []
  if (rows.length === 0) {
    console.log(`${table}: غير موجود بعد — سيُنشأ من المخطط الكامل`)
    continue
  }
  const existing = new Set(rows.map((row) => row.name))
  for (const column of columns) {
    const name = column.split(" ")[0]
    if (existing.has(name)) continue
    console.log(`${table}: إضافة العمود ${name}`)
    execute(`ALTER TABLE ${table} ADD COLUMN ${column}`)
  }
}

console.log("تطبيق المخطط الكامل...")
run(["d1", "execute", DB, target, "--file=db/schema.sqlite.sql"])

console.log("تعبئة أرقام الطلبات القديمة...")
execute(`UPDATE orders SET order_number = 'LEGACY-' || id WHERE order_number IS NULL`)

console.log("اكتملت الترقية.")
