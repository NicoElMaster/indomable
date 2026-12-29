package app.indomable.widget

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.time.LocalDate
import java.time.LocalTime
import java.util.concurrent.TimeUnit

/** Lo que muestra el widget. */
data class WidgetView(
    val streak: Int,
    val done: Int,
    val total: Int,
    val pending: List<String>,
    val mood: String,
    val msg: String,
    val water: Int,
    val waterGoal: Int,
    val level: Int,
)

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

    fun view(ctx: Context): WidgetView? {
        val s = cached(ctx) ?: return null
        val today = LocalDate.now().toString()
        if (s.optString("date") == today) {
            val p = s.optJSONArray("pending")
            val pending = (0 until (p?.length() ?: 0)).map { p!!.optString(it) }
            return WidgetView(
                streak = s.optInt("streak"),
                done = s.optInt("done"),
                total = s.optInt("total", 1),
                pending = pending,
                mood = s.optString("mood", "happy"),
                msg = s.optString("msg", "¡Vamos!"),
                water = s.optInt("water"),
                waterGoal = s.optInt("waterGoal", 3000),
                level = s.optInt("level", 1),
            )
        }
        // Día nuevo y aún no hay datos de hoy
        val hour = LocalTime.now().hour
        return WidgetView(
            streak = s.optInt("nextStreak"),
            done = 0,
            total = s.optInt("nextTotal", s.optInt("total", 1)),
            pending = emptyList(),
            mood = if (hour < 5) "sleep" else if (hour < 12) "happy" else "worried",
            msg = if (hour < 12) "¡Nuevo día! Empieza con un vaso de agua" else "Aún no arrancas hoy. ¡Vamos!",
            water = 0,
            waterGoal = s.optInt("waterGoal", 3000),
            level = s.optInt("level", 1),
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
