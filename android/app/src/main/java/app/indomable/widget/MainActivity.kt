package app.indomable.widget

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.TextView
import android.widget.Toast

/** Pantalla para conectar el widget con tu cuenta de Indomable. */
class MainActivity : Activity() {
    private lateinit var status: TextView
    private lateinit var previewHost: FrameLayout
    private lateinit var previewSmall: FrameLayout
    private lateinit var tiger: ImageView
    private lateinit var update: Button

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)
        status = findViewById(R.id.status)
        previewHost = findViewById(R.id.previewHost)
        previewSmall = findViewById(R.id.previewSmall)
        tiger = findViewById(R.id.tiger)
        update = findViewById(R.id.update)
        val code = findViewById<EditText>(R.id.code)

        findViewById<Button>(R.id.connect).setOnClickListener {
            val t = code.text.toString().trim()
            if (t.length < 20) toast("Pega el código que aparece en Indomable → Perfil → Widget")
            else connect(t)
        }
        findViewById<Button>(R.id.refresh).setOnClickListener { refresh() }
        findViewById<Button>(R.id.open).setOnClickListener {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(BuildConfig.APP_URL)))
        }
        findViewById<Button>(R.id.pin).setOnClickListener { pinWidget(DayWidget::class.java) }
        findViewById<Button>(R.id.pinSmall).setOnClickListener { pinWidget(SmallWidget::class.java) }
        findViewById<TextView>(R.id.version).text = "Versión ${BuildConfig.VERSION_NAME}"

        WidgetData.schedule(this)
        handle(intent)
        render()
        checkUpdate()
    }

    override fun onResume() {
        super.onResume()
        WidgetData.updateAll(this)
        render()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handle(intent)
    }

    private fun handle(intent: Intent?) {
        val data = intent?.data ?: return
        if (data.scheme == "indomable" && data.host == "connect") {
            data.getQueryParameter("t")?.let { connect(it) }
        }
    }

    private fun connect(token: String) {
        WidgetData.saveToken(this, token)
        status.text = "Conectando…"
        refresh()
    }

    private fun refresh() {
        if (WidgetData.token(this) == null) return render()
        Thread {
            val ok = WidgetData.fetch(this)
            runOnUiThread {
                WidgetData.updateAll(this)
                render()
                toast(if (ok) "¡Listo! Widget actualizado" else "No se pudo leer tu día. Revisa el código o tu internet")
            }
        }.start()
    }

    private fun render() {
        val v = WidgetData.view(this)
        val connected = WidgetData.token(this) != null
        status.text = when {
            !connected -> "Sin conectar"
            v == null -> "Conectado · esperando datos"
            else -> "✓ Conectado"
        }
        tiger.setImageResource(WidgetData.moodImage(v?.mood ?: "happy"))
        // Muestra el widget tal cual se verá en tu pantalla
        runCatching {
            val big = DayWidget.build(this, v, DayWidget.TALL).apply(this, previewHost)
            previewHost.removeAllViews()
            previewHost.addView(big)
            val small = SmallWidget.build(this, v).apply(this, previewSmall)
            previewSmall.removeAllViews()
            previewSmall.addView(small)
        }
    }

    /** Si hay una versión nueva del widget en GitHub, muestra el botón para bajarla. */
    private fun checkUpdate() {
        Thread {
            val latest = WidgetData.latestRelease()
            runOnUiThread {
                if (latest != null && latest.first > BuildConfig.VERSION_CODE) {
                    update.text = "⬆️ Actualizar el widget (v${latest.first})"
                    update.visibility = View.VISIBLE
                    update.setOnClickListener { startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(latest.second))) }
                } else {
                    update.visibility = View.GONE
                }
            }
        }.start()
    }

    private fun pinWidget(cls: Class<*>) {
        val mgr = getSystemService(AppWidgetManager::class.java)
        if (mgr != null && mgr.isRequestPinAppWidgetSupported) {
            mgr.requestPinAppWidget(ComponentName(this, cls), null, null)
        } else {
            toast("Mantén presionada la pantalla de inicio → Widgets → Indomable")
        }
    }

    private fun toast(msg: String) = Toast.makeText(this, msg, Toast.LENGTH_LONG).show()
}
