// Place next to mint.ts. ?no-inline is essential for scripts/portable.ts.
// Store only URL strings, let the browser download live images on demand.
const files = import.meta.glob<string>(
  ['../mint/**/*.png', '../mint/{cards,frames,relics,spots,vfx}/**/*.svg'],
  {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  },
)
export function mintURL(relative: string) {
  const url = files['../mint/' + relative]
  if (!url) throw new Error('Missing Mint Cassette asset ' + relative)
  return url
}
