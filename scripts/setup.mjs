import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function loadEnvFile() {
  const envPath = path.join(root, '.env')
  if (!fs.existsSync(envPath)) return {}
  const out = {}
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const i = trimmed.indexOf('=')
    if (i < 0) continue
    out[trimmed.slice(0, i).trim()] = trimmed.slice(i + 1).trim()
  }
  return out
}

const env = loadEnvFile()
const checks = [
  ['VITE_SUPABASE_URL', env.VITE_SUPABASE_URL],
  ['VITE_SUPABASE_ANON_KEY', env.VITE_SUPABASE_ANON_KEY],
  ['VITE_ANGEL_API_KEY', env.VITE_ANGEL_API_KEY],
  ['DATABASE_URL', env.DATABASE_URL],
]

console.log('TRADER setup check')
for (const [k, v] of checks) {
  console.log(`  ${k}: ${v ? 'OK' : 'MISSING'}`)
}

if (!env.DATABASE_URL) {
  console.log('\nAdd DATABASE_URL then re-run: npm run migrate')
  console.log(
    'DATABASE_URL=postgresql://postgres:YOUR_DB_PASSWORD@db.YOUR_REF.supabase.co:5432/postgres',
  )
  process.exit(1)
}

const result = spawnSync(process.execPath, [path.join(root, 'scripts', 'migrate.mjs')], {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
})
process.exit(result.status ?? 1)
