package io.github.seichijunrei.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONException;
import org.json.JSONObject;

import java.util.Locale;

/**
 * 铃兰巡礼手账桌面小组件。
 *
 * AndroidManifest.xml 中的 receiver 使用本类，并通过
 * android.appwidget.provider 元数据关联 @xml/seichi_widget_info。
 */
public final class SeichiTodayWidgetProvider extends AppWidgetProvider {

    private static final String TAG = "SeichiTodayWidget";

    static final String PREFS_NAME = "seichi_today_widget_prefs";
    static final String SNAPSHOT_KEY = "today_widget_snapshot";

    private static final int WIDE_WIDGET_WIDTH_DP = 320;
    private static final int TALL_WIDGET_HEIGHT_DP = 145;
    private static final int MAX_DISPLAY_CODE_POINTS = 256;

    private static final int WINTER_ACCENT = 0xFFC4E6FA;
    private static final int SUMMER_ACCENT = 0xFFFFDB91;

    static SharedPreferences getWidgetPreferences(Context context) {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    /**
     * SharedPreferences 中的整份 JSON 快照由桥接插件一次性写入。
     * 所有小组件读取同一份数据，避免不同日期的字段混合显示。
     */
    private static JSONObject readSnapshot(Context context) {
        try {
            String saved = getWidgetPreferences(context)
                    .getString(SNAPSHOT_KEY, null);

            if (saved == null || saved.trim().isEmpty()) {
                return new JSONObject();
            }

            return new JSONObject(saved);
        } catch (JSONException | ClassCastException exception) {
            Log.w(TAG, "今日行程数据无法读取，已恢复初始卡片。");
            return new JSONObject();
        }
    }

    /**
     * 发送显式广播，刷新当前安装的全部巡礼手账小组件。
     */
    public static void requestRefreshAll(Context context) {
        Context appContext = context.getApplicationContext();

        if (appContext == null) {
            appContext = context;
        }

        AppWidgetManager manager = AppWidgetManager.getInstance(appContext);

        if (manager == null) {
            return;
        }

        ComponentName provider = new ComponentName(
                appContext,
                SeichiTodayWidgetProvider.class
        );

        int[] widgetIds = manager.getAppWidgetIds(provider);

        if (widgetIds == null || widgetIds.length == 0) {
            return;
        }

        Intent updateIntent = new Intent(
                appContext,
                SeichiTodayWidgetProvider.class
        );

        updateIntent.setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);

        updateIntent.putExtra(
                AppWidgetManager.EXTRA_APPWIDGET_IDS,
                widgetIds
        );

        appContext.sendBroadcast(updateIntent);
    }

    @Override
    public void onUpdate(
            Context context,
            AppWidgetManager appWidgetManager,
            int[] appWidgetIds
    ) {
        if (appWidgetIds == null || appWidgetIds.length == 0) {
            return;
        }

        JSONObject snapshot = readSnapshot(context);
        PendingIntent openAppIntent = createOpenAppIntent(context);

        for (int appWidgetId : appWidgetIds) {
            Bundle options = appWidgetManager.getAppWidgetOptions(appWidgetId);

            updateSingleWidget(
                    context,
                    appWidgetManager,
                    appWidgetId,
                    options,
                    snapshot,
                    openAppIntent
            );
        }
    }

    @Override
    public void onAppWidgetOptionsChanged(
            Context context,
            AppWidgetManager appWidgetManager,
            int appWidgetId,
            Bundle newOptions
    ) {
        super.onAppWidgetOptionsChanged(
                context,
                appWidgetManager,
                appWidgetId,
                newOptions
        );

        updateSingleWidget(
                context,
                appWidgetManager,
                appWidgetId,
                newOptions,
                readSnapshot(context),
                createOpenAppIntent(context)
        );
    }

    private static PendingIntent createOpenAppIntent(Context context) {
        Intent launchIntent = new Intent(context, MainActivity.class);

        launchIntent.setAction(Intent.ACTION_MAIN);
        launchIntent.addCategory(Intent.CATEGORY_LAUNCHER);

        launchIntent.addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK
                        | Intent.FLAG_ACTIVITY_CLEAR_TOP
        );

