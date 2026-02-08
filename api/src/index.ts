import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { interpretReading } from './services/gemini'
import { SpreadType, TarotCard } from './types'

type Bindings = {
  GEMINI_API_KEY: string
}

const app = new Hono<{ Bindings: Bindings }>()

// Дозволяємо запити з будь-якого джерела (для дев) або конкретного домену (для проду)
app.use('/*', cors({
  origin: '*', // У проді замініть на 'https://my-tma-frontend.pages.dev'
  allowMethods: ['POST', 'GET', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}))

app.get('/', (c) => c.text('API is running!'))

app.post('/predict', async (c) => {
  try {
    const body = await c.req.json()
    const { question, spreadType, cards, extraData } = body

    if (!question || !spreadType || !cards) {
      return c.json({ error: 'Missing required fields' }, 400)
    }

    const apiKey = c.env.GEMINI_API_KEY
    if (!apiKey) {
      console.error('GEMINI_API_KEY is not set')
      return c.json({ error: 'Server configuration error' }, 500)
    }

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

    // Базова перевірка формату initData
    // initData від Telegram має формат: key=value&key2=value2...
    if (initData && typeof initData === 'string' && initData.length > 0) {
      // Перевіряємо базовий формат (містить хоча б один знак =)
      if (!initData.includes('=')) {
        return c.json({
          error: 'Invalid initData format',
          message: 'The string did not match the expected pattern'
        }, 400)
      }
    }

    // Тут ваша логіка валідації initData (наприклад, перевірка підпису)
    // Для тестування просто повертаємо успіх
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

export default app