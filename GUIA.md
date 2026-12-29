# Indomable · Guía para ponerla en tu celular

Todo es **gratis** y **no necesitas dejar nada encendido**:

| Pieza | Dónde vive | Para qué |
|---|---|---|
| La app | GitHub Pages: **https://nicoelmaster.github.io/indomable/** | La abres e instalas desde Chrome |
| Tus datos y el login | Supabase (plan Free) | Se guarda todo en la nube, por usuario y con contraseña |
| Los recordatorios | Supabase (función + reloj cada hora) | Te avisa lo que te falta aunque la app esté cerrada |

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

## Cómo funciona el reto

- **Racha indomable 🔥**: días seguidos con el 100 % cumplido (agua, estudio IA e inglés, entreno del día, hábitos, check-in NoFap y check-in de redes).
- **Rachas por área**: NoFap, agua, estudio, entreno y redes llevan su propia racha. Los domingos de descanso no rompen la de entreno.
- **Cinturones**: 10 XP por tarea cumplida y +50 XP por día perfecto. Blanco → Amarillo → Verde → Azul → Rojo → Negro (Dan).
- **Antes del 1 de enero** puedes probar todo. Desde el día 1 solo cuenta el reto.
- **Recordatorios** (por defecto de 7 a. m. a 10 p. m. cada 2 h, se cambia en Ajustes):
  - el primero trae tu entreno del día y una frase (los lunes, recordatorio de pesarte);
  - los del medio te dicen lo que te falta y cuánta agua llevas;
  - el de la noche te pide los check-ins de NoFap y redes;
  - si ya cumpliste todo, no te molesta.
- **SOS** en la tarjeta NoFap: respiración guiada, tu racha, tu porqué y acciones rápidas.
- **Plan de entreno**: pestaña *Entreno*, del 1 al 11 de enero, con protocolo para el tendón rotuliano. Desde el 12 registra taekwondo mañana y tarde.

## Si algo falla

- **"Error al sincronizar"** en Ajustes: tócalo para reintentar. Los datos nunca se pierden: se guardan primero en el celular y se suben cuando hay internet.
- **No llegan las notificaciones**: revisa el paso C5 y que el reloj del paso A8 esté creado (SQL Editor: `select * from cron.job;`).
- **Ver qué envió el servidor**: Supabase → Edge Functions → `send-reminders` → Logs.
