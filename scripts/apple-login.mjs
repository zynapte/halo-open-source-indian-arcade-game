#!/usr/bin/env node
/**
 * Sign in with Apple helper.
 *
 *   pnpm apple:login check     validate scripts/publish/apple-login.yml and the iOS project wiring
 *   pnpm apple:login secret    print the client-secret JWT (ES256) Firebase asks for on Android/web
 *
 * The iOS native flow needs no secret at runtime: only the capability, the entitlement and Firebase's Apple provider.
 * Setup steps are at the top of scripts/publish/apple-login.example.yml.
 */
import { createPrivateKey, sign } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLISH_DIR = join(ROOT, 'scripts/publish');
const CONFIG = join(PUBLISH_DIR, 'apple-login.yml');
const MAX_TTL_SECONDS = 15_777_000;
const APPLE_AUDIENCE = 'https://appleid.apple.com';

/** Reads the flat `key: value` file (no nesting by design), expanding ${PUBLISH_DIR}. */
export function parseFlatYaml(text, vars = {}) {
  const out = {};
  for (const raw of text.split('\n')) {
    const line = raw.replace(/^\s+$/, '');
    const match = /^([A-Za-z0-9_]+):\s*(.*)$/.exec(line);
    if (!match || line.startsWith('#')) continue;
    let value = match[2].trim();
    const quoted = /^"(.*)"\s*(#.*)?$/.exec(value) ?? /^'(.*)'\s*(#.*)?$/.exec(value);
    value = quoted ? quoted[1] : value.replace(/\s+#.*$/, '');
    out[match[1]] = value.replace(/\$\{(\w+)\}/g, (_, name) => vars[name] ?? '');
  }
  return out;
}

const b64url = (input) => Buffer.from(input).toString('base64url');

/** The client secret Apple wants: a short-lived ES256 JWT signed with the Sign in with Apple key. */
export function clientSecret(cfg, privateKeyPem, nowSeconds = Math.floor(Date.now() / 1000)) {
  const ttl = Math.min(Number(cfg.secret_ttl_seconds) || MAX_TTL_SECONDS, MAX_TTL_SECONDS);
  const header = { alg: 'ES256', kid: cfg.key_id };
  const payload = {
    iss: cfg.team_id,
    iat: nowSeconds,
    exp: nowSeconds + ttl,
    aud: APPLE_AUDIENCE,
    sub: cfg.services_id,
  };
  const data = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;
  const signature = sign('sha256', Buffer.from(data), {
    key: createPrivateKey(privateKeyPem),
    dsaEncoding: 'ieee-p1363',
  });
  return `${data}.${signature.toString('base64url')}`;
}

function load() {
  if (!existsSync(CONFIG)) {
    throw new Error(
      'scripts/publish/apple-login.yml is missing: copy scripts/publish/apple-login.example.yml and fill it in.',
    );
  }
  return parseFlatYaml(readFileSync(CONFIG, 'utf8'), { PUBLISH_DIR });
}

const read = (path) => (existsSync(join(ROOT, path)) ? readFileSync(join(ROOT, path), 'utf8') : '');

/** Each check is [ok, what]. */
export function checks(cfg) {
  const conf = JSON.parse(read('src-tauri/tauri.conf.json') || '{}');
  const entitlements = read('src-tauri/gen/apple/halo_iOS/halo_iOS.entitlements');
  const lib = read('src-tauri/src/lib.rs');
  const swift = existsSync(join(ROOT, 'src-tauri/gen/apple/Sources/halo/AppleAuthBridge.swift'));
  return [
    [/^[A-Z0-9]{10}$/.test(cfg.team_id ?? ''), 'team_id is 10 letters/digits'],
    [cfg.bundle_id === conf.identifier, `bundle_id matches tauri.conf.json (${conf.identifier})`],
    [
      entitlements.includes('com.apple.developer.applesignin'),
      'iOS entitlement: com.apple.developer.applesignin',
    ],
    [swift && lib.includes('halo_install_apple_auth'), 'native bridge: Swift file and Rust hook'],
  ];
}

/** Extra checks for the Android/web flow, which needs the Services ID and key. */
export function secretChecks(cfg) {
  const keyPath = cfg.private_key_path ?? '';
  return [
    [/^[A-Z0-9]{10}$/.test(cfg.key_id ?? ''), 'key_id is 10 letters/digits'],
    [/^[a-z0-9.-]+$/i.test(cfg.services_id ?? ''), 'services_id is set'],
    [
      keyPath !== '' &&
        existsSync(keyPath) &&
        readFileSync(keyPath, 'utf8').includes('PRIVATE KEY'),
      `private_key_path is a .p8 file (${keyPath || 'not set'})`,
    ],
  ];
}

function report(rows) {
  rows.forEach(([ok, what]) => console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what}`));
  return rows.every(([ok]) => ok);
}

function main() {
  const command = process.argv[2] ?? 'check';
  const cfg = load();
  if (command === 'check') {
    const ok = report(checks(cfg));
    console.log('\nAndroid/web only (optional on iOS):');
    report(secretChecks(cfg));
    const project = cfg.firebase_project_id || '<firebase-project-id>';
    console.log(
      `\nFirebase > Authentication > Apple (Android/web): Services ID ${cfg.services_id}, team ${cfg.team_id}, key ${cfg.key_id}`,
    );
    console.log(`Apple Services ID return URL: https://${project}.firebaseapp.com/__/auth/handler`);
    process.exit(ok ? 0 : 1);
  }
  if (command === 'secret') {
    if (!report(secretChecks(cfg))) process.exit(1);
    console.log(`\n${clientSecret(cfg, readFileSync(cfg.private_key_path, 'utf8'))}`);
    return;
  }
  console.error('Usage: pnpm apple:login check|secret');
  process.exit(1);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
