#!/usr/bin/env bash
# Drain the flyers people uploaded in the app into ./flyers, next to the ones that came in
# through Telegram, and delete them on the server afterwards.
#
# The backend parks an uploaded poster in `flyer_submissions` and serves it to nobody: this
# script is the only reader. That keeps the queue short and means no image ever reaches the
# app before a human has read the flyer and written the seed migration.
#
# Needs in .env: API_BASE_URL (e.g. https://suhba-backend.onrender.com) plus
# FLYER_ADMIN_USERNAME / FLYER_ADMIN_PASSWORD, the admin login of *that* deployment. Those
# have their own names on purpose: ADMIN_USERNAME / ADMIN_PASSWORD belong to the local
# docker-compose database, and the two are not the same account.
#
# Missing any of the three and this does nothing at all, so a checkout that only uses the
# Telegram inbox keeps working and no password is ever sent to the wrong host.
set -euo pipefail

cd "$(dirname "$0")/.."
set -a; . ./.env; set +a

if [ -z "${API_BASE_URL:-}" ] || [ -z "${FLYER_ADMIN_USERNAME:-}" ] || [ -z "${FLYER_ADMIN_PASSWORD:-}" ]; then
    echo "API_BASE_URL / FLYER_ADMIN_USERNAME / FLYER_ADMIN_PASSWORD fehlen in .env — App-Uploads werden übersprungen."
    exit 0
fi

OUT="flyers"
mkdir -p "$OUT"
JAR=$(mktemp)
trap 'rm -f "$JAR"' EXIT

login=$(python3 -I -c '
import json, os, sys
json.dump({"username": os.environ["FLYER_ADMIN_USERNAME"], "password": os.environ["FLYER_ADMIN_PASSWORD"]}, sys.stdout)
')

if ! curl -fsS -o /dev/null -c "$JAR" -X POST "$API_BASE_URL/api/admin/login" \
        -H "Content-Type: application/json" --data-binary "$login"; then
    echo "Login am Backend fehlgeschlagen — App-Uploads bleiben liegen."
    exit 1
fi

# The admin API is session plus CSRF; the token rides in a cookie the login just set.
csrf=$(awk '$6 == "XSRF-TOKEN" {print $7}' "$JAR")

# -w writes the status after the body, so a deployment that predates the flyer route can
# be told apart from an empty queue instead of dying on a bare curl failure.
response=$(curl -sS -b "$JAR" -w '\n%{http_code}' "$API_BASE_URL/api/admin/flyers")
http_code=${response##*$'\n'}
flyers=${response%$'\n'*}

if [ "$http_code" = "404" ]; then
    echo "Das Backend kennt die Flyer-Route noch nicht — bitte das Backend-Repo deployen."
    exit 0
fi
if [ "$http_code" != "200" ]; then
    echo "Flyer-Liste konnte nicht geladen werden (HTTP $http_code)."
    exit 1
fi

# One line per parked flyer: <id> <extension> <stamp> <submitted_by> <caption>.
rows=$(printf '%s' "$flyers" | python3 -I -c '
import json, sys
from datetime import datetime

EXTENSIONS = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}

for flyer in json.load(sys.stdin):
    created = flyer.get("createdAt") or ""
    try:
        stamp = datetime.fromisoformat(created.replace("Z", "+00:00")).astimezone().strftime("%Y-%m-%d_%H%M%S")
    except ValueError:
        stamp = "unbekannt"
    caption = " ".join((flyer.get("caption") or "").split())
    print("\t".join([
        str(flyer["id"]),
        EXTENSIONS.get(flyer.get("contentType"), "bin"),
        stamp,
        flyer.get("submittedBy") or "anonymous",
        caption,
    ]))
')

if [ -z "$rows" ]; then
    echo "Keine neuen App-Uploads."
    exit 0
fi

unique_path() {
    local base="$1" ext="$2" candidate="$1.$2" index=2
    while [ -e "$candidate" ]; do
        candidate="${base}_${index}.${ext}"
        index=$((index + 1))
    done
    printf '%s' "$candidate"
}

count=0
while IFS=$'\t' read -r id ext stamp submitted_by caption; do
    [ -z "${id:-}" ] && continue
    target=$(unique_path "$OUT/$stamp" "$ext")

    if ! curl -fsS -b "$JAR" -o "$target" "$API_BASE_URL/api/admin/flyers/$id/image"; then
        echo "⚠️  Flyer $id konnte nicht geladen werden, bleibt auf dem Server."
        rm -f "$target"
        continue
    fi

    printf 'App-Einreichung (%s)\n' "$submitted_by" > "${target%.*}.von.txt"
    [ -n "$caption" ] && printf '%s\n' "$caption" > "${target%.*}.caption.txt"

    # Only delete once the bytes are safely on disk: a lost poster cannot be re-sent.
    if curl -fsS -o /dev/null -b "$JAR" -H "X-XSRF-TOKEN: $csrf" \
            -X DELETE "$API_BASE_URL/api/admin/flyers/$id"; then
        echo "📱 $target  aus der App ($submitted_by)${caption:+  ($caption)}"
    else
        echo "📱 $target  aus der App ($submitted_by) — Löschen am Server fehlgeschlagen, Flyer kommt beim nächsten Lauf erneut."
    fi
    count=$((count + 1))
done <<< "$rows"

curl -fsS -o /dev/null -b "$JAR" -H "X-XSRF-TOKEN: $csrf" -X POST "$API_BASE_URL/api/admin/logout" || true
echo "$count App-Upload(s) in $OUT/"
