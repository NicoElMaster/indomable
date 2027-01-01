# Indomable · Guía para ponerla en tu celular

Todo es **gratis** y **no necesitas dejar nada encendido**:

| Pieza | Dónde vive | Para qué |
|---|---|---|
| La app | GitHub Pages: **https://nicoelmaster.github.io/indomable/** | La abres e instalas desde Chrome |
| Tus datos y el login | Supabase (plan Free) | Se guarda todo en la nube, por usuario y con contraseña |
| Los recordatorios | Supabase (función + reloj cada hora) | Te avisa lo que te falta aunque la app esté cerrada |
| El widget | App mini de Android (Releases de GitHub) | Kihap y tu racha en la pantalla de inicio |
| Las fotos | Supabase Storage (privado) | Tu físico mes a mes, solo tú las ves |
| La IA | Supabase Edge Function + tu llave de Anthropic | Chat, foto del plato, inglés y coach semanal |

> Lo único a tener en cuenta: si pasas **más de 7 días sin abrir la app**, Supabase pausa el proyecto gratis.
> No se borra nada; entras a supabase.com y lo reactivas con un clic.

---

## Parte A · Supabase (unos 10 minutos)

1. Entra a **supabase.com** → *Start your project* → crea tu cuenta.
2. **New project**: nombre `indomable`, inventa una contraseña de base de datos (guárdala) y en región elige **South America (São Paulo)**. Plan **Free**.
3. Cuando termine de crearse: menú izquierdo **SQL Editor** → *New query* → pega todo el archivo [`supabase/setup.sql`](supabase/setup.sql) → **Run**.
4. **Authentication → Users → Add user → Create new user**: tu correo y la contraseña con la que vas a entrar a la app. Marca **Auto Confirm User**.
5. **Authentication → Sign In / Providers**: desactiva **Allow new users to sign up**, para que nadie más pueda crear cuenta.
6. **Project Settings → API Keys**: copia la **clave publishable** (empieza por `sb_publishable_`) o la **anon key**. El **Project ref** es el código de 20 letras que aparece en la URL del proyecto (`supabase.com/dashboard/project/ESTE_CODIGO`).
7. En la terminal, dentro de la carpeta del proyecto:

   ```bash
   npx supabase login
   ```

   ```bash
   ./scripts/deploy-cloud.sh TU_PROJECT_REF TU_CLAVE_PUBLICA
   ```

   El script guarda las llaves secretas en Supabase, publica la función de recordatorios, configura la app y genera `supabase/cron.sql`.
8. Programa el aviso cada hora: `npx supabase db query --remote=TU_PROJECT_REF --file supabase/cron.sql --yes` (o pega `supabase/cron.sql` en el SQL Editor).

> ✅ Todo esto ya quedó hecho para tu proyecto `indomable` el 29 de diciembre. Solo repítelo si algún día creas otro proyecto.

## Parte B · Publicar la app

La app está en el repositorio **github.com/NicoElMaster/indomable**. Cada `git push` a `main` la vuelve a publicar sola en GitHub Pages (pestaña *Actions* del repositorio para ver el progreso). No hay nada que arrastrar.

## Parte C · Instalarla en tu Android

1. Abre el link en **Chrome** e inicia sesión con el correo y la contraseña del paso A4.
2. Menú **⋮ → Instalar app** (o *Agregar a pantalla principal*).
3. Abre Indomable desde el ícono → **Ajustes → Activar notificaciones → Permitir**.
4. Toca **Probar notificación**: deben llegarte dos (una local y otra desde la nube).
5. Para que los avisos lleguen a tiempo: **Ajustes de Android → Apps → Chrome → Batería → Sin restricciones**.
6. Para el límite real de redes: **Ajustes → Bienestar digital → Temporizadores de apps** → 1 h para Instagram, TikTok, etc.

---

## Parte D · Widget de Android (Kihap en tu pantalla de inicio)

