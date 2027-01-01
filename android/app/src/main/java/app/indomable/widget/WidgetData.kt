package app.indomable.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.RemoteViews
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.time.LocalDate
import java.time.LocalTime
import java.util.concurrent.TimeUnit

/** Lo que muestra el widget. */
data class WidgetView(
    val streak: Int,
    val shields: Int,
    val done: Int,
    val total: Int,
    /** "💧 2 L", "🧘 Meditar"… (máx. 4) */
    val pendingIcons: List<String>,
    val mood: String,
    val msg: String,
    val level: Int,
    val name: String,
    val perfect: Boolean,
    val quote: String,
    /** Día nuevo y el servidor aún no manda el resumen de hoy. */
    val fresh: Boolean,
) {
    val pendingCount get() = (total - done).coerceAtLeast(0)
}

object WidgetData {
    private const val PREFS = "indomable"

    private fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun token(ctx: Context): String? = prefs(ctx).getString("token", null)

    fun saveToken(ctx: Context, token: String) {
        prefs(ctx).edit().putString("token", token.trim()).remove("snap").apply()
    }

    private fun cached(ctx: Context): JSONObject? =
        prefs(ctx).getString("snap", null)?.let { runCatching { JSONObject(it) }.getOrNull() }

    fun lastFetch(ctx: Context): Long = prefs(ctx).getLong("fetchedAt", 0)

    /** Descarga el resumen desde Supabase. Bloqueante: llamar fuera del hilo principal. */
    fun fetch(ctx: Context): Boolean {
        val t = token(ctx) ?: return false
        val conn = URL("${BuildConfig.SUPABASE_URL}/rest/v1/rpc/get_widget").openConnection() as HttpURLConnection
        return try {
            conn.requestMethod = "POST"
            conn.connectTimeout = 15000
            conn.readTimeout = 15000
            conn.doOutput = true
            conn.setRequestProperty("apikey", BuildConfig.SUPABASE_KEY)
            conn.setRequestProperty("Content-Type", "application/json")
            conn.outputStream.use { it.write(JSONObject().put("t", t).toString().toByteArray()) }
            if (conn.responseCode !in 200..299) return false
            val body = conn.inputStream.bufferedReader().use { it.readText() }.trim()
            if (body.isEmpty() || body == "null") return false
            val obj = JSONObject(body)
            prefs(ctx).edit().putString("snap", obj.toString()).putLong("fetchedAt", System.currentTimeMillis()).apply()
            true
        } catch (e: Exception) {
            false
        } finally {
            conn.disconnect()
        }
    }

    private fun strings(a: JSONArray?): List<String> = (0 until (a?.length() ?: 0)).map { a!!.optString(it) }

    fun view(ctx: Context): WidgetView? {
        val s = cached(ctx) ?: return null
        val today = LocalDate.now().toString()
        val name = s.optString("name")
        val quote = s.optJSONObject("quote")?.optString("t").orEmpty()
        val level = s.optInt("level", 1)
        if (s.optString("date") == today) {
            val total = s.optInt("total", 1)
            val done = s.optInt("done")
            return WidgetView(
                streak = s.optInt("streak"),
                shields = s.optInt("shields"),
                done = done,
                total = total,
                pendingIcons = strings(s.optJSONArray("pendingIcons") ?: s.optJSONArray("pending")),
                mood = s.optString("mood", "happy"),
                msg = s.optString("msg", "¡Vamos!"),
                level = level,
                name = name,
                perfect = s.optBoolean("perfect", total > 0 && done >= total),
                quote = quote,
                fresh = false,
            )
        }
        // Día nuevo y aún no hay datos de hoy
        val hour = LocalTime.now().hour
        return WidgetView(
            streak = s.optInt("nextStreak"),
            shields = s.optInt("shields"),
            done = 0,
            total = s.optInt("nextTotal", s.optInt("total", 1)),
            pendingIcons = emptyList(),
            mood = if (hour < 5) "sleep" else if (hour < 12) "happy" else "worried",
            msg = if (hour < 12) "¡Nuevo día! Empieza con un vaso de agua" else "Aún no arrancas hoy. ¡Vamos!",
            level = level,
            name = name,
            perfect = false,
            quote = "",
            fresh = true,
        )
    }

    fun moodImage(mood: String): Int = when (mood) {
        "fire" -> R.drawable.tiger_fire
        "celebrate" -> R.drawable.tiger_celebrate
        "worried" -> R.drawable.tiger_worried
        "sad" -> R.drawable.tiger_sad
        "sleep" -> R.drawable.tiger_sleep
        "kick" -> R.drawable.tiger_kick
        "drink" -> R.drawable.tiger_drink
        else -> R.drawable.tiger_happy
    }

    /** Fondo del widget según cómo vas. */
    fun moodBg(v: WidgetView?): Int = when {
        v == null -> R.drawable.wbg_blue
        v.perfect -> R.drawable.wbg_gold
        else -> when (v.mood) {
            "fire" -> R.drawable.wbg_fire
            "celebrate" -> R.drawable.wbg_gold
            "worried" -> R.drawable.wbg_purple
            "sad" -> R.drawable.wbg_slate
            "sleep" -> R.drawable.wbg_night
            "kick" -> R.drawable.wbg_green
            "drink" -> R.drawable.wbg_water
            else -> R.drawable.wbg_blue
        }
    }

