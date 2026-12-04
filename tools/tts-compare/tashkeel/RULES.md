# Lebanese tashkeel task (for TTS input)

Input: tashkeel/in/<N>.json — array of {id, a, m, kind, ex?}. `a` = Lebanese Arabic headword/phrase/sentence; `m` = Persian meaning (disambiguation; it is sometimes misaligned with `a` — then vowel `a` itself); `ex` = example sentence (context).
Output: tashkeel/out/<N>.json — object {"<id>": "<a with diacritics>"} covering EVERY input id.

Rules
- Vowel as a Lebanese speaker actually says it (not MSA, no i'rab case endings). Add fatha/kasra/damma, sukun on silent consonants, shadda on doubled consonants; ة/ـة as pronounced (-e after most letters, -a after emphatic/guttural letters). Word-initial consonant clusters may take a sukun on the first letter.
- NEVER change, add, remove or reorder base letters, spaces or punctuation — only add/correct diacritic marks (U+064B–U+0652, U+0670). Marks already in the input may be kept or corrected.
- Do the vowelling yourself, item by item. Do not use a rule-based/MSA diacritizer. A short script is fine only to read input, assemble output and validate.
- Validate: strip marks (U+064B–U+0652, U+0670) from BOTH output and input `a`; they must be equal for every id, and no id missing. Fix violations.
- Write UTF-8 JSON. Final reply: items written, validation pass/fail, up to 3 uncertain items (id + reason). Keep it short.
