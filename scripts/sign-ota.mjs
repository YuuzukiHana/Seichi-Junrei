/**
 * Offline producer for SeichiUpdates.java. Node 22.2+; no build, network, deploy or shell tools.
 * Usage: node scripts/sign-ota.mjs dist-android OUT/updates SERIAL MIN_CODE MAX_CODE PRIVATE_KEY|- [--manifest-only]
 */
import { createHash, createPrivateKey, sign } from 'node:crypto';
import {
  closeSync, existsSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync,
  readdirSync, realpathSync, renameSync, rmSync, writeFileSync, writeSync,
} from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32 } from 'node:zlib';

const MIB = 1024 * 1024;
const PART = 32 * MIB;
const LIMIT = 320 * MIB;
const MANIFEST = 'release-manifest.json';
const BUILTIN_RELEASE = 1;
const ALLOWED = /^(?:index\.html|(?:favicon|pwa-icon)\.svg|assets\/[a-zA-Z0-9_-]{1,160}\.(?:js|css|svg|webp|png|woff2?)|stickers\/manifest\.json|stickers\/(?:full|thumb)\/[a-f0-9]{16,64}\.webp)$/;
const DIRECTORIES = new Set(['assets', 'stickers', 'stickers/full', 'stickers/thumb']);

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function serial(value) {
  check(/^[1-9][0-9]{0,9}$/.test(String(value)) && Number(value) <= 2147483647, 'Expected a positive 32-bit integer');
  return Number(value);
}

function isInside(root, path) {
  const rel = relative(root, path);
  return rel === '' || (!rel.startsWith('..' + sep) && rel !== '..' && resolve(root, rel) === resolve(path)
    && !/^(?:[a-z]:|[\\/])/i.test(rel));
}

function scan(root, folder = '', names = []) {
  for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
    const name = folder ? folder + '/' + entry.name : entry.name;
    if (entry.isDirectory() && DIRECTORIES.has(name)) scan(root, name, names);
    else {
      check(entry.isFile() && ALLOWED.test(name) && !/[\r\n]/.test(name), 'Unexpected file or symlink: ' + name);
      names.push(name);
      check(names.length <= 12000, 'Too many files');
    }
  }
  return names;
}

// Deterministic ZIP32, STORED only. WebP pixels are already compressed.
// Emit directly into bounded parts so the whole archive is never loaded into memory.
function pack(root, output) {
  const names = scan(root).sort();
  const assets = names.filter(name => name.startsWith('assets/'));
  check(assets.length > 0 && assets.length <= 512 && names.includes('index.html'), 'Missing web entry or too many assets');
  check(names.includes('stickers/manifest.json') && names.some(name => name.startsWith('stickers/full/')),
    'Missing offline stickers');
  const entries = new Set(names);
  for (const name of names) {
    if (/^stickers\/(full|thumb)\//.test(name)) {
      const peer = name.includes('/full/') ? name.replace('/full/', '/thumb/') : name.replace('/thumb/', '/full/');
      check(entries.has(peer), 'Unpaired sticker: ' + name);
    }
  }
  const tree = createHash('sha256');
  const archive = createHash('sha256');
  const central = [];
  let bytes = 0, unpacked = 0, codeBytes = 0, fd;
  function emit(data) {
    check(bytes + data.length <= LIMIT, 'Bundle exceeds size cap');
    archive.update(data);
    if (!output) {
      bytes += data.length;
      return;
    }
    for (let index = 0; index < data.length;) {
      if (bytes % PART === 0) {
        if (fd !== undefined) closeSync(fd);
        fd = openSync(join(output, 'part-' + String(bytes / PART).padStart(3, '0') + '.bin'), 'wx');
      }
      const n = writeSync(fd, data, index, Math.min(PART - bytes % PART, data.length - index));
      check(n > 0, 'Short file write');
      index += n;
      bytes += n;
    }
  }

  try {
    for (const name of names) {
      const path = join(root, name);
      const stat = lstatSync(path);
      check(stat.isFile() && stat.size > 0 && stat.size <= PART && isInside(root, realpathSync(path)), 'Invalid file: ' + name);
      const data = readFileSync(path);
      check(data.length === stat.size, 'File changed during signing: ' + name);
      if (name === 'index.html') {
        const scripts = [...data.toString('utf8').matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)];
        check(data.length <= MIB && scripts.length > 0 && scripts.every(([, src]) =>
          /^\.\/assets\/[A-Za-z0-9_-]+\.js$/.test(src) && entries.has(src.slice(2))),
        'Use the relative-path Android build with local JS entry points');
      }
      unpacked += data.length;
      if (!name.startsWith('stickers/') || name.endsWith('.json')) {
        codeBytes += data.length;
        check(codeBytes <= PART, 'Executable assets exceed cold-start verification limit');
        tree.update(name).update('\0').update(createHash('sha256').update(data).digest());
      }

      const pathBytes = Buffer.from(name, 'ascii');
      const local = Buffer.alloc(30);
      local.writeUInt32LE(0x04034b50);
      local.writeUInt16LE(20, 4);
      local.writeUInt16LE(33, 12); // 1980-01-01
      local.writeUInt32LE(crc32(data), 14);
      local.writeUInt32LE(data.length, 18);
      local.writeUInt32LE(data.length, 22);
      local.writeUInt16LE(pathBytes.length, 26);
      const record = Buffer.alloc(46);
      record.writeUInt32LE(0x02014b50);
      record.writeUInt16LE(20, 4);
      local.copy(record, 6, 4);
      record.writeUInt32LE(bytes, 42);
      central.push(record, pathBytes);
      emit(local);
      emit(pathBytes);
      emit(data);
    }
    const offset = bytes;
    for (const data of central) emit(data);
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50);
    end.writeUInt16LE(names.length, 8);
    end.writeUInt16LE(names.length, 10);
    end.writeUInt32LE(bytes - offset, 12);
    end.writeUInt32LE(offset, 16);
    emit(end);
  } finally {
    if (fd !== undefined) closeSync(fd);
  }
  return {
    bundleSizeBytes: bytes, unpackedSizeBytes: unpacked, files: names.length,
    bundleSha256: archive.digest('hex'), codeSha256: tree.digest('hex'),
  };
}