1. En Indomable: **Perfil → Widget de Android → Descargar la app del widget** (o abre `github.com/NicoElMaster/indomable/releases/latest` en el celular y descarga `indomable-widget.apk`).
2. Ábrelo e instálalo. Android te pedirá permitir instalar desde Chrome: es tu propia app, compilada desde tu repositorio.
3. Vuelve a Indomable → **Perfil → Widget de Android → Conectar el widget**. Se abre la app del widget y queda conectada. Si no se abre sola, copia el código que aparece y pégalo en la app del widget.
4. Mantén presionada la pantalla de inicio → **Widgets → Indomable** y elige *Mi día* (4×2) o *Racha* (2×2).

El widget se actualiza cada 30 minutos (el mínimo que permite Android) y con el botón ⟳. El color cambia según cómo vas: azul (vas bien), verde (hoy toca entreno), rojo fuego (60 % o más), morado (se acaba el día y falta algo), dorado (día perfecto, con una frase) y noche (a descansar). Muestra tu saludo, la racha en grande, tu nivel, tus protectores, una barra con un punto por cada meta y lo que te falta. El grande se puede achicar hasta 4×1.

**Actualizar el widget:** descarga la versión nueva desde `github.com/NicoElMaster/indomable/releases/latest` y ábrela: se instala encima de la anterior y no pierdes la conexión. Desde la versión 2, la app del widget muestra un botón naranja **Actualizar el widget** cuando hay una nueva.

## Parte E · Conectar la IA (Claude)

La IA corre en tu Supabase con **tu** llave de Anthropic: nunca se guarda en la app ni en GitHub.

1. Entra a **supabase.com** → proyecto `indomable` → **Edge Functions → Secrets**.
2. **Add new secret**: nombre `ANTHROPIC_API_KEY`, valor tu llave de Anthropic (empieza por `sk-ant-`). Guarda.
3. En la app: **Perfil → IA de Kihap** debe decir “✓ IA conectada”.

Qué hace la IA:

- **💬 Chat con Kihap** (botón en Hoy): conoce tu día, rachas, peso, rodilla, plan y torneos.
- **🍽️ Lo que comí** (ficha Comida): con una **foto** o **escribiendo** lo que comiste, Kihap calcula las calorías, la proteína, los carbohidratos y la grasa de cada alimento. Eliges qué sumar, la porción (½, ×1, ×1½, ×2) y la comida del día.
- **✍️ Práctica de inglés** (Tarjeta del día): corrige tu frase con la palabra del día. +10 XP (hasta 3 al día).
- **🧠 Coach semanal** (Progreso): 3 ajustes concretos con tus números. Se genera solo el domingo en la noche y llega en la notificación del resumen.

Modelos y costo (medido el 29 de diciembre con llamadas reales):

| Función | Modelo | Costo por uso |
|---|---|---|
| 💬 Chat | Claude Haiku 5.5 | ~US$0,0003 |
| 🍽️ Comida (foto o texto) | Claude Haiku 5.5 | ~US$0,0008 |
| ✍️ Inglés | Claude Haiku 5.5 | ~US$0,0002 |
| 🧠 Coach semanal | Claude Opus 5.5 | ~US$0,035 |

Con uso diario (10 chats y 2 fotos al día, inglés diario y coach semanal) son **unos US$0,35 al mes**. Con todo en Opus serían unos US$6,30. Los límites diarios (40 chats, 25 análisis de comida, 10 inglés, 3 coach) evitan sorpresas.

Los modelos se cambian con secretos en Supabase, sin tocar la app: `AI_MODEL` (por defecto para todo, hoy `claude-haiku-5-5`) y `AI_MODEL_COACH` (hoy `claude-opus-5-5`). Para dejar todo en Haiku y bajar a unos US$0,16 al mes, cambia `AI_MODEL_COACH` a `claude-haiku-5-5`.

---

## Cómo funciona el reto

