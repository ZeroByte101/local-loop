#!/usr/bin/env node
/*
Apply Supabase SQL schema using the service role key.
Usage: SUPABASE_SERVICE_ROLE_KEY=... NEXT_PUBLIC_SUPABASE_URL=... node scripts/apply-schema.js
*/
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.');
    process.exit(2);
  }

  const sqlPath = path.join(__dirname, '..', 'supabase', 'schema.sql');
  if (!fs.existsSync(sqlPath)) {
    console.error('Schema file not found:', sqlPath);
    process.exit(2);
  }

  const sql = fs.readFileSync(sqlPath, 'utf8');
  const supabase = createClient(url, key, { auth: { persistSession: false } });

  console.log('Applying schema to', url);
  try {
    // Supabase doesn't have a direct "run SQL" from client SDK; use RPC via SQL Runner is not available.
    // We'll use the REST `sql` endpoint which Supabase exposes at /rest/v1/rpc? Note: This requires SQL execution privileged endpoint which may not be available.
    // Safer approach: use the Postgres REST endpoint via /rpc/ or direct pg client. To avoid extra deps, we'll attempt the SQL API endpoint.

    const adminUrl = url.replace(/\/$/, '') + '/rest/v1/rpc/sql';
    const res = await fetch(adminUrl, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'text/plain'
      },
      body: sql
    });

    if (!res.ok) {
      const text = await res.text();
      console.error('Schema apply failed:', res.status, text);
      process.exit(3);
    }

    console.log('Schema applied.');
  } catch (err) {
    console.error('Error applying schema:', err);
    process.exit(4);
  }
}

main();