export function signRelease({ input, output, release, minNativeVersionCode, maxNativeVersionCode, privateKey, manifestOnly = false }) {
  const root = realpathSync(input);
  release = serial(release);
  check(!manifestOnly || release === BUILTIN_RELEASE, 'Manifest-only mode is restricted to the built-in release');
  minNativeVersionCode = serial(minNativeVersionCode);
  maxNativeVersionCode = serial(maxNativeVersionCode);
  check(minNativeVersionCode <= maxNativeVersionCode, 'Invalid native version interval');
  check(privateKey?.type === 'private' && privateKey.asymmetricKeyType === 'ec'
    && privateKey.asymmetricKeyDetails?.namedCurve === 'prime256v1', 'Expected a P-256 private key');
  check(!isInside(root, resolve(output)), 'Output must be outside the Android build');
  mkdirSync(output, { recursive: true });
  output = realpathSync(output);
  check(!isInside(root, output), 'Output resolves inside the Android build');
  const destination = join(output, String(release));
  const manifest = join(output, MANIFEST);
  check(!existsSync(destination), 'That release directory already exists');
  if (existsSync(manifest)) {
    const prior = JSON.parse(readFileSync(manifest, 'utf8'));
    const previous = JSON.parse(Buffer.from(prior.payload, 'base64').toString('utf8'));
    check(release > serial(previous.release), 'Release must increase');
  }
  const temporary = mkdtempSync(join(output, '.ota-'));
  try {
    const parts = join(temporary, String(release));
    if (!manifestOnly) mkdirSync(parts);
    const info = {
      schemaVersion: 1, channel: 'stable', appId: 'io.github.seichijunrei.app',
      release, minNativeVersionCode, maxNativeVersionCode, ...pack(root, manifestOnly ? null : parts),
    };
    const payload = Buffer.from(JSON.stringify(info), 'ascii');
    const signature = sign('sha256', payload, { key: privateKey, dsaEncoding: 'der' });
    const envelope = JSON.stringify({ payload: payload.toString('base64'), signature: signature.toString('base64') });
    writeFileSync(join(temporary, MANIFEST), envelope + '\n', { flag: 'wx' });
    if (!manifestOnly) renameSync(parts, destination);
    renameSync(join(temporary, MANIFEST), manifest);
    return info;
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const [input, output, release, minNativeVersionCode, maxNativeVersionCode, keyPath, option] = process.argv.slice(2);
    const manifestOnly = option === '--manifest-only';
    check(process.argv.length === 8 || (process.argv.length === 9 && manifestOnly),
      'Usage: node scripts/sign-ota.mjs dist-android OUT/updates SERIAL MIN_CODE MAX_CODE PRIVATE_KEY|- [--manifest-only]');
    const keyFile = keyPath === '-' ? 0 : realpathSync(keyPath);
    if (keyFile !== 0) {
      check(!isInside(realpathSync(input), keyFile) && !isInside(resolve(output), keyFile)
        && !isInside(dirname(dirname(fileURLToPath(import.meta.url))), keyFile), 'Keep the key outside this repo and all output directories');
    }
    const keyData = readFileSync(keyFile);
    let privateKey;
    try {
      privateKey = keyFile === 0 || keyData[0] === 0x30
        ? createPrivateKey({ key: keyData, format: 'der', type: 'pkcs8' })
        : createPrivateKey(keyData);
    } finally { keyData.fill(0); }
    console.log(JSON.stringify(signRelease({ input, output, release, minNativeVersionCode, maxNativeVersionCode, privateKey, manifestOnly }), null, 2));
  } catch (error) {
    console.error('OTA signing failed:', error.message);
    process.exitCode = 1;
  }
}
