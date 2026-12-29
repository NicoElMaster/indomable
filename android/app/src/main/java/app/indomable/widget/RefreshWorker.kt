package app.indomable.widget

import android.content.Context
import androidx.work.Worker
import androidx.work.WorkerParameters

/** Descarga el resumen del día y redibuja los widgets. */
class RefreshWorker(ctx: Context, params: WorkerParameters) : Worker(ctx, params) {
    override fun doWork(): Result {
        runCatching { WidgetData.fetch(applicationContext) }
        WidgetData.updateAll(applicationContext)
        return Result.success()
    }
}
