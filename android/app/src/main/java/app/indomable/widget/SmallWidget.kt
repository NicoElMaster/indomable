package app.indomable.widget

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews

/** Widget 2×2: Kihap con tu racha y la barra del día. */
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
            mgr.updateAppWidget(id, build(ctx, WidgetData.view(ctx)))
        }

        fun build(ctx: Context, v: WidgetView?): RemoteViews {
            val rv = RemoteViews(ctx.packageName, R.layout.widget_small)
            rv.setInt(R.id.root, "setBackgroundResource", WidgetData.moodBg(v))
            rv.setImageViewResource(R.id.tiger, WidgetData.moodImage(v?.mood ?: "happy"))
            rv.setTextViewText(R.id.streak, if (v == null) "🔥 –" else "🔥 ${v.streak}")
            rv.setTextViewText(R.id.count, if (v == null) "" else "${v.done}/${v.total}")
            rv.setProgressBar(R.id.progress, maxOf(1, v?.total ?: 1), v?.done ?: 0, false)
            rv.setContentDescription(
                R.id.root,
                if (v == null) ctx.getString(R.string.not_connected) else "Racha de ${v.streak} días. ${v.done} de ${v.total} hoy",
            )
            rv.setOnClickPendingIntent(R.id.root, WidgetData.openApp(ctx))
            return rv
        }
    }
}
