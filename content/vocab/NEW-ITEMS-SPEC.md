# New vocabulary items — spec

New words, verbs, expressions and sentences that belong to no lesson. They live in
`content/vocab/new-*.json` and `scripts/build-vocab.py` merges them into `src/data/items.json`.

Each file is a JSON array of items:

```json
{
  "a": "مَطْبَخ",
  "m": "آشپزخانه",
  "s": "word",
  "tp": "home",
  "l": 1,
  "pl": "مَطابِخ",
  "e": ["المَطْبَخ صْغير بَسّ حِلو."],
  "ef": ["آشپزخونه کوچیکه ولی قشنگه."]
}
```

| field | rule |
|---|---|
| `a` | Beirut Lebanese, Arabic script as Lebanese write it. Adjectives: «مذکر، مؤنث، جمع» like the bank (بخيل، بخيلة، بخيلين). Verbs: past هو form then present أنا form, «كَتَب، بِكْتُب». |
| `m` | natural colloquial Persian; several senses separated by «، » |
| `s` | `word`, `verb`, `idiom` (fixed expression) or `sentence` (full ready-made sentence) |
| `tp` | topic slug (words and verbs only) — `topics` in taxonomy.json |
| `pc` | phrase category slug (idioms and sentences only) — `phraseCats` in taxonomy.json |
| `l` | estimated level: 1 everyday basics, 2 common, 3 richer / less frequent |
| `pl` | plural for nouns, when useful |
| `e` / `ef` | 1–2 short example sentences in Lebanese and their Persian translations (same order). For idioms: a short real situation that shows when it is said. |

For idioms, put usage in `m` in parentheses as the bank does: «خسته نباشی (جواب: الله يعافيك)».

No profanity or rude language of any degree, no politics, no Latin letters, no MSA.
