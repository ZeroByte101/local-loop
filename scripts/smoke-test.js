#!/usr/bin/env node
/*
Simple smoke test that calls local API endpoints. Start your dev server first:

npm run dev

Then in another terminal run:

node scripts/smoke-test.js

The script will attempt to POST a listing (requires ADMIN-like service role if the server enforces it), toggle a bookmark, and recommend a listing.
*/
const fetch = global.fetch;
const { randomUUID } = require('crypto');

const base = process.env.SMOKE_BASE_URL || 'http://localhost:3000';

async function tryFetch(path, opts) {
  try {
    const res = await fetch(base + path, opts);
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { json = text; }
    return { ok: res.ok, status: res.status, body: json };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

async function main() {
  console.log('Smoke test base URL:', base);

  const listingId = (typeof randomUUID === 'function') ? randomUUID() : String(Date.now());
  const listing = {
    id: listingId,
    title: 'SMOKE Test Listing ' + Date.now(),
    description: 'This is a generated test listing (smoke).',
    category: 'event',
    dateTime: new Date().toISOString(),
    latitude: 40.7128,
    longitude: -74.0060,
    organizer: 'SmokeTester',
    verified: false,
    upvotes: 0,
    createdAt: new Date().toISOString()
  };

  console.log('POST /api/listings');
  const postListing = await tryFetch('/api/listings', { method: 'POST', body: JSON.stringify({ listing }), headers: { 'content-type': 'application/json' } });
  console.log(postListing);

  console.log('GET /api/recommendations (counts)');
  const recs = await tryFetch('/api/recommendations', {});
  console.log(recs);

  console.log('POST /api/recommendations');
  const recPost = await tryFetch('/api/recommendations', { method: 'POST', body: JSON.stringify({ visitorFingerprint: 'smoke-fp', listingId }), headers: { 'content-type': 'application/json' } });
  console.log(recPost);

  console.log('GET /api/bookmarks (expect empty or 503)');
  const bmGet = await tryFetch('/api/bookmarks?visitorFingerprint=smoke-fp');
  console.log(bmGet);

  console.log('POST /api/bookmarks');
  const bmPost = await tryFetch('/api/bookmarks', { method: 'POST', body: JSON.stringify({ visitorFingerprint: 'smoke-fp', listingId }), headers: { 'content-type': 'application/json' } });
  console.log(bmPost);

  console.log('DELETE /api/bookmarks');
  const bmDel = await tryFetch('/api/bookmarks', { method: 'DELETE', body: JSON.stringify({ visitorFingerprint: 'smoke-fp', listingId }), headers: { 'content-type': 'application/json' } });
  console.log(bmDel);

  console.log('Done. Note: If endpoints return 503, set SUPABASE_SERVICE_ROLE_KEY and NEXT_PUBLIC_SUPABASE_URL in env.');
}

main();
