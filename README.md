# تفهیم القرآن
Premium Dari Islamic daily app: Qur'an, Hadith, Book of the Day, Science & Qur'an, Seerah, Dua. Dari only; Arabic only for original texts. Sources cited in every lesson; Qur'an Arabic verified via api.alquran.cloud; hadith cited with book/number/grade.

## بخش عقیده (2026-12-24)
- Nav section `aqeedah` (عقیده): permanent Q&A course in `data/aqeedah.json` — شرح عقیدهٔ الطحاوی (امام ابوجعفر طحاوی) + فقه اکبر (امام ابوحنیفه), simple Dari, own explanation, short Arabic matn quotes, source per lesson.
- Item schema adds optional `qa: [[question, answer], ...]` rendered as ❓ سؤال / ✅ جواب cards in reader.
- Daily rotation is now 7 lessons: quran, hadith, **aqeedah (سؤال و جواب روزانه, qa required)**, book, science, seerah, dua. `rotate.py` enforces 7 items + exactly 1 aqeedah + qa present. Daily aqeedah must not repeat previous topics; alternate Tahawiyyah / Fiqh Akbar.
