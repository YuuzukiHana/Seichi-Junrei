package io.github.seichijunrei.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;

import com.getcapacitor.Bridge;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.ServerPath;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.*;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.*;
import java.security.spec.X509EncodedKeySpec;
import java.util.*;
import java.util.regex.*;
import java.util.zip.*;
import javax.net.ssl.HttpsURLConnection;

/** A verified, private WebView directory. Never downloads or installs native code. */
@CapacitorPlugin(name = "SeichiUpdates")
public final class SeichiUpdates extends Plugin {
    private static final String CHANNEL = "https://yuuzukihana.github.io/Seichi-Junrei/updates/";
    private static final String MANIFEST = "release-manifest.json";
    private static final String PREFS = "seichi-signed-updates";
    private static final String TAG = "SeichiUpdates";
    private static final int PART = 32 * 1024 * 1024;
    // Chosen once per process, never when an Activity is merely recreated.
    private static boolean initialized, checking, trial;
    private static long active, stable;
    private static File root;
    private static SharedPreferences state;
    private static String key;
    private static int nativeVersion;
    private final Handler main = new Handler(Looper.getMainLooper());

    @SuppressWarnings("deprecation")
    public static synchronized void prepare(Context context, Bridge.Builder builder) {
        builder.addPlugin(SeichiUpdates.class);
        // Do not allow a separately persisted, unverified Capacitor server path.
        context.getSharedPreferences(com.getcapacitor.plugin.WebView.WEBVIEW_PREFS_NAME, Context.MODE_PRIVATE)
            .edit().remove(com.getcapacitor.plugin.WebView.CAP_SERVER_PATH).apply();
        if (!initialized) {
            initialized = true;
            try {
                root = new File(Objects.requireNonNull(context.getNoBackupFilesDir()), "seichi-ota");
                state = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
                key = context.getString(R.string.seichi_ota_key).trim();
                nativeVersion = context.getPackageManager().getPackageInfo(context.getPackageName(), 0).versionCode;
                long high = state.getLong("high", 0);
                long good = state.getLong("good", 0);
                long next = state.getLong("pending", 0);
                // Consume the trial before loading any JS. A hard crash leaves 'good' untouched.
                if (good > SeichiBundle.BUILTIN_RELEASE && good <= high && valid(good)) active = stable = good;
                if (next > 0 && state.edit().remove("pending").commit()
                        && next == high && next > Math.max(good, SeichiBundle.BUILTIN_RELEASE) && valid(next)) {
                    active = next;
                    trial = true;
                }
            } catch (Exception e) {
                Log.w(TAG, "Update state unavailable; using built-in files");
                state = null;
                active = stable = 0;
                trial = false;
            }
        }
        if (active != 0) builder.setServerPath(new ServerPath(ServerPath.PathType.BASE_PATH, path(active)));
    }

    private static File slot(long serial) { return new File(root, "v" + serial); }
    private static String path(long serial) { return new File(slot(serial), "www").getAbsolutePath(); }

    private static boolean valid(long serial) {
        try {
            File directory = slot(serial);
            File receipt = new File(directory, MANIFEST);
            if (receipt.length() > 4096) return false;
            SeichiBundle bundle = SeichiBundle.verify(Files.readAllBytes(receipt.toPath()), key, nativeVersion);
            if (bundle.release != serial) return false;
            bundle.checkCode(new File(directory, "www"));
            return true;
        } catch (Exception rejected) {
            Log.w(TAG, "Invalid or incompatible local release " + serial);
            return false;
        }
    }

    @Override public void load() {
        if (trial) main.postDelayed(this::rollback, 10_000);
        else scheduleCheck();
    }

    @Override protected void handleOnDestroy() { main.removeCallbacksAndMessages(null); }

    @PluginMethod public void ready(PluginCall call) {
        main.post(() -> {
            if (trial && path(active).equals(bridge.getServerBasePath())) {
                if (state.edit().putLong("good", active).commit()) {
                    trial = false;
                    stable = active;
                    scheduleCheck();
                } else rollback();
            }
            call.resolve();
        });
    }

    private void rollback() {
        if (!trial) return;
        trial = false;
        active = stable;
        if (active == 0) bridge.setServerAssetPath("public");
        else bridge.setServerBasePath(path(active));
        Log.w(TAG, "New WebView bundle did not become ready; restored previous version");
        scheduleCheck();
    }

    private void scheduleCheck() {
        if (state == null) return;
        main.postDelayed(() -> {
            if (checking || trial) return;
            checking = true;
            new Thread(SeichiUpdates::check, "seichi-ota").start();
        }, 3000);
    }

