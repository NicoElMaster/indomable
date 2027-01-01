package app.indomable.widget

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.util.SizeF
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews

/** Widget 4×2: Kihap, saludo, racha, barra del día y lo que falta. */
class DayWidget : AppWidgetProvider() {
    override fun onUpdate(ctx: Context, mgr: AppWidgetManager, ids: IntArray) {
        ids.forEach { render(ctx, mgr, it) }
        WidgetData.schedule(ctx)
        if (System.currentTimeMillis() - WidgetData.lastFetch(ctx) > 5 * 60_000) WidgetData.refreshNow(ctx)
    }

    override fun onAppWidgetOptionsChanged(ctx: Context, mgr: AppWidgetManager, id: Int, options: Bundle) {
        render(ctx, mgr, id)
    }

    override fun onEnabled(ctx: Context) = WidgetData.schedule(ctx)

    override fun onReceive(ctx: Context, intent: Intent) {
        super.onReceive(ctx, intent)
        if (intent.action == WidgetData.ACTION_REFRESH) WidgetData.refreshNow(ctx)
    }

    companion object {
        /** Cuánto cabe según el alto del widget. */
        const val COMPACT = 0
        const val MEDIUM = 1
        const val TALL = 2

        fun render(ctx: Context, mgr: AppWidgetManager, id: Int) {
            val v = WidgetData.view(ctx)
            val rv = if (Build.VERSION.SDK_INT >= 31) {
                // Android elige el diseño más grande que quepa
                RemoteViews(
                    mapOf(
                        SizeF(180f, 90f) to build(ctx, v, COMPACT),
                        SizeF(180f, 122f) to build(ctx, v, MEDIUM),
                        SizeF(180f, 148f) to build(ctx, v, TALL),
                    ),
                )
            } else {
                val h = mgr.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0)
                build(ctx, v, if (h == 0 || h >= 148) TALL else if (h >= 122) MEDIUM else COMPACT)
            }
            mgr.updateAppWidget(id, rv)
        }

        fun build(ctx: Context, v: WidgetView?, tier: Int): RemoteViews {
            val rv = RemoteViews(ctx.packageName, R.layout.widget_day)
            rv.setInt(R.id.root, "setBackgroundResource", WidgetData.moodBg(v))
            rv.setImageViewResource(R.id.tiger, WidgetData.moodImage(v?.mood ?: "happy"))
            rv.setTextViewText(R.id.hello, WidgetData.greeting(v?.name.orEmpty()))
            val msg: String
            if (v == null) {
                msg = "Conéctame y te cuento cómo vas"
                rv.setViewVisibility(R.id.level, View.GONE)
                rv.setViewVisibility(R.id.shields, View.GONE)
                rv.setTextViewText(R.id.streak, "🔥 –")
                rv.setTextViewText(R.id.streakLabel, "tu racha")
                rv.setTextViewText(R.id.count, "")
                WidgetData.segments(ctx, rv, R.id.segments, 0, 10)
                rv.setTextViewText(R.id.strip, ctx.getString(R.string.not_connected))
                rv.setContentDescription(R.id.root, ctx.getString(R.string.not_connected))
            } else {
                msg = v.msg
                // El launcher reutiliza las vistas: todo lo que se oculta en un estado se muestra explícitamente en el otro
                rv.setViewVisibility(R.id.level, View.VISIBLE)
                rv.setTextViewText(R.id.level, "⭐ ${v.level}")
                rv.setTextViewText(R.id.shields, "🧊 ${v.shields}")
                rv.setViewVisibility(R.id.shields, if (v.shields > 0) View.VISIBLE else View.GONE)
                rv.setTextViewText(R.id.streak, "🔥 ${v.streak}")
                rv.setTextViewText(R.id.streakLabel, WidgetData.streakLabel(v))
                rv.setTextViewText(R.id.count, "${v.done}/${v.total}")
                WidgetData.segments(ctx, rv, R.id.segments, v.done, v.total)
                rv.setTextViewText(R.id.strip, WidgetData.stripText(v))
                rv.setContentDescription(R.id.root, "Racha de ${v.streak} días. ${v.done} de ${v.total} hoy. ${v.msg}")
            }
            // Letra y márgenes según el alto (se fijan siempre: el launcher reutiliza las vistas)
            val dp = ctx.resources.displayMetrics.density
            val padV = ((if (tier == COMPACT) 4 else 10) * dp).toInt()
            rv.setViewPadding(R.id.content, (8 * dp).toInt(), padV, (12 * dp).toInt(), padV)
            rv.setTextViewTextSize(R.id.streak, TypedValue.COMPLEX_UNIT_SP, if (tier == COMPACT) 24f else if (tier == MEDIUM) 27f else 30f)
            rv.setTextViewText(R.id.msg, msg)
            rv.setTextViewText(R.id.msgShort, msg)
            rv.setViewVisibility(R.id.msg, if (tier == TALL) View.VISIBLE else View.GONE)
            rv.setViewVisibility(R.id.msgShort, if (tier == MEDIUM) View.VISIBLE else View.GONE)
            rv.setViewVisibility(R.id.strip, if (tier == TALL) View.VISIBLE else View.GONE)
            rv.setOnClickPendingIntent(R.id.root, WidgetData.openApp(ctx))
            rv.setOnClickPendingIntent(R.id.refresh, WidgetData.refreshIntent(ctx, DayWidget::class.java))
            return rv
        }
    }
}
