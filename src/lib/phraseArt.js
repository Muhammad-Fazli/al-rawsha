// Phrase categories drawn as small scenes (public/images/phrases/, made by scripts/build-topic-art.py
// from scripts/topic-art/phrases.py). «disc» brings its own soft disc; «tile» has none.
export const phraseArt = (slug, kind = 'tile') => `/images/phrases/${kind === 'disc' ? '' : 'tile/'}${slug}.svg`;
