#!/usr/bin/env bash
# Conecta Indomable con tu proyecto de Supabase y deja la app lista para publicar.
# Antes: npx supabase login
# Uso:   ./scripts/deploy-cloud.sh <PROJECT_REF> <CLAVE_PUBLICA> [correo-de-contacto]
set -euo pipefail
cd "$(dirname "$0")/.."
REF="${1:?Falta el Project ref (ej: abcdefghijklmnopqrst)}"
KEY="${2:?Falta la clave pública (sb_publishable_... o anon)}"
MAIL="${3:-indomable@example.com}" # contacto del estándar web push; Android no lo valida
set -a; . ./.secrets.local; set +a
SB="npx -y supabase@3.8.0"

echo "→ Guardando las llaves secretas en Supabase…"
umask 077
cat > supabase/functions/.env <<EOF
VAPID_PUBLIC_KEY=$VAPID_PUBLIC_KEY
VAPID_PRIVATE_KEY=$VAPID_PRIVATE_KEY
VAPID_SUBJECT=mailto:$MAIL
CRON_SECRET=$CRON_SECRET
EOF
$SB secrets set --remote="$REF" --env-file supabase/functions/.env --yes

echo "→ Desplegando la función de recordatorios…"
$SB functions deploy send-reminders --remote="$REF" --no-verify-jwt --use-api --yes

echo "→ Configurando la app…"
cat > .env.local <<EOF
VITE_SUPABASE_URL=https://$REF.supabase.co
VITE_SUPABASE_KEY=$KEY
VITE_VAPID_PUBLIC_KEY=$VAPID_PUBLIC_KEY
EOF
sed -e "s/__PROJECT_REF__/$REF/" -e "s/__CRON_SECRET__/$CRON_SECRET/" supabase/cron.template.sql > supabase/cron.sql
npm run build

echo
echo "✓ Listo."
echo "  1) Pega supabase/cron.sql en Supabase → SQL Editor → Run"
echo "  2) Publica la carpeta dist (ver GUIA.md)"
