# تفهیم القرآن
Premium Dari Islamic daily app: Qur'an, Hadith, Book of the Day, Science & Qur'an, Seerah, Dua. Dari only; Arabic only for original texts. Sources cited in every lesson; Qur'an Arabic verified via api.alquran.cloud; hadith cited with book/number/grade.

## بخش عقیده (2026-12-24)
- Nav section `aqeedah` (عقیده): permanent Q&A course in `data/aqeedah.json` — شرح عقیدهٔ الطحاوی (امام ابوجعفر طحاوی) + فقه اکبر (امام ابوحنیفه), simple Dari, own explanation, short Arabic matn quotes, source per lesson.
- Item schema adds optional `qa: [[question, answer], ...]` rendered as ❓ سؤال / ✅ جواب cards in reader.
- Daily rotation is now 7 lessons: quran, hadith, **aqeedah (سؤال و جواب روزانه, qa required)**, book, science, seerah, dua. `rotate.py` enforces 7 items + exactly 1 aqeedah + qa present. Daily aqeedah must not repeat previous topics; alternate Tahawiyyah / Fiqh Akbar.

## امتحان هفته + ترتیب کتاب‌ها (2026-12-24, owner order)
- Nav «📝 امتحان هفته»: real exam every **Thursday** (end of week in Afghanistan, day before Friday) from that week's lessons + Aqeedah. 20 MCQ, 20-min timer, progress, submit → score/100, pass 60, grade, correct answers + explanation review, retake, history in localStorage `tq-exam`. Data: `data/exam.json` (sample week 1 built 2026-12-24 from 23–24 Dec lessons + aqeedah course).
- Book sequence curriculum `data/curriculum.json`: book road = ONLY **Sharh al-Aqeedah al-Tahawiyyah** topics in matn order (38 topics, next index tracked). Riyad as-Salihin removed 2026-12-24 per owner correction — forget it for now. No repeats; advance `next` after each use.
- Daily cron must: follow curriculum order, advance next indexes, and on Thursday build that week's exam into data/exam.json before publish.

## آفلاین / Offline reading (2026-12-25, Zain order)
- Service worker `sw.js` **tq-v18**: cache-first app shell + all lesson data (`daily`, `archive` = previous days, `aqeedah`, `exam`, `curriculum`) + images. After one online open, today + past days + Aqeedah + exam read fully offline; Dari offline banner explains this in-app.
- Online: cached files revalidate in background; changed lesson data notifies the page (`tq-data-updated`) and it refreshes itself — new day appears without manual reload. Page also keeps a localStorage snapshot (`tq-offline-data-v1`) as second fallback if cache is evicted.
- Chat API + weather are network-only (honest). Opening chat offline shows a "No internet — lessons still work offline" screen and must NOT clear the saved login (only HTTP 401 does).
- Proof: `node test-offline.mjs` — SW simulation harness, 19 checks (install cache list, offline navigation/data with `?t=`, chat/weather passthrough, online update + notify). No headless Chrome in VM, so real-phone airplane-mode tap is the final verdict.

## کاپی/اشتراک درس + صندوق خصوصی مالک (2026-12-26, Zain order)
- Every lesson card + reader: 📋 کاپی درس (full formatted Dari text: title, Arabic, point, moral, body, Q&A, terms, source, link), 📤 اشتراک (Web Share sheet — WhatsApp/story/etc, clipboard fallback), reader also 💬 واتساپ direct. Exam result copy/share after submit.
- Any part selectable: `user-select:text` + touch-callout on all lesson text; long-press select start/middle/end and Copy. Card tap is ignored while text is selected.
- Owner private inbox: Chat list top card **Ask the Owner @tafhimulquran** (عزت الله متواضع). One private thread per person (`tq_dm_threads`/`tq_dm_messages`); only that person + claimed owner can read it — non-owner thread_id is ignored server-side, inbox is owner-only 403 for others. Messages sent before claim are queued and appear in inbox after claim. Owner replies privately, unread badges, block. English chat UI.
- Owner setup (one step): brother registers/signs in with his email, opens Chat → profile 👤 → Owner setup → enters the one-time owner code Zain gives him. Only the code's SHA-256 hash is in code; after claim the code is dead (409). Alternatives: `TAFHIM_OWNER_EMAIL` env auto-designates that account; owner can transfer inbox to another registered email from profile. Public handle only — owner email is never shown.
- Proof: `node test-copy-owner.mjs` (PGlite real Postgres, fake accounts: queued-before-claim, A/B isolation by thread id, wrong code, claim, code dead, inbox, private reply, transfer) + `node test-offline.mjs` 19/19 (SW tq-v19). Live fake-account check must NOT claim owner on production.

## چت تازه v22 + پشتیبان (2026-12-26, Zain order)
- Root fix: owner claimed on same account he asked from could not reply
  (server blocked self-thread). Self-thread reply now works; owner→asker
  and asker→owner E2E proven (`test-chat-v22.mjs` 49/49).
- Futuristic glass chat: private DM between any @username people, owner DM
  and groups all with emoji (611, categories+search+recent), voice/photo/
  video/file, reply/edit/delete/react/seen/typing/online.
- Owner claim discreet: tiny **Owner** link at profile bottom only;
  5 wrong tries = 1-hour persistent lockout. Owner can change his code
  himself (hash only, old dead), change password, transfer needs proof.
  Forgotten-code recovery road in `BACKUP.md` — messages never lost.
- Backup: `backup.sh` daily snapshot + git bundle + checksums,
  `restore-check.sh` dry-run proof, `BACKUP.md`, `ROADMAP.md`.

## دفتر حفظ قرآن (2026-12-26 — PRINTABLE ONLY, removed from app tq-v28 at Zain order; do NOT re-add to app until Zain says so. js/hifz.js kept locally, not shipped.)
- Printable notebook PDF (print-ready, fill-in tables): `assets/hifz-notebook.pdf`
  A4 15pp + `assets/hifz-notebook-a5.pdf` A5 22pp, built by `make-hifz-pdf.py`.
  Cover with name/teacher/goal lines, brain science in simple Dari (forgetting
  curve, retrieval practice, spaced intervals, sleep, chunking, interleaving),
  daily/weekly/monthly/yearly plan, schedule table (604pp/6236 ayahs),
  2 months daily sabaq/sabqi/manzil tracker, spaced-revision queue table
  (tomorrow/3/7/14/30/60 days), 12-week + 12-month tables, mistakes &
  mutashabihat page, recall-exam record, teacher class sheet.
- App companion tq-v27 (`js/hifz.js`): 🧠 دفتر حفظ tile + home card; tabs
  امروز (daily tracker + streak + stats) / برنامه (calculator pages+ayahs,
  days/week, already memorized, target years; plans; PDF link) / مرور
  (due queue, intervals 1-3-7-14-30-60-120-240, again/hard/good/easy,
  interleaved) / امتحان یادآوری (closed-mushaf recall test) / استاد
  (multi-student local notebooks, switch, copy report) / علم حفظ.
  Data on phone only (`tq-hifz-v1`); new sabaq auto-enters revision queue.
- Proof: `node test-hifz.mjs` 32/32; sections 27/27; offline 22/22.
