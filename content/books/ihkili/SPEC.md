# Book «إحكيلي عن حالك» — chapter spec

An ORIGINAL reader for Persian-speaking learners of Lebanese Arabic. 30 chapters; each chapter asks one everyday
question and six fixed Lebanese characters answer it in their own words. Everything is written fresh — do not copy
any existing book.

## Characters (keep their facts consistent across all chapters)
| id | name | facts |
|---|---|---|
| rana | رنا | 23, from Achrafieh (Beirut), architecture student, single, one older brother (Elie), speaks French + English, loves coffee and drawing, scared of the dark, wakes late |
| jad | جاد | 34, from Zahle, owns a small manousheh bakery, married to Rita, one daughter (Lara, 4), wakes at 4:30, loves Fairuz, plays backgammon (طاولة) |
| sahar | سحر | 47, from Saida, Arabic teacher at a school, married, three children, cooks a lot, loves Ramadan evenings and the sea, a bit strict but funny |
| tarek | طارق | 19, from Tripoli, first-year engineering student in Beirut, lives in a dorm, plays football, always hungry, loves gaming, lazy in the morning |
| maya | مايا | 29, from Jbeil (Byblos), nurse at a Beirut hospital, lived 3 years in Paris, single, lives in Hamra, loves dabke and hiking, gets sick rarely |
| abufadi | أبو فادي | 63, from the Chouf mountains, retired taxi driver, married to Em Fadi, grandfather of five, has a garden (olives, grapes), tells long stories, drinks a lot of tea |

## File format — `chNN.json` (NN = 01..30), UTF-8, valid JSON
```json
{
  "n": 1,
  "q": "شو إسمك؟",
  "fa": "اسمت چیه؟",
  "answers": [
    { "who": "rana", "ar": "…one flowing paragraph…", "fa": "…colloquial Persian translation…" }
  ],
  "words": [ { "a": "إسم", "m": "اسم" } ],
  "quiz": [ { "q": "رنا چند سالشه؟", "o": ["۲۳", "۱۹", "۲۹"], "a": 0 } ]
}
```
- `answers`: exactly six, order rana, jad, sahar, tarek, maya, abufadi. Each one is a single flowing paragraph
  (never line-by-line), first person. Length grows through the book: ch1–10 ≈ 3–4 sentences, ch11–20 ≈ 4–6,
  ch21–30 ≈ 5–7. Lively, personal, a little humour, real Lebanese life details.
- `ar`: genuine colloquial Lebanese (Beiruti norm: بدّي، هلّق، كتير، شو، وين، ليش، منيح، عم + verb، رح، ما … ش is not used).
  Not MSA. Harakat ONLY where a word would be ambiguous for a beginner (e.g. shadda on بدّي، هلّق). No Latin letters.
- `fa`: natural spoken Persian (محاوره‌ای: میخوام، دارم میرم، خیلی). NO English or Latin-letter words anywhere.
  Foreign names/languages written in Persian script (فرانسه، انگلیسی، پاریس).
- `words`: 12–15 key words/phrases that actually appear in this chapter's answers, in the form used there.
  `m` = short Persian meaning. No duplicates of earlier chapters where avoidable.
- `quiz`: 5 comprehension questions in Persian about who-said-what in this chapter; `o` three options
  (Persian, or Arabic quoted from the text); `a` index of the correct option. Vary the correct index.
