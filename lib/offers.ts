import offers from '../data/offers.json'
export type Offer = (typeof offers)['absolute-batman']
export const offerIndex: Record<string, Offer> = offers
export const lookup =
  'https://itunes.apple.com/lookup?country=us&entity=ebook&id=' +
  Object.values(offers)
    .map((t) => t.id)
    .join(',')
export function verifyOffers(previous: Record<string, Offer>, data: string) {
  const updated = { ...previous }
  const { results } = JSON.parse(data)
  if (!Array.isArray(results) || !results.length) throw Error('Store temporarily unavailable')
  for (const [slug, base] of Object.entries(offers)) {
    const t = results.find((t) => t?.trackId === base.id)
    if (
      !t ||
      t.kind !== 'ebook' ||
      t.trackName !== base.name ||
      t.artistName !== base.author ||
      t.currency !== 'USD' ||
      !Number.isFinite(t.price) ||
      t.price < 0
    )
      continue
    if (typeof t.trackViewUrl !== 'string' || t.trackViewUrl.split('?')[0] !== base.url) continue
    updated[slug] = { ...base, price: t.price, checked: new Date().toISOString() }
  }
  return updated
}
