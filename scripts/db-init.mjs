/**
 * تشغيل db/schema.sql و/أو db/seed-mirad.sql على Neon Postgres.
 *
 * الاستخدام:
 *   node scripts/db-init.mjs schema
 *   node scripts/db-init.mjs seed
 *   node scripts/db-init.mjs both
 *
 * يقرأ DATABASE_URL أو POSTGRES_URL أو DATABASE_URL_UNPOOLED
 * (من البيئة أو من .env.local / .env تلقائياً).
 */
import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { neon } from "@neondatabase/serverless"

function loadEnvFiles() {
  for (const file of [".env.local", ".env"]) {
    const path = resolve(process.cwd(), file)
    if (!existsSync(path)) continue
    const text = readFileSync(path, "utf8")
    for (const line of text.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
      if (!match) continue
      const [, key, rawValue] = match
      if (process.env[key] !== undefined) continue
      let value = rawValue.trim()
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1)
      }
      process.env[key] = value
    }
  }
}

/** تقسيم SQL إلى جمل مع احترام النصوص والتعليقات. */
function splitStatements(sql) {
  const statements = []
  let current = ""
  let i = 0
  let inSingle = false
  let inDouble = false
  let inLineComment = false
  let inBlockComment = false

  while (i < sql.length) {
    const char = sql[i]
    const next = sql[i + 1]

    if (inLineComment) {
      current += char
      if (char === "\n") inLineComment = false
      i += 1
      continue
    }
    if (inBlockComment) {
      current += char
      if (char === "*" && next === "/") {
        current += next
        i += 2
        inBlockComment = false
        continue
      }
      i += 1
      continue
    }
    if (inSingle) {
      current += char
      if (char === "'" && next === "'") {
        current += next
        i += 2
        continue
      }
      if (char === "'") inSingle = false
      i += 1
      continue
    }
    if (inDouble) {
      current += char
      if (char === '"') inDouble = false
      i += 1
      continue
    }

    if (char === "-" && next === "-") {
      current += char + next
      i += 2
      inLineComment = true
      continue
    }
    if (char === "/" && next === "*") {
      current += char + next
      i += 2
      inBlockComment = true
      continue
    }
    if (char === "'") {
      current += char
      inSingle = true
      i += 1
      continue
    }
    if (char === '"') {
      current += char
      inDouble = true
      i += 1
      continue
    }
    if (char === ";") {
      const trimmed = current.trim()
      if (trimmed) statements.push(trimmed)
      current = ""
      i += 1
      continue
    }
    current += char
    i += 1
  }

  const tail = current.trim()
  if (tail) statements.push(tail)
  return statements
}

async function main() {
  loadEnvFiles()
  const mode = process.argv[2] ?? "both"
  const url =
    process.env.DATABASE_URL ??
    process.env.POSTGRES_URL ??
    process.env.DATABASE_URL_UNPOOLED ??
    ""

  if (!url) {
    console.error(
      "✖ لا يوجد اتصال: اضبطي DATABASE_URL أو POSTGRES_URL أو DATABASE_URL_UNPOOLED في البيئة أو .env.local",
    )
    process.exit(1)
  }

  const sql = neon(url)
  const files = []
  if (mode === "schema" || mode === "both") files.push("db/schema.sql")
  if (mode === "seed" || mode === "both") files.push("db/seed-mirad.sql")

  for (const file of files) {
    const content = readFileSync(resolve(process.cwd(), file), "utf8")
    const statements = splitStatements(content)
    console.log(`→ ${file}: ${statements.length} جملة`)
    for (let index = 0; index < statements.length; index += 1) {
      const statement = statements[index]
      // التحكم بالمعاملات لا ينفع مع اتصال HTTP بلا حالة؛ الملفان idempotent
      // ويمكن إعادة تشغيلهما بأمان عند أي فشل جزئي.
      if (/^(BEGIN|COMMIT|ROLLBACK)$/i.test(statement.trim())) continue
      try {
        await sql.query(statement)
      } catch (error) {
        console.error(`✖ فشلت الجملة ${index + 1} في ${file}:`)
        console.error(statement.slice(0, 240))
        throw error
      }
    }
    console.log(`✓ تم تنفيذ ${file}`)
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
