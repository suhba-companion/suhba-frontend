#!/usr/bin/env bash
# Pull new flyer photos out of the Telegram bot chat into ./flyers.
#
# There is no server in this setup: the bot is just an inbox. Anyone in the community can
# send a poster to @SuhbaEventsBot, and this script collects whatever has arrived so
# Claude Code can read it here and write the seed migration. Nothing is ever published
# without a human reading the flyer first.
#
# Every sender is accepted, so every image also gets a sidecar <stamp>.von.txt naming who
# sent it. Spammers go into flyers/.blocked (one chat id per line); their messages are
# dropped on arrival but still advance the offset.
#
# Telegram hands each update over once and then forgets it, so the offset is stored in
# flyers/.offset. Run it as often as you like; it only ever downloads what is new.
set -euo pipefail

cd "$(dirname "$0")/.."
set -a; . ./.env; set +a

: "${TG_TOKEN:?TG_TOKEN missing from .env}"

API="https://api.telegram.org/bot$TG_TOKEN"
OUT="flyers"
OFFSET_FILE="$OUT/.offset"
BLOCKED_FILE="$OUT/.blocked"
# Strangers get a receipt so a poster sent into the void does not look broken. The owner
# does not, and nobody gets more than one per run no matter how many photos they sent.
OWN_CHAT="${TG_CHAT_ID:-}"
mkdir -p "$OUT"
touch "$BLOCKED_FILE"

offset=$(cat "$OFFSET_FILE" 2>/dev/null || echo 0)
updates=$(curl -fsS "$API/getUpdates?offset=$offset&timeout=0")

if [ "$(printf '%s' "$updates" | python3 -c 'import sys,json; print(len(json.load(sys.stdin)["result"]))')" = "0" ]; then
    echo "Keine neuen Nachrichten."
    exit 0
fi

# One line per item: <kind> <file_id> <date> <chat_id> <sender> <caption>, where kind is
# photo, text, or cmd (/start and friends: no file, just a sender to greet). Blocked
# senders and non-image attachments are skipped, but still advance the offset so they are
# not re-fetched.
printf '%s' "$updates" | BLOCKED_FILE="$BLOCKED_FILE" python3 -I -c '
import json, os, sys

data = json.load(sys.stdin)
with open(os.environ["BLOCKED_FILE"]) as handle:
    blocked = {line.strip() for line in handle if line.strip() and not line.startswith("#")}

def clean(value):
    return " ".join((value or "").split())

last = 0
for update in data["result"]:
    last = max(last, update["update_id"])
    message = update.get("message") or update.get("channel_post") or {}
    chat = message.get("chat") or {}
    chat_id = str(chat.get("id", ""))
    if not chat_id or chat_id in blocked:
        continue

    sender = message.get("from") or {}
    name = clean(" ".join(filter(None, [sender.get("first_name"), sender.get("last_name")])))
    handle = sender.get("username")
    label = " ".join(filter(None, [name or clean(chat.get("title")) or "Unbekannt",
                                   f"(@{handle})" if handle else ""]))
    caption = clean(message.get("caption") or message.get("text"))
    row = [str(message.get("date", 0)), chat_id, label, caption]

    if message.get("photo"):
        print("\t".join(["photo", message["photo"][-1]["file_id"], *row]))
    elif (message.get("document") or {}).get("mime_type", "").startswith("image/"):
        print("\t".join(["photo", message["document"]["file_id"], *row]))
    elif caption.startswith("/"):
        print("\t".join(["cmd", "-", *row]))
    elif caption:
        print("\t".join(["text", "-", *row]))
print("OFFSET", last + 1, file=sys.stderr)
' 2>"$OUT/.last-offset" > "$OUT/.incoming"

awk '/^OFFSET/ {print $2}' "$OUT/.last-offset" > "$OFFSET_FILE"

# A poster sent as an album arrives as several messages in the same second, so the
# timestamp alone is not a unique name.
unique_path() {
    local base="$1" ext="$2" candidate="$1.$2" index=2
    while [ -e "$candidate" ]; do
        candidate="${base}_${index}.${ext}"
        index=$((index + 1))
    done
    printf '%s' "$candidate"
}

remember() {
    case " $2 " in
        *" $1 "*) printf '%s' "$2" ;;
        *) printf '%s %s' "$2" "$1" ;;
    esac
}

count=0
senders=""
greeters=""
while IFS=$'\t' read -r kind file_id date chat_id sender caption; do
    [ -z "${kind:-}" ] && continue
    stamp=$(date -r "$date" +%Y-%m-%d_%H%M%S 2>/dev/null || echo "$date")

    if [ "$kind" = "cmd" ]; then
        greeters=$(remember "$chat_id" "$greeters")
        continue
    fi
    senders=$(remember "$chat_id" "$senders")

    if [ "$kind" = "text" ]; then
        target=$(unique_path "$OUT/$stamp" "txt")
        printf '%s\n' "$caption" > "$target"
        printf '%s\n' "$sender" > "${target%.txt}.von.txt"
        echo "📝 $target  $sender: $caption"
        continue
    fi

    path=$(curl -fsS --get --data-urlencode "file_id=$file_id" "$API/getFile" \
        | python3 -I -c 'import sys,json; print(json.load(sys.stdin)["result"]["file_path"])')
    ext="${path##*.}"
    target=$(unique_path "$OUT/$stamp" "$ext")
    curl -fsS -o "$target" "https://api.telegram.org/file/bot$TG_TOKEN/$path"

    printf '%s\n' "$sender" > "${target%.*}.von.txt"
    [ -n "$caption" ] && printf '%s\n' "$caption" > "${target%.*}.caption.txt"
    echo "🖼  $target  von $sender${caption:+  ($caption)}"
    count=$((count + 1))
done < "$OUT/.incoming"

reply() {
    curl -fsS -o /dev/null -X POST "$API/sendMessage" \
        --form-string "chat_id=$1" --form-string "text=$2" || true
}

for chat_id in $senders; do
    [ "$chat_id" = "$OWN_CHAT" ] && continue
    reply "$chat_id" "Jazak Allahu khayran! Dein Flyer ist angekommen und wird geprüft. Sobald die Veranstaltung eingetragen ist, findest du sie in Suhba."
done

for chat_id in $greeters; do
    [ "$chat_id" = "$OWN_CHAT" ] && continue
    case " $senders " in *" $chat_id "*) continue ;; esac
    reply "$chat_id" "Salam! Schick mir einfach ein Foto vom Plakat. Datum, Uhrzeit und Ort als Bildunterschrift helfen, wenn sie auf dem Plakat schwer zu lesen sind. Die Veranstaltung wird geprüft und erscheint dann in Suhba."
done

rm -f "$OUT/.incoming" "$OUT/.last-offset"
echo "$count neue(s) Plakat(e) in $OUT/"
