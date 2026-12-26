# Backup & Restore — دارالحفاظ تفهیم القرآن

Goal: **never lose everything.** Three independent copies of code + lessons:

1. **GitHub** — `soawarden-droid/Tafhimul-Quran` (every publish pushes here;
   Vercel deploys from it). Full history, every version.
2. **Daily snapshot** — `backup.sh` writes a dated, checksummed
   `tafhimul-quran-YYYY-MM-DD-HHMM.tar.gz` (+ `.sha256`) to
   `~/workspace/tafhimul-quran-backups/`, newest 30 kept. Each snapshot
   contains code, all lesson data (`data/`), assets, docs, and a
   `repo.bundle` (complete git history in one file).
3. **This workspace** — `~/workspace/tafhimul-quran/` working copy.

## What is NOT in backups (on purpose)
No secrets ever: no database connection strings, no env vars, no password
hashes/salts, no session tokens, no emails. The owner claim code is not
stored anywhere — only its SHA-256 hash lives in `api/group.js`.

## Chat database
Lessons/code are fully covered above. Chat accounts/messages live in the
Neon Postgres DB (Vercel project `tafhimul-quran`, env `DATABASE_URL`).
`backup.sh` can add an **encrypted** chat export (public user fields +
messages, no password hashes/emails) when both env vars are set:
`TAFHIM_DB_URL=... BACKUP_PASSPHRASE=... ./backup.sh`
Without them it skips the export and says so — never silently.

## Daily schedule
Cron `tafhimul-quran-backup-daily` runs `backup.sh` + `restore-check.sh`
every day and reports only on failure or weekly health.

## Restore (if everything crashes)
1. Pick newest snapshot, verify: `./restore-check.sh` → must print `RESTORE_OK`.
2. Unpack: `tar -xzf tafhimul-quran-<date>.tar.gz` → folder `tafhimul-quran/`.
3. Code history: `git clone tafhimul-quran/repo.bundle restored-repo`
   (or just clone GitHub if it still exists).
4. Deploy: push to GitHub repo connected to Vercel project
   `tafhimul-quran`, or drag the folder into Vercel Drop on that project.
5. Database: create Neon Postgres, set `DATABASE_URL` env in Vercel
   (Production), redeploy — tables auto-create on first chat request.
   Decrypt chat export if present:
   `openssl enc -d -aes-256-cbc -pbkdf2 -in chat-export.json.enc -pass env:BACKUP_PASSPHRASE`
6. Owner inbox: if owner was claimed, `tq_settings.owner_user_id` restores
   from export; otherwise brother re-claims with the one-time code
   (Chat → profile → small **Owner** link at the bottom).
7. Verify live: title دارالحفاظ تفهیم القرآن, today's 7 lessons,
   chat ping `{"ok":1,"db":true}`, نسخه badge current.

## Health check (any time)
`./backup.sh && ./restore-check.sh` — both must end `BACKUP_OK` / `RESTORE_OK`.

## Owner code — change & recovery (never lose the inbox)
Private messages belong to the **owner account** (`tq_settings.owner_user_id`),
never to the code. Changing/resetting the code cannot delete messages.
- **Activation:** first code (given by Zain) claims the inbox once.
- **Brother changes it himself:** Chat → profile 👤 → small **Owner** link
  at the bottom → *Change owner code* (account password + new code).
  Only the SHA-256 hash is stored; plain code is known only to him;
  old/activation code dies instantly. Same place: *Change password*
  (other phones sign out) and *Transfer inbox* (needs password or code).
- **Forgot the changed code months later?** Two roads, messages safe:
  1. If he can still sign in (@tafhimulquran + password): Owner link →
     Change owner code with password only — old code not needed.
  2. If locked out completely: Zain asks in main chat → Muse sets
     `TAFHIM_OWNER_RESET_TOKEN` (random secret) in Vercel env, calls
     `owner_code_reset` once, receives a new one-time code, gives it to
     the brother privately, then **removes the env token**. Without that
     env token the reset action does not exist (404). Claim lockouts clear.
- Wrong claim tries: 5 fails lock claiming for 1 hour (persistent).
