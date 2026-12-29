// Place next to mint.ts. ?no-inline is essential for scripts/portable.ts.
// Store only URL strings, let the browser download live images on demand.
const files = import.meta.glob<string>(
  [
    '../mint/**/*.png',
    '../mint/{cards,frames,relics,spots,vfx}/**/*.svg',
    // The source archives stay in the project. No active sprite selects
    // these old sheets, so don't embed a second copy of replaced artwork.
    '!../mint/actors/technology076.png',
    '!../mint/actors/math.png',
    '!../mint/actors/{staff,principalR4,technologyR4,ethicsHome07,socialHistory07,social076,gradeVice07}.png',
  ],
  {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  },
)
export function hasMintAsset(relative: string) {
  return Boolean(files['../mint/' + relative])
}
export function mintURL(relative: string) {
  const url = files['../mint/' + relative]
  if (!url) throw new Error('Missing Mint Cassette asset ' + relative)
  return url
}
