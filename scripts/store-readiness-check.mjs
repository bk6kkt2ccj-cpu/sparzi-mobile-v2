#!/usr/bin/env node
// Automated App Store / Google Play & Cloud Security Readiness Check for Sparzi Mobile.
// Zero external dependencies. Run anytime with: npm run check:store

import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.cwd());
const errors = [];
const warnings = [];
const passed = [];

const ok = (msg) => passed.push(msg);
const fail = (msg) => errors.push(msg);
const warn = (msg) => warnings.push(msg);

const readJson = (rel) => {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) {
    fail(`Missing required JSON file: ${rel}`);
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(full, 'utf8'));
  } catch (err) {
    fail(`Invalid JSON in ${rel}: ${err.message}`);
    return null;
  }
};

// 1. Validate app.json & package.json sync
const appJson = readJson('app.json');
const pkg = readJson('package.json');
const eas = readJson('eas.json');

if (appJson?.expo && pkg) {
  const ex = appJson.expo;
  if (ex.version === pkg.version) ok(`Version synced (${ex.version})`);
  else fail(`Version mismatch: app.json (${ex.version}) vs package.json (${pkg.version})`);

  if (ex.ios?.bundleIdentifier && ex.android?.package) {
    ok(`Store IDs set (iOS: ${ex.ios.bundleIdentifier}, Android: ${ex.android.package})`);
  } else {
    fail('Missing ios.bundleIdentifier or android.package in app.json');
  }

  if (ex.ios?.infoPlist?.ITSAppUsesNonExemptEncryption === false) {
    ok('iOS export compliance flag set (ITSAppUsesNonExemptEncryption: false)');
  } else {
    warn('Consider setting ios.infoPlist.ITSAppUsesNonExemptEncryption: false');
  }

  for (const key of ['NSCameraUsageDescription', 'NSPhotoLibraryUsageDescription', 'NSMicrophoneUsageDescription']) {
    if (ex.ios?.infoPlist?.[key]) ok(`iOS permission string set: ${key}`);
    else fail(`Missing iOS permission description: ${key}`);
  }

  if (ex.ios?.privacyManifests?.NSPrivacyTracking === false) {
    ok('iOS Privacy Manifest tracking flag is false');
  } else {
    fail('Expected ios.privacyManifests.NSPrivacyTracking === false');
  }

  const collected = ex.ios?.privacyManifests?.NSPrivacyCollectedDataTypes;
  if (Array.isArray(collected) && collected.length > 0) {
    ok(`iOS Privacy Manifest declares ${collected.length} non-tracking data types`);
  } else {
    warn('ios.privacyManifests.NSPrivacyCollectedDataTypes is empty');
  }

  const blocked = ex.android?.blockedPermissions || [];
  if (blocked.includes('com.google.android.gms.permission.AD_ID')) {
    ok('Android AD_ID permission explicitly blocked');
  } else {
    warn('Android AD_ID permission is not explicitly blocked');
  }
}

// 2. Validate EAS build profiles
if (eas?.build) {
  for (const prof of ['development', 'preview', 'production']) {
    if (eas.build[prof]) ok(`EAS profile present: ${prof}`);
    else fail(`Missing EAS build profile: ${prof}`);
  }
}

// 3. Validate 1024x1024 PNG app icon (reads PNG IHDR bytes directly)
const iconPath = path.join(root, 'assets', 'icon.png');
if (!fs.existsSync(iconPath)) {
  fail('Missing assets/icon.png');
} else {
  const buf = fs.readFileSync(iconPath);
  const isPng = buf.length >= 24 && buf.readUInt32BE(0) === 0x89504e47;
  if (!isPng) {
    fail('assets/icon.png is not a valid PNG file');
  } else {
    const w = buf.readUInt32BE(16);
    const h = buf.readUInt32BE(20);
    if (w === 1024 && h === 1024) ok('assets/icon.png is 1024×1024 PNG');
    else fail(`assets/icon.png must be 1024×1024 (got ${w}×${h})`);
  }
}

// 4. Validate required backend migrations, Edge Function & legal docs
const requiredFiles = [
  'supabase/migrations/0001_initial_schema.sql',
  'supabase/migrations/0002_admin_monitoring.sql',
  'supabase/migrations/0003_cloud_sync_and_storage.sql',
  'supabase/functions/delete-account/index.ts',
  'COMMUNITY_GUIDELINES.md',
  'docs/PRIVACY_POLICY.md',
  'docs/TERMS_OF_SERVICE.md',
  'docs/STORE_LISTING_METADATA.md',
  'docs/TESTFLIGHT_CHECKLIST.md',
];
for (const rel of requiredFiles) {
  if (fs.existsSync(path.join(root, rel))) ok(`Present: ${rel}`);
  else fail(`Missing required file: ${rel}`);
}

// 5. Scan client/config files for accidentally committed Supabase secret keys
function scanDir(relDir, out = []) {
  const full = path.join(root, relDir);
  if (!fs.existsSync(full)) return out;
  for (const ent of fs.readdirSync(full, { withFileTypes: true })) {
    const sub = path.join(relDir, ent.name);
    if (ent.isDirectory()) scanDir(sub, out);
    else if (/\.(ts|tsx|js|mjs|json|md|html)$/i.test(ent.name)) out.push(sub);
  }
  return out;
}

const filesToScan = [...scanDir('src'), ...scanDir('public'), 'app.json', 'eas.json'];
const jwtRe = /\beyJ[A-Za-z0-9_-]{10,}\.([A-Za-z0-9_-]{10,})\.[A-Za-z0-9_-]{10,}\b/g;
let secretFound = false;
for (const rel of filesToScan) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) continue;
  const content = fs.readFileSync(full, 'utf8');
  if (/\bsb_secret_[A-Za-z0-9_-]{6,}/i.test(content)) {
    fail(`Potential sb_secret_ key found in ${rel}`);
    secretFound = true;
  }
  let m;
  while ((m = jwtRe.exec(content)) !== null) {
    try {
      const b64 = m[1].replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));
      if (String(payload?.role || '').toLowerCase() === 'service_role') {
        fail(`Committed service_role JWT detected in ${rel}`);
        secretFound = true;
      }
    } catch {}
  }
}
if (!secretFound) ok('Secret-key leak scan passed (no sb_secret_ or service_role JWTs)');

console.log('\n=== Sparzi Store Readiness Check ===');
for (const m of passed) console.log(`  PASS  ${m}`);
for (const m of warnings) console.log(`  WARN  ${m}`);
for (const m of errors) console.log(`  FAIL  ${m}`);
console.log(`\nSummary: ${passed.length} passed, ${warnings.length} warnings, ${errors.length} failed\n`);

if (errors.length > 0) process.exit(1);