    private static void check() {
        File staging = new File(root, "staging");
        try {
            Files.createDirectories(root.toPath());
            remove(staging);
            File[] old = root.listFiles();
            if (old != null) for (File dir : old) {
                if (dir.getName().matches("v[1-9][0-9]*") && !dir.equals(slot(active))) remove(dir);
            }
            ByteArrayOutputStream envelope = new ByteArrayOutputStream();
            fetch(MANIFEST, envelope, -1);
            byte[] signed = envelope.toByteArray();
            SeichiBundle bundle = SeichiBundle.verify(signed, key, nativeVersion);
            if (!bundle.newerThan(state.getLong("high", 0))) return;
            if (root.getUsableSpace() < bundle.bytes + bundle.unpacked + 64L * 1024 * 1024) return;
            Files.createDirectory(staging.toPath());
            File archive = new File(staging, "bundle.zip");
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            try (OutputStream sink = new DigestOutputStream(new BufferedOutputStream(new FileOutputStream(archive)), digest)) {
                for (int offset = 0; offset < bundle.bytes; offset += PART) {
                    String part = String.format(Locale.ROOT, "%d/part-%03d.bin", bundle.release, offset / PART);
                    fetch(part, sink, Math.min(PART, bundle.bytes - offset));
                }
            }
            bundle.unpack(archive, digest.digest(), new File(staging, "www"));
            Files.delete(archive.toPath());
            Files.write(new File(staging, MANIFEST).toPath(), signed);
            // Same private filesystem. The pointer is published only after all files are complete.
            if (!staging.renameTo(slot(bundle.release))) throw new IOException("Cannot commit release");
            if (!state.edit().putLong("high", bundle.release).putLong("pending", bundle.release).commit()) {
                Log.w(TAG, "Could not persist pending release");
            }
        } catch (Exception unavailable) {
            Log.i(TAG, "No usable update (" + unavailable.getClass().getSimpleName() + ")");
        } finally {
            try { remove(staging); } catch (IOException ignored) {}
        }
    }

    private static void remove(File file) throws IOException {
        if (!Files.isSymbolicLink(file.toPath()) && file.isDirectory()) {
            File[] children = file.listFiles();
            if (children != null) for (File child : children) remove(child);
        }
        Files.deleteIfExists(file.toPath());
    }

    private static void fetch(String relative, OutputStream out, int expected) throws IOException {
        HttpsURLConnection connection = (HttpsURLConnection) new URL(CHANNEL + relative).openConnection();
        try {
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(5000);
            connection.setReadTimeout(expected < 0 ? 5000 : 15000);
            connection.setUseCaches(false);
            connection.setRequestProperty("Accept-Encoding", "identity");
            int limit = expected < 0 ? 4096 : expected;
            if (connection.getResponseCode() != 200 || connection.getContentLengthLong() > limit) {
                throw new IOException("Unexpected response");
            }
            long deadline = System.nanoTime() + (expected < 0 ? 8L : 180L) * 1_000_000_000L;
            try (InputStream in = connection.getInputStream()) {
                byte[] buffer = new byte[64 * 1024];
                int received = 0;
                for (int n; (n = in.read(buffer)) != -1;) {
                    received += n;
                    if (received > limit || System.nanoTime() > deadline) throw new IOException("Transfer limit");
                    out.write(buffer, 0, n);
                }
                if (expected >= 0 && received != expected) throw new IOException("Truncated part");
            }
        } finally { connection.disconnect(); }
    }
}

// Android-independent wire format. Only this fixed field order and ASCII grammar are accepted.
final class SeichiBundle {
    static final int BUILTIN_RELEASE = 1;
    private static final int MIB = 1024 * 1024;
    private static final String NUMBER = "([1-9][0-9]{0,9})";
    private static final Pattern ENVELOPE = Pattern.compile(
        "\\{\"payload\":\"([A-Za-z0-9+/]{1,2048}={0,2})\",\"signature\":\"([A-Za-z0-9+/]{1,100}={0,2})\"\\}\\n?");
    private static final Pattern BODY = Pattern.compile(
        "\\{\"schemaVersion\":1,\"channel\":\"stable\",\"appId\":\"io\\.github\\.seichijunrei\\.app\","
        + "\"release\":" + NUMBER + ",\"minNativeVersionCode\":" + NUMBER + ",\"maxNativeVersionCode\":" + NUMBER
        + ",\"bundleSizeBytes\":" + NUMBER + ",\"unpackedSizeBytes\":" + NUMBER + ",\"files\":" + NUMBER
        + ",\"bundleSha256\":\"([a-f0-9]{64})\",\"codeSha256\":\"([a-f0-9]{64})\"\\}");
    private static final Pattern PATH = Pattern.compile(
        "index\\.html|(?:favicon|pwa-icon)\\.svg|assets/[a-zA-Z0-9_-]{1,160}\\.(?:js|css|svg|webp|png|woff2?)"
        + "|stickers/manifest\\.json|stickers/(?:full|thumb)/[0-9a-f]{16,64}\\.webp");
    private static final Pattern ENTRY = Pattern.compile("<script\\b[^>]*\\bsrc=\"\\./(assets/[a-zA-Z0-9_-]+\\.js)\"");
    final int release, bytes, unpacked, files;
    private final String archiveHash, codeHash;

    boolean newerThan(long highest) { return release > Math.max(BUILTIN_RELEASE, highest); }

