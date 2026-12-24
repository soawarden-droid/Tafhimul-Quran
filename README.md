# تفهیم القرآن
Premium Dari Islamic daily app: Qur'an, Hadith, Book of the Day, Science & Qur'an, Seerah, Dua. Dari only; Arabic only for original texts. Sources cited in every lesson; Qur'an Arabic verified via api.alquran.cloud; hadith cited with book/number/grade.

## بخش عقیده (2026-12-24)
- Nav section `aqeedah` (عقیده): permanent Q&A course in `data/aqeedah.json` — شرح عقیدهٔ الطحاوی (امام ابوجعفر طحاوی) + فقه اکبر (امام ابوحنیفه), simple Dari, own explanation, short Arabic matn quotes, source per lesson.
- Item schema adds optional `qa: [[question, answer], ...]` rendered as ❓ سؤال / ✅ جواب cards in reader.
- Daily rotation is now 7 lessons: quran, hadith, **aqeedah (سؤال و جواب روزانه, qa required)**, book, science, seerah, dua. `rotate.py` enforces 7 items + exactly 1 aqeedah + qa present. Daily aqeedah must not repeat previous topics; alternate Tahawiyyah / Fiqh Akbar.

## امتحان هفته + ترتیب کتاب‌ها (2026-12-24, owner order)
- Nav «📝 امتحان هفته»: real exam every **Thursday** (end of week in Afghanistan, day before Friday) from that week's lessons + Aqeedah. 20 MCQ, 20-min timer, progress, submit → score/100, pass 60, grade, correct answers + explanation review, retake, history in localStorage `tq-exam`. Data: `data/exam.json` (sample week 1 built 2026-12-24 from 23–24 Dec lessons + aqeedah course).
- Book sequence curriculum `data/curriculum.json`: daily book lesson = **Riyad as-Salihin** (Imam Nawawi) chapter by chapter in book order (78 chapters listed, next index tracked); daily aqeedah = **Sharh al-Aqeedah al-Tahawiyyah** topics in matn order (38 topics, next index tracked; Fiqh Akbar lessons already in course stay). No repeats; advance `next` after each use.
- Daily cron must: follow curriculum order, advance next indexes, and on Thursday build that week's exam into data/exam.json before publish.
