# Hifz Student / Parent Reporting System — research + design (tq-v60)

Principal's ask (via Zain, 2026-12-30): each student reports their own daily
Hifz (a teacher cannot write for everyone); parents have their own account and
check their child's progress/statistics; records exist per student by name;
students must NOT see other students' statistics or reports. Research-based,
privacy-first, beautiful compact Dari UI.

## Research — what good systems do

1. **Parent linking by invitation code, separate connected accounts.**
   Parent-portal design research: the hard part is verifying the adult is the
   legitimate guardian; the three common methods are invitation code, data
   verification, and school-issued activation key. Separate-but-connected
   parent and child accounts (not one merged account) and flexible initiation
   (either side starts) are the patterns that work.
   Source: https://grasp.study/courses/cfd6d46b-5c57-442f-9f2b-1465240f625a/modules/b5ef55ad-666f-4985-a3c9-b37e06eb0d7a/lessons/8f284079-8b59-44e5-9951-2c4b1ce2d239
2. **Parents see only their own child — no peers, no ranking, no class lists.**
   A parent is entitled to what concerns their own child, not more: no other
   learners, no peer results, no sensitive staff notes. Access follows the
   record: invite, never self-register by typing a name; re-check authority;
   one account can hold several children.
   Source: https://skillsyms.com/resources/blog/school-parent-portal-reports-attendance-fees
3. **Parent view is read-only; the link/code is confidential and revocable.**
   Parent portals are read-only (parents do not alter student work), the
   personal link/code must be kept confidential, and a compromised link is
   deactivated and reissued.
   Source: https://www.learningmastery.co.uk/acceptable-use.php
4. **Link all children, check weekly, notifications for what matters.**
   Practical parent-portal guidance: get access details, create account, link
   each child with their codes, check progress on a regular weekly rhythm.
   Source: https://howhaven.com/guides/how-to-use-a-school-parent-portal/
5. **Hifz is tracked as Sabaq · Sabqi · Manzil, parents see it live.**
   Madrasa Hifz platforms model the three pillars (new lesson, recent
   revision, old revision) with pages/juz/surah, quality/mistakes, teacher
   comments and a parent portal; every madrasa's data is isolated and users
   only see records that belong to them; weekly reports keep parents aligned.
   Sources: https://connecttazkiyah.com/ ·
   https://www.sudoor.org/blog/hifz-progress-logging-guide-for-teachers-and-admins
6. **Minimum daily standard, same fields every day; role-based access.**
   Log Sabaq/Sabqi/Manzil with portion, quality, mistakes and remarks daily;
   weekly review of averages and mistake trends; role-based access so admin,
   teacher, student and parent each see only what they should.
   Source: https://www.sudoor.org/blog/hifz-progress-logging-guide-for-teachers-and-admins
7. **Parent acknowledgment closes the loop.**
   Families review the day's Hifz and acknowledge they've seen it; staff can
   find families who need a reminder. Encouragement/acknowledgment is a
   first-class feature, not an afterthought.
   Source: https://www.marktrack.com/features/hifz
8. **Device-only trackers don't scale to a madrasa.**
   Free trackers saved only in the browser work for one family; a teacher with
   many students needs a school system with logins and per-student records.
   Source: https://jamiaquran.com/hifz-tracker

## Design chosen for دارالحفاظ تفهیم القرآن

Roles (existing chat account is the identity — no second password):
- **Student** writes their own daily report: سبق جدید / سبقی / منزل
  (from–to, done tick), mistakes, teacher signature, 604-page map.
  Saved server-side to their own account; phone notebook keeps working
  offline and imports (merge, never shrink) on first sign-in.
- **Parent** creates their own account, enters the child's private family
  code (HF-XXXXXX, shown once, only its SHA-256 hash stored; regenerating
  revokes the old code), links several children. Dashboard per child:
  today done?, week chart, streak, pages/juz %, today's ranges, mistakes,
  last activity, 14-day history, notes. Read-only record; parent can send
  encouragement 💌 and tap «دیدم، آفرین» (daily acknowledgment).
- **مدیر مدرسه / admin** sees class overview: every student by name,
  reported today vs missing (missing first), streak, pages %, parents
  linked; can open a student and leave a teacher note 🕌.
- **Privacy, enforced on the server in every action:** student = own record;
  parent = linked children only; manager/admin = all students; anyone else
  = 403. Students never see other students. Family-code guessing is
  rate-limited; unlink works from both sides (parent unlinks, student can
  remove a parent). Account deletion cascades all Hifz data.

Data (schema 29): `tq_hifz_days`, `tq_hifz_pages`, `tq_hifz_profiles`,
`tq_family_codes` (hash only), `tq_family_links`, `tq_hifz_notes`,
`tq_hifz_acks`. API actions `hifz_*` in `api/group.js`; UI in `js/hifz.js`
tabs: امروز حفظ · نقشهٔ ۶۰۴ · خانواده · صنف (manager/admin only) ·
راهنمای والدین · شاگرد.

## Exact taps

- Student: Chat account → 🌿 حفظ → 🌱 امروز حفظ (write + tick) →
  👨‍👩‍👧 خانواده → 🔑 ساختن کد تازه → give code only to parents.
- Parent: make own Chat account → 🌿 حفظ → 👨‍👩‍👧 خانواده →
  write child's code + پدر/مادر → 🔗 وصل شدن → child card appears.
- مدیر مدرسه: 🌿 حفظ → 🕌 صنف → reported/missing today, tap a student.
