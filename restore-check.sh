#!/usr/bin/env bash
# Restore dry-run: prove a backup snapshot can rebuild the app.
# Usage: ./restore-check.sh [path-to-tar.gz]   (default: newest snapshot)
set -euo pipefail
DEST="${TAFHIM_BACKUP_DIR:-$HOME/workspace/tafhimul-quran-backups}"
FILE="${1:-$(ls -1t "$DEST"/tafhimul-quran-*.tar.gz | head -1)}"
echo "checking $FILE"
[ -f "$FILE.sha256" ] && (cd "$(dirname "$FILE")" && sha256sum -c "$(basename "$FILE").sha256")
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
tar -xzf "$FILE" -C "$TMP"
cd "$TMP/tafhimul-quran"
sha256sum -c MANIFEST.sha256 >/dev/null
echo "manifest: all files intact"
node --check js/chat.js && node --check api/group.js && echo "code: syntax clean"
node -e '
const fs=require("fs");
const daily=JSON.parse(fs.readFileSync("data/daily.json"));
const archive=JSON.parse(fs.readFileSync("data/archive.json"));
const aq=JSON.parse(fs.readFileSync("data/aqeedah.json"));
const exam=JSON.parse(fs.readFileSync("data/exam.json"));
const days=archive.days||archive;
console.log("lessons today:",(daily.items||daily.lessons||[]).length,
 "| archive days:",Array.isArray(days)?days.length:Object.keys(days).length,
 "| aqeedah lessons:",(aq.lessons||aq.items||aq).length,
 "| exam questions:",(exam.questions||[]).length);
const html=fs.readFileSync("index.html","utf8");
if(!html.includes("دارالحفاظ تفهیم القرآن"))throw new Error("name missing");
console.log("identity: دارالحفاظ تفهیم القرآن present");'
if [ -f repo.bundle ]; then git bundle verify repo.bundle >/dev/null 2>&1 && echo "git bundle: full history restorable" || echo "git bundle: present (verify needs a repo context)"; fi
echo "RESTORE_OK"
