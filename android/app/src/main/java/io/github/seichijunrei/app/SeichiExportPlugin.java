package io.github.seichijunrei.app;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.IOException;
import java.io.OutputStream;
import java.util.UUID;

/** Streams exports directly to an app-owned photo or a user-selected document. */
@CapacitorPlugin(name = "SeichiExport")
public final class SeichiExportPlugin extends Plugin {
    private static final String ALBUM = "圣地巡礼";
    private boolean choosing;
    private boolean destroyed;
    private OutputStream stream;
    private Uri pendingPhoto;
    private String session;
    private int expected;
    private int written;

    @PluginMethod
    public synchronized void begin(PluginCall call) {
        if (destroyed || choosing || stream != null) {
            call.reject("请先完成当前文件的保存。");
            return;
        }
        String name = call.getString("filename", "").replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_").trim();
        String mime = call.getString("mimeType", "application/octet-stream");
        int size = call.getInt("size", 0);
        if (size <= 0 || name.isEmpty() || name.startsWith(".") || name.length() > 200 ||
            !mime.matches("[\\w.+-]+/[\\w.+-]+")) {
            call.reject("文件名、类型或大小无效，请重新导出。");
            return;
        }

        boolean photo = mime.equals("image/png") || mime.equals("image/webp") || mime.equals("image/jpeg");
        if (photo && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            try {
                ContentValues metadata = new ContentValues();
                metadata.put(MediaStore.Images.Media.DISPLAY_NAME, name);
                metadata.put(MediaStore.Images.Media.MIME_TYPE, mime);
                metadata.put(MediaStore.Images.Media.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/" + ALBUM);
                metadata.put(MediaStore.Images.Media.IS_PENDING, 1);
                pendingPhoto = getContext().getContentResolver().insert(
                    MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY), metadata);
                open(call, pendingPhoto);
                return;
            } catch (IOException | RuntimeException unavailable) {
                // The device may have no writable media volume. Offer the system picker.
                discard();
            }
        }

        // Only metadata is carried through the activity result. Large photos and
        // journals must never be put in the activity's saved-state Bundle.
        choosing = true;
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(mime)
            .putExtra(Intent.EXTRA_TITLE, name);
        bridge.executeOnMainThread(() -> {
            try {
                startActivityForResult(call, intent, "onDestination");
            } catch (RuntimeException unavailable) {
                synchronized (SeichiExportPlugin.this) {
                    choosing = false;
                }
                call.reject("无法打开系统文件选择器，请检查设备的文件管理应用。");
            }
        });
    }

    @ActivityCallback
    private void onDestination(PluginCall call, ActivityResult result) {
        execute(() -> finishSelection(call, result));
    }

    private synchronized void finishSelection(PluginCall call, ActivityResult result) {
        boolean waiting = choosing;
        choosing = false;
        if (call == null) return;
        if (!waiting || destroyed) {
            call.reject("保存已中断，请重新导出。");
            return;
        }
        if (result.getResultCode() == Activity.RESULT_CANCELED) {
            JSObject response = new JSObject();
            response.put("cancelled", true);
            call.resolve(response);
            return;
        }
        Intent data = result.getData();
        Uri uri = data == null ? null : data.getData();
        if (result.getResultCode() != Activity.RESULT_OK || uri == null ||
            !ContentResolver.SCHEME_CONTENT.equals(uri.getScheme())) {
            call.reject("未能读取保存位置，请重新选择。");
            return;
        }
        try {
            open(call, uri);
        } catch (IOException | RuntimeException unavailable) {
            discard();
            call.reject("无法写入这个位置，请换一个文件夹。");
        }
    }

    private void open(PluginCall call, Uri destination) throws IOException {
        if (destination == null) throw new IOException("No destination");
        stream = getContext().getContentResolver().openOutputStream(destination, "w");
        if (stream == null) throw new IOException("No output stream");
        session = UUID.randomUUID().toString();
        written = 0;
        expected = call.getInt("size", 0);
        JSObject response = new JSObject();
        response.put("session", session);
        response.put("album", pendingPhoto != null);
        call.resolve(response);
    }

    private boolean matches(PluginCall call) {
        return stream != null && session != null && session.equals(call.getString("session"));
    }

    @PluginMethod
    public synchronized void append(PluginCall call) {
        if (!matches(call)) {
            call.reject("保存已中断，请重新导出。");
            return;
        }
        try {
            String part = call.getString("data", "");
            if (part.length() > 262144 || part.isEmpty() || written != call.getInt("offset", -1)) {
                throw new IOException("Invalid chunk");
            }
            byte[] bytes = Base64.decode(part, Base64.NO_WRAP);
            if (bytes.length > expected - written) throw new IOException("Excess data");
            stream.write(bytes);
            written += bytes.length;
            call.resolve();
        } catch (IOException | RuntimeException failure) {
            discard();
            call.reject("文件写入失败，请检查剩余空间后重试。");
        }
    }

    @PluginMethod
    public synchronized void finish(PluginCall call) {
        if (!matches(call)) {
            call.reject("保存已中断，请重新导出。");
            return;
        }
        try {
            if (written != expected) throw new IOException("Incomplete export");
            stream.close();
            stream = null;
            if (pendingPhoto != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues published = new ContentValues();
                published.put(MediaStore.Images.Media.IS_PENDING, 0);
                if (getContext().getContentResolver().update(pendingPhoto, published, null, null) != 1) {
                    throw new IOException("Photo could not be published");
                }
            }
            pendingPhoto = null;
            session = null;
            call.resolve();
        } catch (IOException | RuntimeException failure) {
            discard();
            call.reject("保存未完成，请检查剩余空间后重试。");
        }
    }

    @PluginMethod
    public synchronized void cancel(PluginCall call) {
        if (matches(call)) discard();
        call.resolve();
    }

    private void discard() {
        if (stream != null) {
            try { stream.close(); } catch (IOException | RuntimeException ignored) {}
        }
        // Never delete a document provided by an external storage provider.
        if (pendingPhoto != null) {
            try { getContext().getContentResolver().delete(pendingPhoto, null, null); }
            catch (RuntimeException ignored) {}
        }
        stream = null;
        pendingPhoto = null;
        session = null;
    }

    @Override
    protected synchronized void handleOnDestroy() {
        destroyed = true;
        discard();
    }
}
