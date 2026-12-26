#!/usr/bin/env bash
# دارالحفاظ تفهیم القرآن — daily backup. NEVER includes secrets:
# no env vars, no DB connection strings, no password hashes, no sessions.
# Code+lessons+assets are already in GitHub (soawarden-droid/Tafhimul-Quran);
# this makes a dated, checksummed snapshot + git bundle on this machine.
# Optional chat-DB export: only if TAFHIM_DB_URL and BACKUP_PASSPHRASE are
# both set in the environment — exported JSON (public user fields only,
# no pass/salt/email) is encrypted with openssl before it touches disk.
set -euo pipefail
cd "$(dirname "$0")"
DEST="${TAFHIM_BACKUP_DIR:-$HOME/workspace/tafhimul-quran-backups}"
mkdir -p "$DEST"
STAMP="$(date +%Y-%m-%d-%H%M)"
STAGE="$(mktemp -d)"; trap 'rm -rf "$STAGE"' EXIT
mkdir -p "$STAGE/tafhimul-quran"
cp index.html sw.js manifest.webmanifest README.md BACKUP.md ROADMAP.md \
   publish.sh backup.sh restore-check.sh rotate.py "$STAGE/tafhimul-quran/" 2>/dev/null || true
cp -r data assets api js "$STAGE/tafhimul-quran/"
# git bundle = full history in one file (clone from it if GitHub is lost)
if [ -d repo/.git ]; then
  (cd repo && git bundle create "$STAGE/tafhimul-quran/repo.bundle" --all >/dev/null 2>&1) || true
fi
# optional encrypted chat export (no secrets, no password hashes, no emails)
if [ -n "${TAFHIM_DB_URL:-}" ] && [ -n "${BACKUP_PASSPHRASE:-}" ]; then
  TAFHIM_DB_URL="$TAFHIM_DB_URL" node -e '
const u=new URL(process.env.TAFHIM_DB_URL);const host=u.hostname.replace("-pooler","");
async function sql(q){const r=await fetch("https://"+host+"/sql",{method:"POST",
 headers:{"Neon-Connection-String":u.toString(),"Content-Type":"application/json"},
 body:JSON.stringify({query:q,params:[]})});const j=await r.json();return j.rows||[];}
(async()=>{const out={exported_at:new Date().toISOString()};
 out.users=await sql("SELECT id,name,username,bio,created_at FROM tq_users");
 for(const t of ["tq_groups","tq_members","tq_messages","tq_dm_threads","tq_dm_messages","tq_p2p_threads","tq_p2p_messages","tq_settings"])
   {try{out[t]=await sql("SELECT * FROM "+t);}catch(e){out[t]=[];}}
 process.stdout.write(JSON.stringify(out));})();' \
  | openssl enc -aes-256-cbc -pbkdf2 -salt -pass env:BACKUP_PASSPHRASE \
      -out "$STAGE/tafhimul-quran/chat-export.json.enc"
  echo "chat export: encrypted, included"
else
  echo "chat export: skipped (set TAFHIM_DB_URL + BACKUP_PASSPHRASE to enable; lessons/code still backed up)"
fi
(cd "$STAGE/tafhimul-quran" && find . -type f ! -name MANIFEST.sha256 | sort | xargs sha256sum > MANIFEST.sha256)
tar -czf "$DEST/tafhimul-quran-$STAMP.tar.gz" -C "$STAGE" tafhimul-quran
sha256sum "$DEST/tafhimul-quran-$STAMP.tar.gz" > "$DEST/tafhimul-quran-$STAMP.tar.gz.sha256"
# keep newest 30 snapshots
ls -1t "$DEST"/tafhimul-quran-*.tar.gz 2>/dev/null | tail -n +31 | while read -r f; do rm -f "$f" "$f.sha256"; done
echo "BACKUP_OK $DEST/tafhimul-quran-$STAMP.tar.gz $(du -h "$DEST/tafhimul-quran-$STAMP.tar.gz" | cut -f1)"
