package app.indomable.widget

import android.app.Activity
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import android.widget.ImageView
import android.widget.TextView
import android.widget.Toast

/** Pantalla para conectar el widget con tu cuenta de Indomable. */
class MainActivity : Activity() {
    private lateinit var status: TextView
    private lateinit var preview: TextView
    private lateinit var tiger: ImageView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)
        status = findViewById(R.id.status)
        preview = findViewById(R.id.preview)
        tiger = findViewById(R.id.tiger)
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
        findViewById<Button>(R.id.pin).setOnClickListener { pinWidget() }

        WidgetData.schedule(this)
        handle(intent)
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
        preview.text = if (v == null) "Abre Indomable → Perfil → Widget de Android → Conectar."
        else "🔥 Racha ${v.streak}  ·  ${v.done}/${v.total} hoy\n${v.msg}"
    }

    private fun pinWidget() {
        val mgr = getSystemService(AppWidgetManager::class.java)
        if (mgr != null && mgr.isRequestPinAppWidgetSupported) {
            mgr.requestPinAppWidget(ComponentName(this, DayWidget::class.java), null, null)
        } else {
            toast("Mantén presionada la pantalla de inicio → Widgets → Indomable")
        }
    }

    private fun toast(msg: String) = Toast.makeText(this, msg, Toast.LENGTH_LONG).show()
}
