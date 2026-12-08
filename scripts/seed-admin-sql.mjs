/**
 * Seed admin via DATABASE_URL when service role key is not available.
 * Usage: node scripts/seed-admin-sql.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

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

const databaseUrl = process.env.DATABASE_URL
const email = (process.env.ADMIN_EMAIL || 'admin@cloudteor.com').trim().toLowerCase()
const password = process.env.ADMIN_PASSWORD || 'TraderAdmin!2026'

if (!databaseUrl) {
  console.error('Missing DATABASE_URL')
  process.exit(1)
}

const client = new pg.Client({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
})

try {
  await client.connect()
  await client.query('create extension if not exists pgcrypto')

  const existing = await client.query('select id from auth.users where lower(email) = lower($1::text) limit 1', [email])
  let uid = existing.rows[0]?.id

  if (!uid) {
    const created = await client.query(
      `insert into auth.users (
        instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, recovery_token, email_change_token_new, email_change
      ) values (
        '00000000-0000-0000-0000-000000000000',
        gen_random_uuid(),
        'authenticated',
        'authenticated',
        $1::text,
        crypt($2::text, gen_salt('bf')),
        now(),
        '{"provider":"email","providers":["email"],"role":"admin"}'::jsonb,
        '{"display_name":"Admin"}'::jsonb,
        now(),
        now(),
        '',
        '',
        '',
        ''
      ) returning id`,
      [email, password],
    )
    uid = created.rows[0].id
    console.log('Created auth.users row', email)
  } else {
    await client.query(
      `update auth.users
       set encrypted_password = crypt($2::text, gen_salt('bf')),
           email_confirmed_at = coalesce(email_confirmed_at, now()),
           raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb,
           banned_until = null,
           updated_at = now()
       where id = $1::uuid`,
      [uid, password],
    )
    console.log('Updated existing admin', email)
  }

  const idCols = await client.query(
    `select column_name from information_schema.columns
     where table_schema = 'auth' and table_name = 'identities'`,
  )
  const cols = new Set(idCols.rows.map((r) => r.column_name))
  const hasIdentity = await client.query(
    `select id from auth.identities where user_id = $1::uuid and provider = 'email' limit 1`,
    [uid],
  )

  if (!hasIdentity.rows[0]) {
    if (cols.has('provider_id')) {
      await client.query(
        `insert into auth.identities (
          provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
        ) values (
          $1::text, $2::uuid,
          jsonb_build_object('sub', $2::text, 'email', $3::text),
          'email', now(), now(), now()
        )`,
        [uid, uid, email],
      )
    } else {
      await client.query(
        `insert into auth.identities (
          id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
        ) values (
          $1::uuid, $1::uuid,
          jsonb_build_object('sub', $1::text, 'email', $2::text),
          'email', now(), now(), now()
        )`,
        [uid, email],
      )
    }
    console.log('Created auth.identities row')
  }

  await client.query(
    `insert into public.profiles (id, display_name, role, status, notes, updated_at)
     values ($1::uuid, 'Admin', 'admin', 'active', 'Seeded admin', now())
     on conflict (id) do update
       set role = 'admin',
           status = 'active',
           display_name = coalesce(public.profiles.display_name, 'Admin'),
           notes = 'Seeded admin',
           updated_at = now()`,
    [uid],
  )

  console.log('')
  console.log('Admin ready')
  console.log('  email   :', email)
  console.log('  password:', password)
  console.log('Change this password after first login.')
} catch (err) {
  console.error('seed-admin-sql failed:', err.message)
  process.exitCode = 1
} finally {
  await client.end().catch(() => {})
}
