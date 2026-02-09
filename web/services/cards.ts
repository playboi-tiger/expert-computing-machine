import { TarotCard } from '../types'

const API_URL = import.meta.env.VITE_API_URL
let deckPromise: Promise<TarotCard[]> | null = null

export const fetchOracleDeck = async (): Promise<TarotCard[]> => {
  if (!API_URL) {
    throw new Error('VITE_API_URL is required. Set it in .env.local for dev or Cloudflare Pages Variables/Secrets for deploys.')
  }

  if (!deckPromise) {
    deckPromise = fetch(`${API_URL}/cards`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    }).then(async (response) => {
      if (!response.ok) {
        throw new Error(`Cards API Error: ${response.status} ${response.statusText}`)
      }
      const data = await response.json()
      if (!Array.isArray(data)) {
        throw new Error('Cards API Error: invalid payload')
      }
      return data as TarotCard[]
    })
  }

  try {
    return await deckPromise
  } catch (error) {
    deckPromise = null
    throw error
  }
}
