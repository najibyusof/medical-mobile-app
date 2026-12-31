'use strict';

// Shared release signing configuration. Keystore and passwords must stay outside the repository:
//   - default: ~/.myfamilyhealth-release/credentials.properties
//   - or ANDROID_KEYSTORE_PROPERTIES=/path/to/credentials.properties
//   - or env vars ANDROID_KEYSTORE, ANDROID_KEYSTORE_PASSWORD,
//     ANDROID_KEY_ALIAS and optional ANDROID_KEY_PASSWORD / ANDROID_KEYSTORE_TYPE
// The credentials file uses these keys:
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

function loadSigningConfig() {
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

  return { keystorePath, keystoreType, keyAlias, storePassword, keyPassword };
}

function findJava() {
  const javaHome = process.env.JAVA_HOME;
  const javaCandidate = javaHome
    ? path.join(javaHome, 'bin', process.platform === 'win32' ? 'java.exe' : 'java')
    : null;
  return javaCandidate && fs.existsSync(javaCandidate) ? javaCandidate : 'java';
}

function findJdkTool(javaCmd, tool) {
  const exe = process.platform === 'win32' ? tool + '.exe' : tool;
  if (javaCmd !== 'java') {
    const candidate = path.join(path.dirname(javaCmd), exe);
    if (fs.existsSync(candidate)) return candidate;
  }
  return tool;
}

function sha256File(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

module.exports = {
  mobileRoot,
  projectRoot,
  fail,
  run,
  rmIfExists,
  loadSigningConfig,
  findJava,
  findJdkTool,
  sha256File,
};
