import { Hono } from 'hono'
import type { Context } from 'hono'
import { cors } from 'hono/cors'
import { parse, validate } from '@telegram-apps/init-data-node'
import { interpretReading } from './services/gemini'
import { getOracleDeck, type CardsBucket } from './services/cards'
import { SpreadType, TarotCard } from './types'

type D1DatabaseConnection = {
  prepare: (query: string) => {
    bind: (...args: unknown[]) => {
      run: () => Promise<{ results?: unknown[] }>
    }
  }
}

type Bindings = {
  GEMINI_API_KEY: string
  BOT_TOKEN: string
  WEB_ORIGIN: string
  SKIP_INITDATA_VALIDATION: string
  CARDS_BUCKET: CardsBucket
  DB: D1DatabaseConnection
}

const app = new Hono<{ Bindings: Bindings }>()

const isLocalOrigin = (origin: string) =>
  origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1')

const shouldSkipInitDataValidation = (c: Context<{ Bindings: Bindings }>) =>
  c.env.SKIP_INITDATA_VALIDATION === 'true'

const validateInitData = (
  c: Context<{ Bindings: Bindings }>,
  initData: unknown
) => {
  if (shouldSkipInitDataValidation(c)) {
    return null
  }

  if (!initData || typeof initData !== 'string') {
    return c.json({ error: 'Unauthorized', message: 'Missing initData' }, 401)
  }

  const botToken = c.env.BOT_TOKEN
  if (!botToken) {
    console.error('BOT_TOKEN is not set')
    return c.json({ error: 'Server configuration error' }, 500)
  }

  try {
    validate(initData, botToken, { expiresIn: 3600 })
  } catch (error) {
    return c.json({ error: 'Unauthorized', message: 'Invalid initData' }, 401)
  }

  return null
}

const getUserIdFromInitData = (initData: string) => {
  try {
    const parsed = parse(initData)
    const userId = parsed?.user?.id
    return userId ? String(userId) : null
  } catch (error) {
    return null
  }
}

// Дозволяємо запити з будь-якого джерела (для дев) або конкретного домену (для проду)
app.use('/*', cors({
  origin: (origin, c) => {
    const configuredOrigin = c.env.WEB_ORIGIN
    if (configuredOrigin && origin === configuredOrigin) {
      return origin
    }

    if (shouldSkipInitDataValidation(c) && isLocalOrigin(origin)) {
      return origin
    }

    return 'null'
  },
  allowMethods: ['POST', 'GET', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}))

app.get('/', (c) => c.text('API is running!'))

app.get('/cards', async (c) => {
  try {
    const cards = await getOracleDeck(c.env)
    c.header('Cache-Control', 'public, max-age=3600')
    return c.json(cards)
  } catch (error) {
    console.error('Cards fetch error:', error)
    return c.json({
      error: 'Cards fetch failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, 500)
  }
})

app.post('/predict', async (c) => {
  try {
    const body = await c.req.json()
    const { question, spreadType, cards, extraData, initData } = body

    const initDataError = validateInitData(c, initData)
    if (initDataError) {
      return initDataError
    }

    if (!question || !spreadType || !cards) {
      return c.json({ error: 'Missing required fields' }, 400)
    }

    const apiKey = c.env.GEMINI_API_KEY ?? ''

    const prediction = await interpretReading(
      question,
      spreadType as SpreadType,
      cards as TarotCard[],
      apiKey,
      extraData
    )

    return c.json({ prediction })
  } catch (error) {
    console.error('Prediction error:', error)
    return c.json({
      error: 'Prediction failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, 500)
  }
})

app.post('/auth', async (c) => {
  try {
    const body = await c.req.json()
    const { initData, timestamp } = body

    const initDataError = validateInitData(c, initData)
    if (initDataError) {
      return initDataError
    }

    return c.json({
      message: 'Auth success',
      userId: 123,
      hasInitData: !!initData,
      initDataLength: initData?.length || 0
    })
  } catch (error) {
    return c.json({
      error: 'Invalid request',
      message: error instanceof Error ? error.message : 'Unknown error'
    }, 400)
  }
})

app.post('/history', async (c) => {
  try {
    const body = await c.req.json()
    const { initData, userId: bodyUserId, question, spreadType, cards, interpretation } = body

    const initDataError = validateInitData(c, initData)
    if (initDataError) {
      return initDataError
    }

    const parsedUserId = typeof initData === 'string' ? getUserIdFromInitData(initData) : null
    const fallbackUserId = typeof bodyUserId === 'string' && bodyUserId.trim()
      ? bodyUserId.trim()
      : null
    const userId = parsedUserId
      ?? (shouldSkipInitDataValidation(c) ? fallbackUserId ?? 'dev' : null)
    if (!userId) {
      return c.json({ error: 'Unauthorized', message: 'Missing user id' }, 401)
    }

    if (!question || !spreadType || !cards || !interpretation) {
      return c.json({ error: 'Missing required fields' }, 400)
    }

    const id = crypto.randomUUID()
    const createdAt = Date.now()
    const cardsDropped = JSON.stringify(cards)

    await c.env.DB.prepare(
      'INSERT INTO readings (id, user_id, question, spread_type, cards_dropped, interpretation, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).bind(
      id,
      userId,
      question,
      spreadType,
      cardsDropped,
      interpretation,
      createdAt
    ).run()

    return c.json({ id, createdAt })
  } catch (error) {
    console.error('History insert error:', error)
    return c.json({
      error: 'History insert failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, 500)
  }
})

app.post('/history/recent', async (c) => {
  try {
    const body = await c.req.json()
    const { initData, userId: bodyUserId, limit } = body

    const initDataError = validateInitData(c, initData)
    if (initDataError) {
      return initDataError
    }

    const parsedUserId = typeof initData === 'string' ? getUserIdFromInitData(initData) : null
    const fallbackUserId = typeof bodyUserId === 'string' && bodyUserId.trim()
      ? bodyUserId.trim()
      : null
    const userId = parsedUserId
      ?? (shouldSkipInitDataValidation(c) ? fallbackUserId ?? 'dev' : null)
    if (!userId) {
      return c.json({ error: 'Unauthorized', message: 'Missing user id' }, 401)
    }

    const requestedLimit = Number(limit ?? 10)
    const safeLimit = Number.isFinite(requestedLimit)
      ? Math.min(Math.max(requestedLimit, 1), 10)
      : 10

    const { results } = await c.env.DB.prepare(
      'SELECT id, question, spread_type, cards_dropped, interpretation, created_at FROM readings WHERE user_id = ? ORDER BY created_at DESC LIMIT ?'
    ).bind(userId, safeLimit).run()

    const items = Array.isArray(results)
      ? results.map((row: any) => {
          let cards: TarotCard[] = []
          if (row.cards_dropped) {
            try {
              cards = JSON.parse(row.cards_dropped)
            } catch (parseError) {
              cards = []
            }
          }
          return {
            id: row.id,
            timestamp: row.created_at,
            question: row.question,
            spreadType: row.spread_type as SpreadType,
            cards,
            interpretation: row.interpretation
          }
        })
      : []

    return c.json({ items })
  } catch (error) {
    console.error('History fetch error:', error)
    return c.json({
      error: 'History fetch failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, 500)
  }
})

export default app