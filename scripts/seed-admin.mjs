/**
 * Create / ensure the TRADER admin account.
 *
 * Requires in .env:
 *   VITE_SUPABASE_URL (or SUPABASE_URL)
 *   SUPABASE_SERVICE_ROLE_KEY
 * Optional:
 *   ADMIN_EMAIL=admin@cloudteor.com
 *   ADMIN_PASSWORD=TraderAdmin!2026
 *
 * Usage: node scripts/seed-admin.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

function loadEnvFile() {
  const envPath = path.join(root, '.env')
  if (!fs.existsSync(envPath)) return
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const i = trimmed.indexOf('=')
    if (i < 0) continue
    const key = trimmed.slice(0, i).trim()
    const value = trimmed.slice(i + 1).trim()
    if (!(key in process.env)) process.env[key] = value
  }
}

loadEnvFile()

const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
const email = (process.env.ADMIN_EMAIL || 'admin@cloudteor.com').trim().toLowerCase()
const password = process.env.ADMIN_PASSWORD || 'TraderAdmin!2026'

if (!url || !key) {
  console.error('Missing SUPABASE_URL/VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env')
  process.exit(1)
}

const supabase = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })

const { data: listed, error: listErr } = await supabase.auth.admin.listUsers({ page: 1, perPage: 200 })
if (listErr) {
  console.error('listUsers failed:', listErr.message)
  process.exit(1)
}

const existing = listed.users.find((u) => (u.email || '').toLowerCase() === email)
let userId = existing?.id

if (!userId) {
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { role: 'admin' },
    user_metadata: { display_name: 'Admin' },
  })
  if (error || !data.user) {
    console.error('createUser failed:', error?.message)
    process.exit(1)
  }
  userId = data.user.id
  console.log('Created admin user', email)
} else {
  const { error } = await supabase.auth.admin.updateUserById(userId, {
    password,
    email_confirm: true,
    app_metadata: { role: 'admin' },
    ban_duration: 'none',
  })
  if (error) {
    console.error('updateUser failed:', error.message)
    process.exit(1)
  }
  console.log('Updated existing admin', email)
}

const { error: pErr } = await supabase.from('profiles').upsert({
  id: userId,
  display_name: 'Admin',
  role: 'admin',
  status: 'active',
  notes: 'Seeded admin',
  updated_at: new Date().toISOString(),
})
if (pErr) {
  console.error('profiles upsert failed (run migration 002 first):', pErr.message)
  process.exit(1)
}

console.log('')
console.log('Admin ready')
console.log('  email   :', email)
console.log('  password:', password)
console.log('Change this password after first login.')