    private SeichiBundle(Matcher fields, int nativeVersion) throws IOException {
        release = Integer.parseInt(fields.group(1));
        int min = Integer.parseInt(fields.group(2)), max = Integer.parseInt(fields.group(3));
        bytes = Integer.parseInt(fields.group(4));
        unpacked = Integer.parseInt(fields.group(5));
        files = Integer.parseInt(fields.group(6));
        archiveHash = fields.group(7);
        codeHash = fields.group(8);
        require(min <= nativeVersion && nativeVersion <= max && bytes <= 320 * MIB
            && unpacked <= 320 * MIB && files <= 12_000);
    }

    static SeichiBundle verify(byte[] envelope, String spki, int nativeVersion) throws Exception {
        require(envelope.length <= 4096);
        Matcher outer = ENVELOPE.matcher(new String(envelope, StandardCharsets.US_ASCII));
        require(outer.matches());
        Base64.Decoder decoder = Base64.getDecoder();
        byte[] payload = decoder.decode(outer.group(1));
        byte[] der = decoder.decode(spki);
        // id-ecPublicKey + prime256v1, uncompressed 65-byte point.
        require(der.length == 91 && spki.startsWith("MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE"));
        PublicKey trusted = KeyFactory.getInstance("EC").generatePublic(new X509EncodedKeySpec(der));
        Signature verifier = Signature.getInstance("SHA256withECDSA");
        verifier.initVerify(trusted);
        verifier.update(payload);
        require(verifier.verify(decoder.decode(outer.group(2))));
        Matcher fields = BODY.matcher(new String(payload, StandardCharsets.US_ASCII));
        require(fields.matches());
        return new SeichiBundle(fields, nativeVersion);
    }

    void unpack(File archive, byte[] digest, File www) throws Exception {
        require(archive.length() == bytes && archiveHash.equals(hex(digest)) && www.mkdir());
        Set<String> seen = new HashSet<>();
        byte[] buf = new byte[65536];
        long total = 0;
        try (ZipInputStream zip = new ZipInputStream(new BufferedInputStream(new FileInputStream(archive)))) {
            for (ZipEntry entry; (entry = zip.getNextEntry()) != null;) {
                String name = entry.getName();
                // Only regular, stored data is emitted by our packer. No extraction of symlinks or directory records.
                require(PATH.matcher(name).matches() && seen.add(name) && seen.size() <= files
                    && entry.getMethod() == ZipEntry.STORED && entry.getSize() > 0 && entry.getSize() <= 32 * MIB);
                File dest = new File(www, name);
                require(dest.getCanonicalPath().startsWith(www.getCanonicalPath() + File.separator));
                Files.createDirectories(dest.getParentFile().toPath());
                require(dest.createNewFile());
                try (OutputStream out = new BufferedOutputStream(new FileOutputStream(dest))) {
                    for (int n; (n = zip.read(buf)) != -1;) {
                        total += n;
                        require(total <= unpacked);
                        out.write(buf, 0, n);
                    }
                }
                require(dest.length() == entry.getSize());
            }
        }
        require(total == unpacked && seen.size() == files);
        checkCode(www);
    }

    // Keep cold launch bounded: recheck all executable assets and metadata, not 200 MiB of WebP pixels.
    void checkCode(File www) throws Exception {
        TreeSet<String> names = new TreeSet<>();
        for (String name : new String[]{"index.html", "favicon.svg", "pwa-icon.svg", "stickers/manifest.json"}) {
            if (new File(www, name).isFile()) names.add(name);
        }
        File[] assets = new File(www, "assets").listFiles();
        require(assets != null && assets.length <= 512);
        for (File asset : assets) names.add("assets/" + asset.getName());
        File index = new File(www, "index.html");
        require(index.length() > 0 && index.length() <= MIB);
        Matcher entry = ENTRY.matcher(new String(Files.readAllBytes(index.toPath()), StandardCharsets.UTF_8));
        require(entry.find() && names.contains(entry.group(1)));
        MessageDigest tree = MessageDigest.getInstance("SHA-256");
        MessageDigest leaf = MessageDigest.getInstance("SHA-256");
        long total = 0;
        byte[] buf = new byte[65536];
        for (String name : names) {
            File file = new File(www, name);
            require(PATH.matcher(name).matches() && file.isFile() && !Files.isSymbolicLink(file.toPath()));
            require((total += file.length()) <= 32 * MIB);
            tree.update(name.getBytes(StandardCharsets.US_ASCII));
            tree.update((byte) 0);
            try (InputStream in = new FileInputStream(file)) {
                for (int n; (n = in.read(buf)) != -1;) leaf.update(buf, 0, n);
            }
            tree.update(leaf.digest());
        }
        require(codeHash.equals(hex(tree.digest())));
    }

    private static void require(boolean ok) throws IOException {
        if (!ok) throw new IOException("Invalid release");
    }

    private static String hex(byte[] bytes) {
        StringBuilder hex = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) hex.append(Integer.toHexString(0x100 | (b & 0xff)).substring(1));
        return hex.toString();
    }
}