- **Racha indomable 🔥**: días seguidos con el 100 % cumplido: agua, proteína, 1 hora de IA, 1 hora de inglés, entreno del día, hábitos y los check-ins de NoFap, redes y videojuegos.
- **🍽️ Comida y calorías**: registra todo lo que comes (con IA, con los alimentos rápidos, con “lo de siempre” o a mano). Tu máximo del día está en Perfil → Metas diarias, que tiene una **calculadora** (estatura, edad y entreno) para bajar ~0,5 kg por semana. Para la racha: toca **“Registré todo lo que comí”** y no te pases del máximo. La proteína se suma sola desde lo que registras.
- **💸 Gastos del mes**: anota cada gasto con su categoría. Enero arranca con un presupuesto de $1.000.000; **cada mes defines el nuevo** (la app te lo pide el día 1). Ves cuánto te queda, cuánto puedes gastar por día y en qué se va la plata.
- **🔤 Sopa de letras**: un hábito nuevo con una sopa distinta cada día (taekwondo, inglés, Biblia, IA, virtudes o comida sana). Desliza sobre la palabra o toca la primera y la última letra. Si la haces en papel, márcala igual.
- **Calorías y sopa de letras cuentan para la racha desde el 2 de enero**, para no cambiar tu día 1.
- **Tus días guardan sus metas**: si cambias una meta o agregas un hábito, cuenta desde ese día; los días que ya pasaron no cambian y la racha no se rompe sola.
- **Domingos ⛪**: ir a la iglesia es obligatorio para que el domingo cuente, y es **domingo digital**: la meta de redes y videojuegos es 0 minutos (se puede apagar en Perfil → Crecimiento).
- **Protector 🧊**: cada 7 días perfectos seguidos ganas uno (máximo 2). Si fallas un día, se gasta solo y tu racha sigue. No aplica a NoFap.
- **Niveles ⭐ y monedas 🪙**: 10 XP y 1 moneda por tarea; +50 XP y +10 monedas por día perfecto; bonus por la tarjeta del día, lecciones de coreano y diario de clase. Las monedas compran accesorios para Kihap en Perfil.
- **Cinturón**: el tuyo real (rojo franja negra) con cuenta regresiva al examen. Cambia la fecha en Perfil → Cinturón y examen, y cuando asciendas toca **¡Ascendí!**.
- **Entreno**: cada ejercicio con imagen animada, series × repeticiones, descanso y peso. El botón **Empezar guiado** te lleva paso a paso con temporizador de descanso.
- **Dojang**: poomsae Taegeuk 1–8 y Koryo con los videos oficiales del Kukkiwon, técnica, teoría en coreano (lecciones tipo Duolingo), torneos con proyección de peso y diario de clase.
- **🌱 Crecer como persona** (en Hoy): la **virtud de la semana** (las 5 del taekwondo, con un reto distinto cada día), el **devocional del día** (Reina-Valera 1960), la **Biblia** desde Génesis 1 (3 capítulos al día: se marca sola al llegar a la meta; cambia la meta o el punto de partida en Perfil → Crecimiento), la **buena acción del día** con ideas, y el **cierre del día** (ánimo, 3 gracias y qué hice bien, qué mejoro y a quién ayudé).
- **Hábitos nuevos**: primera hora sin celular, madrugar (se marca solo con la hora de levantarte del registro de sueño; la hora límite está en Perfil → Crecimiento), buena acción e iglesia los domingos. Puedes apagar cualquiera en Perfil → Hábitos.
- **🐷 Ahorro** (en Progreso): registra lo que ahorras y los gastos que evitas, con tu meta en pesos.
- **Progreso**: gráfica semanal, calendario, peso con fecha estimada para llegar a −63 kg, fotos mensuales privadas con comparador antes/después, sueño y logros.
- **Recordatorios**: el primero del día trae tu entreno (lunes: pesarte; día 1 del mes: foto). Los del medio, lo que te falta. El de la noche, los check-ins. El domingo en la noche, tu resumen semanal.
- **Antes del 1 de enero** puedes probar todo: desde el día 1 solo cuenta el reto.

## Si algo falla

- **"Error al sincronizar"** en Ajustes: tócalo para reintentar. Los datos nunca se pierden: se guardan primero en el celular y se suben cuando hay internet.
- **No llegan las notificaciones**: revisa el paso C5 y que el reloj del paso A8 esté creado (SQL Editor: `select * from cron.job;`).
- **Ver qué envió el servidor**: Supabase → Edge Functions → `send-reminders` → Logs.
