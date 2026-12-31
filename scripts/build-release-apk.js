#!/usr/bin/env node
'use strict';

// Build, zipalign, sign and verify the Android release APK.
// Signing material stays outside the repository:
//   - default: ~/.myfamilyhealth-release/credentials.properties
//   - or ANDROID_KEYSTORE_PROPERTIES=/path/to/credentials.properties
//   - or env vars ANDROID_KEYSTORE, ANDROID_KEYSTORE_PASSWORD,
//     ANDROID_KEY_ALIAS and optional ANDROID_KEY_PASSWORD / ANDROID_KEYSTORE_TYPE
// The credentials file uses the same keys as the existing file:
//   keystore=..., storePassword=..., keyPassword=..., keyAlias=...

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const mobileRoot = path.resolve(__dirname, '..');
const projectRoot = path.resolve(mobileRoot, '..');

function fail(message) {
  console.error('\nERROR: ' + message + '\n');
  process.exit(1);
}

function isInside(childPath, parentPath) {
  const rel = path.relative(path.resolve(parentPath), path.resolve(childPath));
  return rel === '' || (rel !== '..' && !rel.startsWith('..' + path.sep) && !path.isAbsolute(rel));
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: 'inherit', cwd: mobileRoot, ...options });
  if (result.error) {
    fail('Could not run ' + path.basename(command) + ': ' + result.error.message);
  }
  if (result.status !== 0) {
    fail(path.basename(command) + ' failed with exit code ' + result.status);
  }
}

