package io.github.seichijunrei.app;

import android.content.Context;
import android.content.SharedPreferences;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONException;
import org.json.JSONObject;

/**
 * Capacitor 7 原生桌面小组件桥接插件。
 *
 * MainActivity 在初始化 Bridge 前调用
 * registerPlugin(SeichiWidgetBridgePlugin.class) 注册本地插件。
 */
@CapacitorPlugin(name = "SeichiWidgetBridge")
public final class SeichiWidgetBridgePlugin extends Plugin {

    private static final String[] SNAPSHOT_FIELDS = {
            "season",
            "day",
            "dateLabel",
            "dayTitle",
            "regionLabel",
            "spotRoleLabel",
            "nextSpotName",
            "nextSpotNameJa",
            "nextSpotTimeSlot",
            "hotelNameZh",
            "isPrivateOnsen",
            "transitWarning",
            "stampCount",
            "updatedAt"
    };

    /**
     * 保存前端传入的 TodayWidgetSnapshot。
     *
     * 整份快照以单个 JSON 文档写入 SharedPreferences，
     * 保留数字、布尔值、字符串和显式 null 的原始类型。
     * 新快照完全取代旧快照，避免上一日的住宿或交通信息残留。
     */
    @PluginMethod
    public void updateWidget(PluginCall call) {
        JSONObject input = call.getData();
        JSONObject snapshot = new JSONObject();

        try {
            for (String key : SNAPSHOT_FIELDS) {
                if (!input.has(key)) {
                    continue;
                }

                Object value = input.opt(key);

                if (value == null || value == JSONObject.NULL) {
                    snapshot.put(key, JSONObject.NULL);
                    continue;
                }

                if (!isValidFieldValue(key, value)) {
                    call.reject(
                            "小组件字段类型不正确：" + key,
                            "INVALID_WIDGET_FIELD"
                    );
                    return;
                }

                snapshot.put(key, value);
            }
        } catch (JSONException exception) {
            call.reject(
                    "无法解析小组件行程数据。",
                    "INVALID_WIDGET_SNAPSHOT",
                    exception
            );
            return;
        }

        if (snapshot.length() == 0) {
            call.reject(
                    "未收到有效的小组件行程字段。",
                    "EMPTY_WIDGET_SNAPSHOT"
            );
            return;
        }

        String serialized = snapshot.toString();

        if (serialized == null) {
            call.reject(
                    "无法序列化小组件行程数据。",
                    "WIDGET_SERIALIZATION_FAILED"
            );
            return;
        }

        Context context = getContext();

        try {
            SharedPreferences preferences =
                    SeichiTodayWidgetProvider.getWidgetPreferences(context);

            boolean saved = preferences.edit()
                    .putString(
                            SeichiTodayWidgetProvider.SNAPSHOT_KEY,
                            serialized
                    )
                    .commit();

            if (!saved) {
                call.reject(
                        "无法将今日行程写入本地存储。",
                        "WIDGET_STORAGE_FAILED"
                );
                return;
            }
        } catch (SecurityException | IllegalStateException exception) {
            call.reject(
                    "无法访问小组件本地存储。",
                    "WIDGET_STORAGE_FAILED",
                    exception
            );
            return;
        }

        try {
            SeichiTodayWidgetProvider.requestRefreshAll(context);
        } catch (SecurityException | IllegalStateException exception) {
            call.reject(
                    "今日行程已保存，但桌面小组件刷新失败。",
                    "WIDGET_REFRESH_FAILED",
                    exception
            );
            return;
        }

        call.resolve();
    }

    /**
     * 返回当前持久化的原始快照。
     * 首次同步前返回空 JSON 对象，桌面端独立显示初始卡片。
     */
    @PluginMethod
    public void getWidgetSnapshot(PluginCall call) {
        try {
            SharedPreferences preferences =
                    SeichiTodayWidgetProvider.getWidgetPreferences(
                            getContext()
                    );

            String saved = preferences.getString(
                    SeichiTodayWidgetProvider.SNAPSHOT_KEY,
                    null
            );

            if (saved == null || saved.trim().isEmpty()) {
                call.resolve(new JSObject());
                return;
            }

            JSObject snapshot = new JSObject(saved);
            call.resolve(snapshot);
        } catch (JSONException | ClassCastException exception) {
            call.reject(
                    "已保存的小组件快照格式不正确。",
                    "WIDGET_SNAPSHOT_CORRUPT",
                    exception
            );
        } catch (SecurityException | IllegalStateException exception) {
            call.reject(
                    "无法读取小组件本地存储。",
                    "WIDGET_STORAGE_FAILED",
                    exception
            );
        }
    }

    private static boolean isValidFieldValue(
            String key,
            Object value
    ) {
        switch (key) {
            case "day":
                return isIntegerInRange(
                        value,
                        1,
                        Integer.MAX_VALUE
                );

            case "stampCount":
                return isIntegerInRange(
                        value,
                        0,
                        Integer.MAX_VALUE
                );

            case "isPrivateOnsen":
                return value instanceof Boolean;

            case "updatedAt":
                if (value instanceof String) {
                    return true;
                }

                if (value instanceof Number) {
                    double timestamp = ((Number) value).doubleValue();

                    return !Double.isNaN(timestamp)
                            && !Double.isInfinite(timestamp);
                }

                return false;

            case "season":
            case "dateLabel":
            case "dayTitle":
            case "regionLabel":
            case "spotRoleLabel":
            case "nextSpotName":
            case "nextSpotNameJa":
            case "nextSpotTimeSlot":
            case "hotelNameZh":
            case "transitWarning":
                return value instanceof String;

            default:
                return false;
        }
    }

    private static boolean isIntegerInRange(
            Object value,
            int minimum,
            int maximum
    ) {
        if (value instanceof Number) {
            double number = ((Number) value).doubleValue();

            return !Double.isNaN(number)
                    && !Double.isInfinite(number)
                    && number >= minimum
                    && number <= maximum
                    && number == Math.rint(number);
        }

        if (value instanceof String) {
            String text = ((String) value).trim();

            if (text.isEmpty()) {
                return false;
            }

            try {
                int number = Integer.parseInt(text);

                return number >= minimum && number <= maximum;
            } catch (NumberFormatException exception) {
                return false;
            }
        }

        return false;
    }
}
