// Topics drawn as small scenes (public/images/topics/, made by scripts/build-topic-art.py).
// «tile» has no backdrop (it sits in a white circle on a colored tile); «disc» brings its own soft disc.
// A topic added later in the panel, with no scene yet, keeps its icon.
const ART = new Set([
  'people', 'relations', 'body', 'health', 'food', 'produce', 'kitchen', 'home', 'clothes', 'colors',
  'numbers', 'time', 'nature', 'animals', 'city', 'travel', 'shopping', 'work', 'study', 'media',
  'papers', 'feelings', 'describe', 'leisure', 'faith', 'actions', 'pronouns', 'function',
]);

export const topicArt = (slug, kind = 'tile') => (ART.has(slug) ? `/images/topics/${kind === 'disc' ? '' : 'tile/'}${slug}.svg` : null);
