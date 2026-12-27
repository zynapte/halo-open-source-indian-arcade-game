#!/usr/bin/env node
// Make sure an App Store provisioning profile for the bundle id exists, is installed, and print its name.
//   node scripts/lib/asc-profile.mjs <bundle-id> <profile-name>
// Reads ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_PATH from the environment (scripts/publish/.env via publish-env.sh).
import { createSign, X509Certificate } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const [bundleId, profileName] = process.argv.slice(2);
const { ASC_KEY_ID: kid, ASC_ISSUER_ID: iss, ASC_KEY_PATH: keyPath } = process.env;
if (!bundleId || !profileName || !kid || !iss || !keyPath) {
  console.error(
    'usage: asc-profile.mjs <bundle-id> <profile-name> (needs ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_PATH)',
  );
  process.exit(1);
}

const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const unsigned = `${b64({ alg: 'ES256', kid, typ: 'JWT' })}.${b64({ iss, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' })}`;
const sig = createSign('SHA256')
  .update(unsigned)
  .sign({ key: readFileSync(keyPath), dsaEncoding: 'ieee-p1363' });
const token = `${unsigned}.${sig.toString('base64url')}`;

async function api(path, method = 'GET', data) {
  const res = await fetch(`https://api.appstoreconnect.apple.com${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: data ? JSON.stringify(data) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new Error(`${method} ${path}: ${res.status} ${json.errors?.[0]?.detail ?? ''}`);
  return json;
}

/** The distribution certificate that is in this Mac's keychain, matched by serial number. */
function localSerial() {
  const pem = spawnSync('security', ['find-certificate', '-c', 'Apple Distribution', '-p'], {
    encoding: 'utf8',
  }).stdout;
  if (!pem) throw new Error('No "Apple Distribution" certificate in the keychain.');
  return new X509Certificate(
    pem.split('-----END CERTIFICATE-----')[0] + '-----END CERTIFICATE-----',
  ).serialNumber;
}

const bundle = (await api(`/v1/bundleIds?filter[identifier]=${bundleId}`)).data?.[0];
if (!bundle) throw new Error(`Bundle id ${bundleId} is not registered.`);
const serial = localSerial();
const certs =
  (await api('/v1/certificates?filter[certificateType]=DISTRIBUTION&limit=50')).data ?? [];
const cert = certs.find((c) => c.attributes.serialNumber.toUpperCase() === serial.toUpperCase());
if (!cert) throw new Error('The keychain certificate is not in the developer account.');

const profiles = (await api(`/v1/bundleIds/${bundle.id}/profiles`)).data ?? [];
let profile = profiles.find(
  (p) =>
    p.attributes.name === profileName &&
    p.attributes.profileState === 'ACTIVE' &&
    p.attributes.profileType === 'IOS_APP_STORE',
);
if (!profile) {
  profile = (
    await api('/v1/profiles', 'POST', {
      data: {
        type: 'profiles',
        attributes: { name: profileName, profileType: 'IOS_APP_STORE' },
        relationships: {
          bundleId: { data: { type: 'bundleIds', id: bundle.id } },
          certificates: { data: [{ type: 'certificates', id: cert.id }] },
        },
      },
    })
  ).data;
}
const dir = join(homedir(), 'Library/MobileDevice/Provisioning Profiles');
mkdirSync(dir, { recursive: true });
const file = join(dir, `${profile.attributes.uuid}.mobileprovision`);
writeFileSync(file, Buffer.from(profile.attributes.profileContent, 'base64'));
if (process.env.PROFILE_COPY) copyFileSync(file, process.env.PROFILE_COPY);
console.log(profile.attributes.name);
