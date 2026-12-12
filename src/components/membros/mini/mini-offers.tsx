'use client'

import { useState } from 'react'
import { MiniFilter } from './mini-filter'
import { MiniOfferCard, type MiniOfferView } from './mini-offer-card'

const FITS = 'Combina com você'
const ALL = 'Todos'

export function MiniOffers({ offers, requested }: { offers: MiniOfferView[]; requested?: string }) {
  const fits = offers.filter((offer) => offer.fits)
  const choice = fits.length > 0 && fits.length < offers.length
  const [filter, setFilter] = useState(FITS)
  const pinned = offers.find((offer) => offer.slug === requested)
  const list = choice && filter === FITS ? fits : offers
  const shown = pinned ? [pinned, ...list.filter((offer) => offer !== pinned)] : list
  return (
    <div className="space-y-3 px-5 pt-5">
      {choice && <MiniFilter label="Filtrar materiais" options={[FITS, ALL]} value={filter} onChange={setFilter} />}
      <ul className="space-y-3 pt-1">{shown.map((offer) => <MiniOfferCard key={offer.id} offer={offer} requested={offer === pinned} />)}</ul>
    </div>
  )
}
