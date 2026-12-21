import { readFileSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const dir = dirname(fileURLToPath(import.meta.url))
const files = readdirSync(dir)
  .filter((file) => /^\d+-.+\.sql$/.test(file))
  .sort()

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set')
  process.exit(1)
}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })

try {
  for (const file of files) {
    await pool.query(readFileSync(join(dir, file), 'utf8'))
    console.log(`applied ${file}`)
  }
} finally {
  await pool.end()
}
