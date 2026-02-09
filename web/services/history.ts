/// <reference types="vite/client" />
import { ReadingHistoryItem, SpreadType, TarotCard } from '../types'

const API_URL = import.meta.env.VITE_API_URL

type SaveHistoryPayload = {
  initData?: string
  userId?: string
  question: string
  spreadType: SpreadType
  cards: TarotCard[]
  interpretation: string
}

export const saveHistoryItem = async (payload: SaveHistoryPayload): Promise<void> => {
  if (!API_URL) {
    throw new Error('VITE_API_URL is required. Set it in .env.local for dev or Cloudflare Pages Variables/Secrets for deploys.')
  }

  const response = await fetch(`${API_URL}/history`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw new Error(`History API Error: ${response.status} ${response.statusText}`)
  }
}

export const fetchRecentHistory = async (params: {
  initData?: string
  userId?: string
  limit?: number
}): Promise<ReadingHistoryItem[]> => {
  if (!API_URL) {
    throw new Error('VITE_API_URL is required. Set it in .env.local for dev or Cloudflare Pages Variables/Secrets for deploys.')
  }

  const { initData, userId, limit = 10 } = params
  const response = await fetch(`${API_URL}/history/recent`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ initData, userId, limit }),
  })

  if (!response.ok) {
    throw new Error(`History API Error: ${response.status} ${response.statusText}`)
  }

  const data = await response.json()
  if (!data?.items || !Array.isArray(data.items)) {
    throw new Error('History API Error: invalid payload')
  }

  return data.items as ReadingHistoryItem[]
}
