"""Arabic text normalisers shared by the build scripts (and, via tools/tts-compare/common.py, the audio tools).

The audio manifest key is the headword with vowel marks stripped; src/lib/speech.js norm() builds the same key
in the browser, so MARKS must match its regex (checked by scripts/check_norm_parity.py).

Three different normalisers exist on purpose; keep their behaviour as it is, it decides ids and manifest keys:
- strip_marks(s)          harakat U+064B-0652 + superscript alif U+0670 only. Audio-key core (speech.js).
- norm_vocab(s)           build-vocab.py: also strips tatweel U+0640, collapses whitespace, trims.
- norm_level(s)           build-level.py: strips marks + tatweel + ZWNJ/RLM/LRM, unifies ي/ى→ی, ك→ک, hamza
                          alifs→ا, ة→ه, drops punctuation (mirrors src/lib/text.js norm()).
"""
import re

MARKS = "[ً-ْٰ]"
_MARKS = re.compile(MARKS)
_VOCAB = re.compile("[ً-ْٰـ]")
_LEVEL_STRIP = re.compile("[ً-ْٰـ‌‏‎]")


def strip_marks(s):
    return _MARKS.sub("", s)


def norm_vocab(a):
    return re.sub(r"\s+", " ", _VOCAB.sub("", a)).strip()


def norm_level(s):
    s = _LEVEL_STRIP.sub("", str(s))
    s = re.sub("[يى]", "ی", s).replace("ك", "ک")
    s = re.sub("[أإآٱ]", "ا", s).replace("ة", "ه")
    return re.sub(r"[؟?!.,،:؛\"«»()\-…]", "", s).strip()
