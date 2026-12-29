package app.indomable.widget

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews

/** Widget 2×2: Kihap con tu racha. */
class SmallWidget : AppWidgetProvider() {
    override fun onUpdate(ctx: Context, mgr: AppWidgetManager, ids: IntArray) {
        ids.forEach { render(ctx, mgr, it) }
        WidgetData.schedule(ctx)
        if (System.currentTimeMillis() - WidgetData.lastFetch(ctx) > 5 * 60_000) WidgetData.refreshNow(ctx)
    }

    override fun onEnabled(ctx: Context) = WidgetData.schedule(ctx)

    override fun onReceive(ctx: Context, intent: Intent) {
        super.onReceive(ctx, intent)
        if (intent.action == WidgetData.ACTION_REFRESH) WidgetData.refreshNow(ctx)
    }

    companion object {
        fun render(ctx: Context, mgr: AppWidgetManager, id: Int) {
            val rv = RemoteViews(ctx.packageName, R.layout.widget_small)
            val v = WidgetData.view(ctx)
            rv.setImageViewResource(R.id.tiger, WidgetData.moodImage(v?.mood ?: "happy"))
            rv.setTextViewText(R.id.streak, if (v == null) "🔥 –" else "🔥 ${v.streak}")
            rv.setTextViewText(R.id.count, if (v == null) "" else "${v.done}/${v.total}")
            rv.setOnClickPendingIntent(R.id.root, WidgetData.openApp(ctx))
            mgr.updateAppWidget(id, rv)
        }
    }
}
