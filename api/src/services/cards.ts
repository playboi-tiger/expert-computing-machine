import { TarotCard } from '../types'

export type CardsBucket = {
  get: (key: string) => Promise<{ text: () => Promise<string> } | null>
}

const CARDS_OBJECT_KEY = 'oracle_cards.json'
let cachedCards: TarotCard[] | null = null

export const getOracleDeck = async (
  env: { CARDS_BUCKET: CardsBucket }
): Promise<TarotCard[]> => {
  if (cachedCards) return cachedCards

  const object = await env.CARDS_BUCKET.get(CARDS_OBJECT_KEY)
  if (!object) {
    throw new Error(`Cards object not found: ${CARDS_OBJECT_KEY}`)
  }

  const text = await object.text()
  const parsed = JSON.parse(text)
  if (!Array.isArray(parsed)) {
    throw new Error('Cards JSON is not an array')
  }

  cachedCards = parsed as TarotCard[]
  return cachedCards
}