    fun greeting(name: String): String {
        val h = LocalTime.now().hour
        val hi = when {
            h < 5 -> "Buenas noches"
            h < 12 -> "Buenos días"
            h < 19 -> "Buenas tardes"
            else -> "Buenas noches"
        }
        val first = name.trim().substringBefore(' ')
        return when {
            first.isEmpty() -> "¡$hi!"
            hi.length + first.length > 19 -> "¡Hola, $first!"
            else -> "$hi, $first"
        }
    }

    fun streakLabel(v: WidgetView): String = when {
        v.streak == 0 -> "¡empieza hoy!"
        v.streak == 1 -> "día seguido"
        else -> "días seguidos"
    }

    /** Franja de abajo: lo que falta, o una frase cuando el día está completo. */
    fun stripText(v: WidgetView): String = when {
        v.perfect -> if (v.quote.isNotEmpty()) "✨ ${v.quote}" else "✨ Día perfecto. ¡A descansar, campeón!"
        v.fresh -> "☀️ Día nuevo: ${v.total} metas te esperan"
        v.pendingIcons.isNotEmpty() -> {
            val extra = v.pendingCount - v.pendingIcons.size
            "Falta  " + v.pendingIcons.joinToString("  ·  ") + if (extra > 0) "  +$extra" else ""
        }
        else -> "💪 ¡Tú puedes!"
    }

    /** Barra por segmentos: uno por meta del día (máx. 20). */
    fun segments(ctx: Context, rv: RemoteViews, id: Int, done: Int, total: Int) {
        rv.removeAllViews(id)
        val n = total.coerceIn(1, 20)
        val filled = if (total <= 20) done.coerceIn(0, n) else Math.round(done * 20f / total)
        for (i in 0 until n) {
            rv.addView(id, RemoteViews(ctx.packageName, if (i < filled) R.layout.w_seg_on else R.layout.w_seg_off))
        }
    }

    fun openApp(ctx: Context): PendingIntent {
        val i = Intent(Intent.ACTION_VIEW, Uri.parse(BuildConfig.APP_URL)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        return PendingIntent.getActivity(ctx, 1, i, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }

    fun refreshIntent(ctx: Context, cls: Class<*>): PendingIntent {
        val i = Intent(ctx, cls).setAction(ACTION_REFRESH)
        return PendingIntent.getBroadcast(ctx, 2, i, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }

    fun updateAll(ctx: Context) {
        val mgr = AppWidgetManager.getInstance(ctx)
        mgr.getAppWidgetIds(ComponentName(ctx, DayWidget::class.java)).forEach { DayWidget.render(ctx, mgr, it) }
        mgr.getAppWidgetIds(ComponentName(ctx, SmallWidget::class.java)).forEach { SmallWidget.render(ctx, mgr, it) }
    }

    /** Última versión publicada en GitHub: (número, enlace de descarga). Bloqueante. */
    fun latestRelease(): Pair<Int, String>? {
        val conn = URL("https://api.github.com/repos/${BuildConfig.REPO}/releases/latest").openConnection() as HttpURLConnection
        return try {
            conn.connectTimeout = 10000
            conn.readTimeout = 10000
            conn.setRequestProperty("Accept", "application/vnd.github+json")
            conn.setRequestProperty("User-Agent", "indomable-widget")
            if (conn.responseCode != 200) return null
            val o = JSONObject(conn.inputStream.bufferedReader().use { it.readText() })
            val n = o.optString("tag_name").removePrefix("widget-").toIntOrNull() ?: return null
            var url = o.optString("html_url")
            val assets = o.optJSONArray("assets")
            for (i in 0 until (assets?.length() ?: 0)) {
                val a = assets!!.getJSONObject(i)
                if (a.optString("name").endsWith(".apk")) url = a.optString("browser_download_url")
            }
            n to url
        } catch (e: Exception) {
            null
        } finally {
            conn.disconnect()
        }
    }

    private val online = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()

    /** Actualiza cada 30 minutos (mínimo que permite Android para widgets). */
    fun schedule(ctx: Context) {
        val req = PeriodicWorkRequestBuilder<RefreshWorker>(30, TimeUnit.MINUTES).setConstraints(online).build()
        WorkManager.getInstance(ctx).enqueueUniquePeriodicWork("indomable-refresh", ExistingPeriodicWorkPolicy.KEEP, req)
    }

    fun refreshNow(ctx: Context) {
        val req = OneTimeWorkRequestBuilder<RefreshWorker>().setConstraints(online).build()
        WorkManager.getInstance(ctx).enqueueUniqueWork("indomable-now", ExistingWorkPolicy.REPLACE, req)
    }

    const val ACTION_REFRESH = "app.indomable.widget.REFRESH"
}