        return PendingIntent.getActivity(
                context,
                0,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT
                        | PendingIntent.FLAG_IMMUTABLE
        );
    }

    private static void updateSingleWidget(
            Context context,
            AppWidgetManager manager,
            int appWidgetId,
            Bundle options,
            JSONObject snapshot,
            PendingIntent openAppIntent
    ) {
        RemoteViews views = new RemoteViews(
                context.getPackageName(),
                R.layout.widget_seichi_today
        );

        views.setOnClickPendingIntent(
                R.id.widget_root,
                openAppIntent
        );

        if (snapshot.length() == 0) {
            bindInitialCard(views);
        } else {
            int minWidth = options == null
                    ? 250
                    : options.getInt(
                            AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH,
                            250
                    );

            int minHeight = options == null
                    ? 110
                    : options.getInt(
                            AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT,
                            110
                    );

            bindSnapshot(
                    views,
                    snapshot,
                    minWidth >= WIDE_WIDGET_WIDTH_DP,
                    minHeight >= TALL_WIDGET_HEIGHT_DP
            );
        }

        manager.updateAppWidget(appWidgetId, views);
    }

    private static void bindInitialCard(RemoteViews views) {
        views.setTextViewText(
                R.id.widget_season,
                "❄️冬季篇"
        );

        views.setTextColor(
                R.id.widget_season,
                WINTER_ACCENT
        );

        views.setTextViewText(
                R.id.widget_day_date,
                "Day 01 · 东京"
        );

        views.setTextViewText(
                R.id.widget_stamp_count,
                "朱印 0"
        );

        views.setTextViewText(
                R.id.widget_day_title,
                "从池袋的乐队街区走到下北泽"
        );

        views.setTextViewText(
                R.id.widget_spot_role,
                "当日首站"
        );

        views.setTextViewText(
                R.id.widget_next_name,
                "池袋站"
        );

        views.setTextViewText(
                R.id.widget_next_time,
                "上午"
        );

        views.setViewVisibility(
                R.id.widget_next_time,
                View.VISIBLE
        );

        views.setTextViewText(
                R.id.widget_next_ja,
                ""
        );

        views.setViewVisibility(
                R.id.widget_next_ja,
                View.GONE
        );

        views.setTextViewText(
                R.id.widget_hotel_name,
                "轻触查看今晚的住宿安排"
        );

        views.setTextViewText(
                R.id.widget_transit_warning,
                "铃兰巡礼手账 · 返程前请确认末班车"
        );

        views.setContentDescription(
                R.id.widget_root,
                "铃兰巡礼手账，冬季篇，Day 01，东京，"
                        + "从池袋的乐队街区走到下北泽。"
                        + "当日首站池袋站。轻触打开今日行程。"
        );
    }

    private static void bindSnapshot(
            RemoteViews views,
            JSONObject snapshot,
            boolean wide,
            boolean tall
    ) {
        String season = readDisplayText(snapshot, "season");

        boolean summer = "summer".equalsIgnoreCase(season)
                || "夏季".equals(season)
                || "夏季篇".equals(season)
                || "夏".equals(season);

        String seasonLabel = summer ? "🌻夏季篇" : "❄️冬季篇";

        int day = Math.max(
                1,
                snapshot.optInt("day", 1)
        );

        int stampCount = Math.max(
                0,
                snapshot.optInt("stampCount", 0)
        );

        String dateLabel = readDisplayText(snapshot, "dateLabel");
        String dayTitle = readDisplayText(snapshot, "dayTitle");
        String regionLabel = readDisplayText(snapshot, "regionLabel");

        String spotRoleLabel = readDisplayText(
                snapshot,
                "spotRoleLabel"
        );

        if (spotRoleLabel.isEmpty()) {
            spotRoleLabel = "当日首站";
        }

        String nextNameZh = readDisplayText(
                snapshot,
                "nextSpotName"
        );

        String nextNameJa = readDisplayText(
                snapshot,
                "nextSpotNameJa"
        );

        String nextTime = readDisplayText(
                snapshot,
                "nextSpotTimeSlot"
        );

        String hotelName = readDisplayText(
                snapshot,
                "hotelNameZh"
        );

        boolean privateOnsen = snapshot.optBoolean(
                "isPrivateOnsen",
                false
        );

        String transitWarning = readDisplayText(
                snapshot,
                "transitWarning"
        );

        String dayNumber = String.format(
                Locale.ROOT,
                "Day %02d",
                day
        );

        String headerDetail = dateLabel;

        if (headerDetail.isEmpty()) {
            headerDetail = regionLabel;
        } else if (wide) {
            headerDetail = joinDistinct(headerDetail, regionLabel);
        }

        if (headerDetail.isEmpty()) {
            headerDetail = "铃兰巡礼手账";
        }

        String dayDate = dayNumber + " · " + headerDetail;

        if (dayTitle.isEmpty()) {
            dayTitle = regionLabel.isEmpty()
                    ? "今日巡礼"
                    : regionLabel + " · 今日巡礼";
        }

        String nextName = nextNameZh.isEmpty()
                ? nextNameJa
                : nextNameZh;

        boolean hasNextSpot = !nextName.isEmpty();

        boolean hasJapaneseName = !nextNameZh.isEmpty()
                && !nextNameJa.isEmpty()
                && !nextNameZh.equals(nextNameJa);

        boolean showJapaneseRow = tall && hasJapaneseName;

        if (!hasNextSpot) {
            nextName = "今日暂无行程景点";
            nextTime = "";
        } else if (wide && hasJapaneseName && !showJapaneseRow) {
            nextName = joinDistinct(nextNameZh, nextNameJa);
        }

        if (hotelName.isEmpty()) {
            hotelName = privateOnsen
                    ? "私汤旅宿"
                    : "未记录今晚的住宿";
        }

        if (privateOnsen && !hotelName.startsWith("♨")) {
            hotelName = "♨️ " + hotelName;
        }

        if (transitWarning.isEmpty()) {
            transitWarning = "铃兰巡礼手账 · 返程前请确认末班车";
        }

        views.setTextViewText(
                R.id.widget_season,
                seasonLabel
        );

        views.setTextColor(
                R.id.widget_season,
                summer ? SUMMER_ACCENT : WINTER_ACCENT
        );

        views.setTextViewText(
                R.id.widget_day_date,
                dayDate
        );

        views.setTextViewText(
                R.id.widget_stamp_count,
                "朱印 " + stampCount
        );

        views.setTextViewText(
                R.id.widget_day_title,
                dayTitle
        );

        views.setTextViewText(
                R.id.widget_spot_role,
                spotRoleLabel
        );

        views.setTextViewText(
                R.id.widget_next_name,
                nextName
        );

        views.setTextViewText(
                R.id.widget_next_time,
                nextTime
        );

        views.setViewVisibility(
                R.id.widget_next_time,
                nextTime.isEmpty() ? View.GONE : View.VISIBLE
        );

        views.setTextViewText(
                R.id.widget_next_ja,
                showJapaneseRow ? nextNameJa : ""
        );

        views.setViewVisibility(
                R.id.widget_next_ja,
                showJapaneseRow ? View.VISIBLE : View.GONE
        );

        views.setTextViewText(
                R.id.widget_hotel_name,
                hotelName
        );

        views.setTextViewText(
                R.id.widget_transit_warning,
                transitWarning
        );

        StringBuilder description = new StringBuilder();

        description.append("铃兰巡礼手账，")
                .append(summer ? "夏季篇" : "冬季篇")
                .append("，")
                .append(dayNumber);

        appendDescription(description, dateLabel);

        if (!regionLabel.equals(dateLabel)) {
            appendDescription(description, regionLabel);
        }

        appendDescription(description, dayTitle);

        description.append("，已收集朱印")
                .append(stampCount)
                .append("枚");

        if (hasNextSpot) {
            description.append("，")
                    .append(spotRoleLabel)
                    .append(nextNameZh.isEmpty() ? nextNameJa : nextNameZh);

            if (hasJapaneseName) {
                appendDescription(description, nextNameJa);
            }

            appendDescription(description, nextTime);
        } else {
            appendDescription(description, nextName);
        }

        description.append("，今晚住宿");

        if (privateOnsen) {
            description.append("，含私汤");
        }

        appendDescription(
                description,
                hotelName.replace("♨️", "").replace("♨", "").trim()
        );

        appendDescription(description, transitWarning);

        description.append("。轻触打开今日行程。");

        views.setContentDescription(
                R.id.widget_root,
                description.toString()
        );
    }

    private static void appendDescription(
            StringBuilder builder,
            String value
    ) {
        if (!value.isEmpty()) {
            builder.append("，").append(value);
        }
    }

    private static String joinDistinct(String first, String second) {
        if (first.isEmpty()) {
            return second;
        }

        if (second.isEmpty() || first.equals(second)) {
            return first;
        }

        return first + " · " + second;
    }

    /**
     * 保留原始快照，仅整理发送给桌面进程的单行文字。
     */
    private static String readDisplayText(
            JSONObject snapshot,
            String key
    ) {
        Object value = snapshot.opt(key);

        if (!(value instanceof String)) {
            return "";
        }

        String text = ((String) value)
                .replace('\r', ' ')
                .replace('\n', ' ')
                .replace('\t', ' ')
                .replace('\u2028', ' ')
                .replace('\u2029', ' ')
                .trim();

        if (text.length() > MAX_DISPLAY_CODE_POINTS
                && text.codePointCount(0, text.length())
                > MAX_DISPLAY_CODE_POINTS) {
            int end = text.offsetByCodePoints(
                    0,
                    MAX_DISPLAY_CODE_POINTS
            );

            return text.substring(0, end) + "…";
        }

        return text;
    }
}
