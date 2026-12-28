export const stops = [
  ['Action', '#ff6653', 'bolt', 'pagoda'],
  ['Fantasy', '#bf98ff', 'star', 'castle'],
  ['Sci-Fi', '#66e8fa', 'planet', 'dish'],
  ['Horror', '#f14d76', 'ghost', 'spire'],
  ['Mystery', '#71dfc3', 'eye', 'clock'],
  ['Superhero', '#ffbf46', 'bolt', 'tower'],
  ['Adventure', '#6deb9c', 'peak', 'pagoda'],
  ['Comedy', '#ffa95a', 'smile', 'clock'],
  ['Drama', '#d994ff', 'star', 'spire'],
  ['Sports', '#64c9ff', 'ball', 'tower'],
  ['Romance', '#ff8aae', 'heart', 'castle'],
  ['Historical', '#ffb064', 'peak', 'pagoda'],
  ['Crime', '#81aaff', 'eye', 'tower'],
  ['Thriller', '#f47178', 'ghost', 'dish'],
] as const
export const names = stops.map((stop) => stop[0] as string)
export const wrap = (i: number) => ((i % stops.length) + stops.length) % stops.length
export const nearest = (from: number, to: number) => from + wrap(to - wrap(from) + 7) - 7
export const step = 166
export const height = 328
