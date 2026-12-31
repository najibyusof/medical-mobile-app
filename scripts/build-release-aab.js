#!/usr/bin/env node
'use strict';

// Build, sign and verify the Android release App Bundle (AAB).
// Signing uses the same outside-repository configuration as build-release-apk.js
// (shared in release-config.js). Passwords go to jarsigner only through env vars.

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const {
  mobileRoot,
  fail,
  run,
  rmIfExists,
  loadSigningConfig,
  findJava,
  findJdkTool,
  sha256File,
} = require('./release-config');

// 1. Load signing material from outside the repository.
const signing = loadSigningConfig();
const { keystorePath, keystoreType, keyAlias, storePassword, keyPassword } = signing;
const javaCmd = findJava();
const jarsignerCmd = findJdkTool(javaCmd, 'jarsigner');
const keytoolCmd = findJdkTool(javaCmd, 'keytool');

// 2. Build the release App Bundle with Cordova.
const cordovaBin = path.join(mobileRoot, 'node_modules', 'cordova', 'bin', 'cordova');
if (!fs.existsSync(cordovaBin)) {
  fail('Cordova is not installed. Run npm install in the mobile folder first.');
}

console.log('==> Building release App Bundle with Cordova...');
run(process.execPath, [cordovaBin, 'build', 'android', '--release', '--', '--packageType=bundle']);

const outDir = path.join(mobileRoot, 'platforms', 'android', 'app', 'build', 'outputs', 'bundle', 'release');
const bundlePath = path.join(outDir, 'app-release.aab');
if (!fs.existsSync(bundlePath)) {
  fail('Cordova did not produce the expected App Bundle: ' + bundlePath);
}

const signedTmp = path.join(outDir, 'app-release-signed.tmp.aab');
rmIfExists(signedTmp);

// 3. Sign a copy of the bundle with jarsigner. Passwords are passed through
// child environment variables only, never on the command line.
console.log('==> Signing App Bundle (alias: ' + keyAlias + ', keystore: ' + keystorePath + ')...');
fs.copyFileSync(bundlePath, signedTmp);
const signEnv = {
  ...process.env,
  MFH_RELEASE_STORE_PASS: storePassword,
  MFH_RELEASE_KEY_PASS: keyPassword,
};
run(
  jarsignerCmd,
  [
    '-keystore', keystorePath,
    '-storetype', keystoreType,
    '-storepass:env', 'MFH_RELEASE_STORE_PASS',
    '-keypass:env', 'MFH_RELEASE_KEY_PASS',
    '-sigalg', 'SHA256withRSA',
    '-digestalg', 'SHA-256',
    signedTmp,
    keyAlias,
  ],
  { env: signEnv }
);

// 4. Verify before replacing the previous bundle.
console.log('==> Verifying signature...');
const verify = spawnSync(jarsignerCmd, ['-verify', signedTmp], { cwd: mobileRoot, encoding: 'utf8' });
const verifyText = (verify.stdout || '') + (verify.stderr || '');
if (verify.status !== 0 || !verifyText.includes('jar verified')) {
  console.error(verifyText);
  rmIfExists(signedTmp);
  fail('App Bundle signature verification failed.');
}
console.log('  jar verified.');

const cert = spawnSync(keytoolCmd, ['-printcert', '-jarfile', signedTmp], { cwd: mobileRoot, encoding: 'utf8' });
const certLine = (cert.stdout || '').split(/\r?\n/).find((line) => line.trim().startsWith('SHA256:'));
if (cert.status === 0 && certLine) {
  console.log('  Certificate ' + certLine.trim());
}

// 5. Replace the old bundle and remove temporary files.
rmIfExists(bundlePath);
fs.renameSync(signedTmp, bundlePath);

const sha256 = sha256File(bundlePath);
const size = fs.statSync(bundlePath).size;
console.log('\nSigned release App Bundle ready: ' + bundlePath);
console.log('Size: ' + size + ' bytes');
console.log('SHA-256: ' + sha256);
