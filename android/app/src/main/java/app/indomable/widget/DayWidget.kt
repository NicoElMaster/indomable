package app.indomable.widget

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews

/** Widget 4×2: Kihap, racha, progreso del día y lo que falta. */
class DayWidget : AppWidgetProvider() {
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
            val rv = RemoteViews(ctx.packageName, R.layout.widget_day)
            val v = WidgetData.view(ctx)
            if (v == null) {
                rv.setImageViewResource(R.id.tiger, R.drawable.tiger_happy)
                rv.setTextViewText(R.id.streak, "🔥 –")
                rv.setTextViewText(R.id.count, "")
                rv.setTextViewText(R.id.msg, ctx.getString(R.string.not_connected))
                rv.setProgressBar(R.id.progress, 1, 0, false)
                rv.setTextViewText(R.id.pending, "")
            } else {
                rv.setImageViewResource(R.id.tiger, WidgetData.moodImage(v.mood))
                rv.setTextViewText(R.id.streak, "🔥 ${v.streak}")
                rv.setTextViewText(R.id.count, "${v.done}/${v.total}")
                rv.setTextViewText(R.id.msg, v.msg)
                rv.setProgressBar(R.id.progress, maxOf(1, v.total), v.done, false)
                val litros = String.format("%.1f", v.water / 1000f)
                val falta = if (v.pending.isEmpty()) (if (v.total > 0 && v.done >= v.total) "¡Todo listo! 🔥" else "💧 $litros L")
                else "Falta: " + v.pending.joinToString(" · ")
                rv.setTextViewText(R.id.pending, falta)
            }
            rv.setOnClickPendingIntent(R.id.root, WidgetData.openApp(ctx))
            rv.setOnClickPendingIntent(R.id.refresh, WidgetData.refreshIntent(ctx, DayWidget::class.java))
            mgr.updateAppWidget(id, rv)
        }
    }
}
