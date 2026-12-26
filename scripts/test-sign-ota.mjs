/** Run with node --test scripts/test-sign-ota.mjs. Only ephemeral test keys and fixtures. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash, generateKeyPairSync, sign, verify } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { signRelease } from './sign-ota.mjs';

const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
const receipt = 'release-manifest.json';
const sha = data => createHash('sha256').update(data).digest('hex');
const sticker = '000bee894db3192c.webp';

function fixture(t) {
  const base = mkdtempSync(join(tmpdir(), 'seichi-ota-test-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const input = join(base, 'dist-android');
  const output = join(base, 'updates');
  for (const dir of ['assets', 'stickers/full', 'stickers/thumb']) mkdirSync(join(input, dir), { recursive: true });
  writeFileSync(join(input, 'index.html'), '<script type="module" crossorigin src="./assets/main.js"></script>');
  writeFileSync(join(input, 'assets/main.js'), 'void 0');
  writeFileSync(join(input, 'stickers/manifest.json'), '{}');
  for (const dir of ['full', 'thumb']) writeFileSync(join(input, 'stickers', dir, sticker), 'fixture');
  return { base, input, output, privateKey, release: 17, minNativeVersionCode: 2, maxNativeVersionCode: 4 };
}

test('offline publisher signs exact bytes, immutable serial directories and increasing releases', t => {
  const args = fixture(t);
  const info = signRelease(args);
  const { payload, signature } = JSON.parse(readFileSync(join(args.output, receipt), 'utf8'));
  const bytes = Buffer.from(payload, 'base64');
  assert.equal(verify('sha256', bytes, publicKey, Buffer.from(signature, 'base64')), true);
  assert.deepEqual(JSON.parse(bytes), info);
  const zip = readFileSync(join(args.output, '17/part-000.bin'));
  assert.equal(sha(zip), info.bundleSha256);
  assert.equal(zip.length, info.bundleSizeBytes);
  assert.throws(() => signRelease(args), /exists/);
  assert.throws(() => signRelease({ ...args, release: 16 }), /increase/);
  assert.equal(signRelease({ ...args, release: 18 }).bundleSha256, info.bundleSha256);
  assert.deepEqual(readFileSync(join(args.output, '17/part-000.bin')), zip);
});

test('binary stdin and built-in serial 1 emit a signed receipt only, with the real archive hash', t => {
  const args = fixture(t);
  const cli = fileURLToPath(new URL('./sign-ota.mjs', import.meta.url));
  const key = privateKey.export({ format: 'der', type: 'pkcs8' });
  const result = spawnSync(process.execPath, [cli, args.input, args.output, '1', '1', '1', '-', '--manifest-only'],
    { input: key, encoding: 'utf8' });
  key.fill(0);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(readdirSync(args.output), [receipt]);
  const { payload, signature } = JSON.parse(readFileSync(join(args.output, receipt)));
  const body = Buffer.from(payload, 'base64');
  assert.equal(verify('sha256', body, publicKey, Buffer.from(signature, 'base64')), true);
  const info = JSON.parse(body);
  assert.equal(info.release, 1);
  assert.equal(info.minNativeVersionCode, 1);
  assert.equal(info.maxNativeVersionCode, 1);
  assert.deepEqual(JSON.parse(result.stdout), info);
  assert.throws(() => signRelease({ ...args, manifestOnly: true }), /built-in/);
  const actual = signRelease(args);
  assert.equal(info.bundleSha256, actual.bundleSha256);
  assert.equal(info.bundleSizeBytes, actual.bundleSizeBytes);
});

test('rejects invalid keys, invalid native bounds, serial overflow, invalid roots', t => {
  const args = fixture(t);
  for (const release of [0, -1, '01', 1.5, 2147483648]) assert.throws(() => signRelease({ ...args, release }));
  const otherKey = generateKeyPairSync('ec', { namedCurve: 'secp384r1' }).privateKey;
  assert.throws(() => signRelease({ ...args, privateKey: otherKey }), /P-256/);
  assert.throws(() => signRelease({ ...args, minNativeVersionCode: 5 }), /interval/);
  assert.throws(() => signRelease({ ...args, output: args.input }), /outside/);
});

test('refuses non-Android builds, missing entries, unpaired stickers and unlisted files', t => {
  const args = fixture(t);
  const index = join(args.input, 'index.html');
  for (const src of ['https://example.org/code.js', '/Seichi-Junrei/assets/main.js', './assets/missing.js']) {
    writeFileSync(index, '<script src="' + src + '"></script>');
    assert.throws(() => signRelease(args), /relative-path/);
  }
  writeFileSync(index, '<script src="./assets/main.js"></script>');
  writeFileSync(join(args.input, 'install.apk'), 'unexpected');
  assert.throws(() => signRelease(args), /Unexpected file/);
  rmSync(join(args.input, 'install.apk'));
  renameSync(join(args.input, 'stickers/thumb', sticker), join(args.input, 'stickers/thumb/aaaaaaaaaaaaaaaa.webp'));
  assert.throws(() => signRelease(args), /Unpaired/);
  assert.deepEqual(readdirSync(args.output), []);
});

test('32 MiB parts reassemble into exactly the signed stream', t => {
  const args = fixture(t);
  const data = Buffer.alloc(17 * 1024 * 1024, 27);
  for (const dir of ['full', 'thumb']) writeFileSync(join(args.input, 'stickers', dir, sticker), data);
  const info = signRelease(args);
  const dir = join(args.output, '17');
  assert.deepEqual(readdirSync(dir).sort(), ['part-000.bin', 'part-001.bin']);
  const part = readFileSync(join(dir, 'part-000.bin'));
  assert.equal(part.length, 32 * 1024 * 1024);
  const tail = readFileSync(join(dir, 'part-001.bin'));
  assert.equal(part.length + tail.length, info.bundleSizeBytes);
  assert.equal(createHash('sha256').update(part).update(tail).digest('hex'), info.bundleSha256);
});

test('JDK runs production verifier against valid, altered, wrong-shell, traversal and tampered cold-start fixtures', t => {
  const args = fixture(t);
  const info = signRelease(args);
  const zip = readFileSync(join(args.output, '17/part-000.bin'));
  writeFileSync(join(args.base, 'key'), publicKey.export({ format: 'der', type: 'spki' }).toString('base64'));
  const original = JSON.parse(readFileSync(join(args.output, receipt)));
  const altered = Buffer.from(original.payload, 'base64').toString().replace('"release":17', '"release":18');
  writeFileSync(join(args.base, 'bad-signature'), JSON.stringify({
    ...original, payload: Buffer.from(altered).toString('base64'),
  }));
  const malicious = Buffer.from(zip);
  const start = malicious.indexOf('assets/main.js');
  assert.ok(start > 0);
  Buffer.from('../escape01.js').copy(malicious, start);
  writeFileSync(join(args.base, 'traversal.zip'), malicious);
  function signed(name, overrides) {
    const data = Buffer.from(JSON.stringify({ ...info, ...overrides }));
    writeFileSync(join(args.base, name), JSON.stringify({
      payload: data.toString('base64'), signature: sign('sha256', data, privateKey).toString('base64'),
    }));
  }
  signed('traversal', { bundleSha256: sha(malicious) });
  signed('oversized', { bundleSizeBytes: 321 * 1024 * 1024 });
  signed('wrong-size', { unpackedSizeBytes: info.unpackedSizeBytes - 1 });
  signed('invalid-serial', { release: 0 });
  signed('built-in', { release: 1 });
  signed('next-release', { release: 2 });
  signed('wrong-app', { appId: 'com.example' });
  signed('extra-url', { url: 'https://example.org/' });

  // Compile only the Android-independent verifier in the JDK's source-file launcher.
  const source = readFileSync(new URL('../android/app/src/main/java/io/github/seichijunrei/app/SeichiUpdates.java', import.meta.url), 'utf8');
  const core = source.slice(source.indexOf('final class SeichiBundle {'));
  const imports = source.match(/^import java\..*;$/gm).join('\n');
  const probe = imports + '\n' + String.raw`
class VerifyFixture {
    interface Step { void run() throws Exception; }
    static void rejected(Step action) throws Exception {
        try { action.run(); } catch (Exception expected) { return; }
        throw new AssertionError("An invalid update was accepted");
    }
    static SeichiBundle read(String name, int shell) throws Exception {
        return SeichiBundle.verify(Files.readAllBytes(new File(name).toPath()), Files.readString(new File("key").toPath()), shell);
    }
    static byte[] sha(File file) throws Exception {
        return MessageDigest.getInstance("SHA-256").digest(Files.readAllBytes(file.toPath()));
    }
    public static void main(String[] ignored) throws Exception {
        String manifest = "updates/release-manifest.json";
        File zip = new File("updates/17/part-000.bin"), www = new File("www");
        SeichiBundle bundle = read(manifest, 2);
        if (bundle.release != 17) throw new AssertionError();
        if (read("built-in", 3).newerThan(0) || read("built-in", 3).newerThan(-1)) throw new AssertionError();
        if (!read("next-release", 3).newerThan(1) || bundle.newerThan(17) || bundle.newerThan(18)) throw new AssertionError();
        read(manifest, 4);
        rejected(() -> read(manifest, 1));
        rejected(() -> read(manifest, 5));
        for (String name : new String[]{"bad-signature", "oversized", "wrong-app", "extra-url", "invalid-serial"})
            rejected(() -> read(name, 3));
        rejected(() -> bundle.unpack(zip, new byte[32], new File("bad-hash")));
        rejected(() -> read("wrong-size", 3).unpack(zip, sha(zip), new File("wrong-unpacked")));
        File unsafe = new File("traversal.zip");
        rejected(() -> read("traversal", 3).unpack(unsafe, sha(unsafe), new File("unsafe")));
        if (new File("escape01.js").exists()) throw new AssertionError();
        bundle.unpack(zip, sha(zip), www);
        bundle.checkCode(www);
        Files.writeString(new File(www, "assets/main.js").toPath(), "altered");
        rejected(() -> bundle.checkCode(www));
    }
}
` + core;
  writeFileSync(join(args.base, 'VerifyFixture.java'), probe);
  const java = process.env.JAVA_HOME ? join(process.env.JAVA_HOME, 'bin', process.platform === 'win32' ? 'java.exe' : 'java') : 'java';
  const result = spawnSync(java, ['--source', '17', 'VerifyFixture.java'], { cwd: args.base, encoding: 'utf8', timeout: 30000 });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test('simulated process launches exercise real activation, rollback, crash recovery and ready code offline', t => {
  const args = fixture(t);
  for (const release of [17, 18, 19, 20, 21]) {
    signRelease({ ...args, release });
    writeFileSync(join(args.output, String(release), receipt), readFileSync(join(args.output, receipt)));
  }
  writeFileSync(join(args.base, 'key'), publicKey.export({ format: 'der', type: 'spki' }).toString('base64'));
  const source = readFileSync(new URL('../android/app/src/main/java/io/github/seichijunrei/app/SeichiUpdates.java', import.meta.url), 'utf8');
  const imports = source.match(/^import (?:java|javax)\..*;$/gm).join('\n');
  const plugin = source.slice(source.indexOf('public final class SeichiUpdates extends Plugin'))
    .replace('public final class SeichiUpdates', 'final class SeichiUpdates')
    .replaceAll('com.getcapacitor.plugin.WebView.', 'WebView.');
  // Minimal Android/Capacitor substitutes. Queue the watchdog, never run the network job.
  const simulation = imports + '\n' + String.raw`
class LaunchFixture {
    static Context context = new Context();
    static SharedPreferences prefs = context.prefs;
    static void check(boolean condition) { if (!condition) throw new AssertionError(); }
    static SeichiUpdates start(int expected, boolean cold) throws Exception {
        if (cold) {
            for (var field : SeichiUpdates.class.getDeclaredFields()) {
                if (!java.lang.reflect.Modifier.isStatic(field.getModifiers()) || java.lang.reflect.Modifier.isFinal(field.getModifiers())) continue;
                field.setAccessible(true);
                if (field.getType() == boolean.class) field.setBoolean(null, false);
                else if (field.getType() == long.class) field.setLong(null, 0);
                else if (field.getType() == int.class) field.setInt(null, 0);
                else field.set(null, null);
            }
        }
        Bridge.Builder builder = new Bridge.Builder();
        SeichiUpdates.prepare(context, builder);
        String path = expected == 0 ? "public" : new File("seichi-ota/v" + expected + "/www").getAbsolutePath();
        check(path.equals(builder.path));
        SeichiUpdates plugin = new SeichiUpdates();
        plugin.bridge.path = builder.path;
        plugin.load();
        return plugin;
    }
    static void stage(int serial) throws Exception {
        File src = new File("updates/" + serial);
        File dest = new File("seichi-ota/v" + serial);
        Files.createDirectories(dest.toPath());
        String manifest = "release-manifest.json";
        Files.copy(new File(src, manifest).toPath(), new File(dest, manifest).toPath());
        SeichiBundle bundle = SeichiBundle.verify(Files.readAllBytes(new File(dest, manifest).toPath()), context.getString(0), 3);
        File archive = new File(src, "part-000.bin");
        byte[] digest = MessageDigest.getInstance("SHA-256").digest(Files.readAllBytes(archive.toPath()));
        bundle.unpack(archive, digest, new File(dest, "www"));
        prefs.putLong("pending", serial).putLong("high", serial);
    }
    public static void main(String[] ignored) throws Exception {
        prefs.putLong("pending", 1).putLong("high", 1);
        start(0, true);
        stage(17);
        start(0, false);
        check(prefs.getLong("pending", 0) == 17);
        SeichiUpdates trial = start(17, true);
        check(prefs.getLong("pending", 0) == 0);
        trial.ready(new PluginCall());
        Handler.timeout.run();
        check(prefs.getLong("good", 0) == 17);
        stage(18);
        start(17, false);
        trial = start(18, true);
        Handler.timeout.run();
        check(trial.bridge.path.equals(new File("seichi-ota/v17/www").getAbsolutePath()));
        trial.ready(new PluginCall());
        check(prefs.getLong("good", 0) == 17 && prefs.getLong("high", 0) == 18);
        stage(19);
        start(19, true); // Simulated process death before ready and before watchdog.
        start(17, true);
        stage(20);
        start(20, true).ready(new PluginCall());
        start(20, true);
        Files.writeString(new File("seichi-ota/v20/www/assets/main.js").toPath(), "changed");
        start(0, true);
        stage(21);
        trial = start(21, true);
        Handler.timeout.run();
        check(trial.bridge.path.equals("public"));
    }
}
class Context {
    static final int MODE_PRIVATE = 0;
    SharedPreferences prefs = new SharedPreferences();
    SharedPreferences getSharedPreferences(String key, int mode) { return prefs; }
    String getString(int key) throws Exception { return Files.readString(new File("key").toPath()); }
    File getNoBackupFilesDir() { return new File("").getAbsoluteFile(); }
    Context getPackageManager() { return this; }
    String getPackageName() { return "io.github.seichijunrei.app"; }
    Context getPackageInfo(String name, int flags) { return this; }
    int versionCode = 3;
}
class SharedPreferences {
    Map<String, Long> numbers = new HashMap<>();
    SharedPreferences edit() { return this; }
    SharedPreferences remove(String name) { numbers.remove(name); return this; }
    SharedPreferences putLong(String name, long value) { numbers.put(name, value); return this; }
    long getLong(String name, long fallback) { return numbers.getOrDefault(name, fallback); }
    boolean commit() { return true; }
    void apply() {}
}
class Bridge {
    static class Builder {
        String path = "public";
        void addPlugin(Class<?> type) {}
        void setServerPath(ServerPath server) { path = server.path(); }
    }
    String path;
    String getServerBasePath() { return path; }
    void setServerBasePath(String value) { path = value; }
    void setServerAssetPath(String value) { path = value; }
}
record ServerPath(PathType type, String path) { enum PathType { BASE_PATH } }
class Plugin { Bridge bridge = new Bridge(); public void load() {} protected void handleOnDestroy() {} }
class PluginCall { void resolve() {} }
@interface PluginMethod {}
class Handler {
    static Runnable timeout;
    Handler(Looper main) {}
    void post(Runnable task) { task.run(); }
    void postDelayed(Runnable task, int delay) {
        if (delay == 10000) timeout = task;
        else if (delay != 3000) throw new AssertionError();
    }
    void removeCallbacksAndMessages(Object unused) {}
}
class Looper { static Looper getMainLooper() { return null; } }
class WebView { static String WEBVIEW_PREFS_NAME = "webview", CAP_SERVER_PATH = "serverBasePath"; }
class R { static class string { static int seichi_ota_key = 1; } }
class Log { static void i(String tag, String message) {} static void w(String tag, String message) {} }
` + plugin;
  writeFileSync(join(args.base, 'LaunchFixture.java'), simulation);
  const java = process.env.JAVA_HOME ? join(process.env.JAVA_HOME, 'bin', process.platform === 'win32' ? 'java.exe' : 'java') : 'java';
  const result = spawnSync(java, ['--source', '17', 'LaunchFixture.java'], { cwd: args.base, encoding: 'utf8', timeout: 30000 });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, result.stderr || result.stdout);
});