function readProperties(file) {
  const props = {};
  for (const rawLine of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#') || line.startsWith('!')) continue;
    const index = line.search(/[=:]/);
    if (index === -1) continue;
    const key = line.slice(0, index).trim();
    let value = line.slice(index + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    props[key] = value;
  }
  return props;
}

function rmIfExists(file) {
  try {
    fs.rmSync(file, { force: true });
  } catch (_) {
    // Ignore cleanup errors.
  }
}

// 1. Load signing material from outside the repository.
const propsPath = path.resolve(
  process.env.ANDROID_KEYSTORE_PROPERTIES || path.join(os.homedir(), '.myfamilyhealth-release', 'credentials.properties')
);
const propsExists = fs.existsSync(propsPath);
const props = propsExists ? readProperties(propsPath) : {};

const keystoreFromEnv = process.env.ANDROID_KEYSTORE;
const keystoreRaw = keystoreFromEnv || props.keystore || props.storeFile;
const storePassword = process.env.ANDROID_KEYSTORE_PASSWORD || props.storePassword;
const keyAlias = process.env.ANDROID_KEY_ALIAS || props.keyAlias;
const keyPassword = process.env.ANDROID_KEY_PASSWORD || props.keyPassword || storePassword;

if (!keystoreRaw || !storePassword || !keyAlias) {
  fail(
    'Release signing is not configured. Put the keystore, storePassword, keyPassword and keyAlias in ' +
      path.join(os.homedir(), '.myfamilyhealth-release', 'credentials.properties') +
      ', or point ANDROID_KEYSTORE_PROPERTIES at your file, or set ANDROID_KEYSTORE, ' +
      'ANDROID_KEYSTORE_PASSWORD and ANDROID_KEY_ALIAS.'
  );
}

const keystorePath = keystoreFromEnv
  ? path.resolve(keystoreRaw)
  : path.resolve(path.dirname(propsPath), keystoreRaw);

if (!fs.existsSync(keystorePath)) {
  fail('Keystore file not found: ' + keystorePath);
}
if (isInside(keystorePath, projectRoot)) {
  fail('The keystore must stay outside the project folder: ' + projectRoot);
}
if (propsExists && isInside(propsPath, projectRoot)) {
  fail('The credentials file must stay outside the project folder: ' + projectRoot);
}

const keystoreType =
  process.env.ANDROID_KEYSTORE_TYPE ||
  props.storeType ||
  (/\.(p12|pfx)$/i.test(keystorePath) ? 'PKCS12' : 'JKS');

// 2. Find Android build-tools (zipalign and apksigner).
function findBuildTools() {
  const sdkCandidates = [
    process.env.ANDROID_HOME,
    process.env.ANDROID_SDK_ROOT,
    path.join(os.homedir(), 'AppData', 'Local', 'Android', 'Sdk'),
    path.join(os.homedir(), 'Library', 'Android', 'sdk'),
    path.join(os.homedir(), 'Android', 'Sdk'),
  ].filter(Boolean);

  for (const sdk of sdkCandidates) {
    const buildToolsRoot = path.join(sdk, 'build-tools');
    if (!fs.existsSync(buildToolsRoot)) continue;
    const versions = fs
      .readdirSync(buildToolsRoot)
      .filter((name) => fs.existsSync(path.join(buildToolsRoot, name)))
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    for (const version of versions) {
      const dir = path.join(buildToolsRoot, version);
      const zipalign = path.join(dir, process.platform === 'win32' ? 'zipalign.exe' : 'zipalign');
      const apksignerJar = path.join(dir, 'lib', 'apksigner.jar');
      if (fs.existsSync(zipalign) && fs.existsSync(apksignerJar)) {
        return { zipalign, apksignerJar };
      }
    }
  }
  fail('Could not find Android build-tools with zipalign and apksigner. Set ANDROID_HOME or ANDROID_SDK_ROOT.');
}

const buildTools = findBuildTools();
const javaHome = process.env.JAVA_HOME;
const javaCandidate = javaHome
  ? path.join(javaHome, 'bin', process.platform === 'win32' ? 'java.exe' : 'java')
  : null;
const javaCmd = javaCandidate && fs.existsSync(javaCandidate) ? javaCandidate : 'java';

// 3. Build the unsigned release APK with Cordova.
const cordovaBin = path.join(mobileRoot, 'node_modules', 'cordova', 'bin', 'cordova');
if (!fs.existsSync(cordovaBin)) {
  fail('Cordova is not installed. Run npm install in the mobile folder first.');
}

console.log('==> Building unsigned release APK with Cordova...');
run(process.execPath, [cordovaBin, 'build', 'android', '--release', '--', '--packageType=apk']);

const outDir = path.join(mobileRoot, 'platforms', 'android', 'app', 'build', 'outputs', 'apk', 'release');
const unsignedApk = path.join(outDir, 'app-release-unsigned.apk');
if (!fs.existsSync(unsignedApk)) {
  fail('Cordova did not produce the expected unsigned APK: ' + unsignedApk);
}

const alignedApk = path.join(outDir, 'app-release-aligned.tmp.apk');
const signedApk = path.join(outDir, 'app-release-signed.tmp.apk');
const finalApk = path.join(outDir, 'app-release.apk');
rmIfExists(alignedApk);
rmIfExists(signedApk);
rmIfExists(finalApk + '.idsig');

// 4. Zipalign.
console.log('==> Zipaligning APK...');
run(buildTools.zipalign, ['-p', '-f', '4', unsignedApk, alignedApk]);

// 5. Sign with apksigner. Passwords are passed through child environment variables only.
console.log('==> Signing APK (alias: ' + keyAlias + ', keystore: ' + keystorePath + ')...');
const signEnv = {
  ...process.env,
  MFH_RELEASE_STORE_PASS: storePassword,
  MFH_RELEASE_KEY_PASS: keyPassword,
};
run(
  javaCmd,
  [
    '-jar', buildTools.apksignerJar,
    'sign',
    '--ks', keystorePath,
    '--ks-type', keystoreType,
    '--ks-key-alias', keyAlias,
    '--ks-pass', 'env:MFH_RELEASE_STORE_PASS',
    '--key-pass', 'env:MFH_RELEASE_KEY_PASS',
    '--v4-signing-enabled', 'false',
    '--out', signedApk,
    alignedApk,
  ],
  { env: signEnv }
);

// 6. Verify before replacing the previous APK.
console.log('==> Verifying signature...');
const verify = spawnSync(
  javaCmd,
  ['-jar', buildTools.apksignerJar, 'verify', '--verbose', '--print-certs', signedApk],
  { cwd: mobileRoot, encoding: 'utf8' }
);
if (verify.status !== 0 || !verify.stdout.includes('Verifies')) {
  console.error(verify.stdout || '');
  console.error(verify.stderr || '');
  rmIfExists(alignedApk);
  rmIfExists(signedApk);
  fail('APK signature verification failed.');
}
for (const line of verify.stdout.split(/\r?\n/)) {
  if (/^(Verifies|Verified using v[23] scheme|Signer #1 certificate (DN|SHA-256 digest))/.test(line)) {
    console.log('  ' + line.trim());
  }
}

// 7. Replace the old APK and clean intermediate files.
rmIfExists(finalApk);
fs.renameSync(signedApk, finalApk);
rmIfExists(alignedApk);
rmIfExists(unsignedApk);
rmIfExists(signedApk + '.idsig');

const sha256 = crypto.createHash('sha256').update(fs.readFileSync(finalApk)).digest('hex');
const size = fs.statSync(finalApk).size;
console.log('\nSigned release APK ready: ' + finalApk);
console.log('Size: ' + size + ' bytes');
console.log('SHA-256: ' + sha256);
