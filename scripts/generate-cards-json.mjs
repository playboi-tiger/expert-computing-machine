import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const sourcePath = path.join(root, 'web', 'constants.tsx')
const outputDir = path.join(root, 'api', 'assets')
const outputPath = path.join(outputDir, 'oracle_cards.json')

const source = fs.readFileSync(sourcePath, 'utf8')

const mapMatch = source.match(/const fileNameMap: Record<string, string> = ({[\s\S]*?});/)
if (!mapMatch) {
  throw new Error('fileNameMap not found in web/constants.tsx')
}

const fileNameMap = new Function(`return ${mapMatch[1]}`)()

const getCardImagePath = (cardId) => {
  const cardNumber = Number.parseInt(cardId, 10) - 1
  const paddedNumber = cardNumber.toString().padStart(3, '0')
  const fileName = fileNameMap[paddedNumber] || 'placeholder'
  return `/cards/card_${paddedNumber}_${fileName}_оракул_полная_луна.gif`
}

const deckMatch = source.match(/export const ORACLE_DECK: TarotCard\[] = (\[[\s\S]*?\n\]);/)
if (!deckMatch) {
  throw new Error('ORACLE_DECK not found in web/constants.tsx')
}

const Suit = { ORACLE: 'Оракул Полной Луны' }
const deck = new Function('Suit', 'getCardImagePath', `return ${deckMatch[1]}`)(
  Suit,
  getCardImagePath
)

if (!Array.isArray(deck)) {
  throw new Error('Generated deck is not an array')
}

fs.mkdirSync(outputDir, { recursive: true })
fs.writeFileSync(outputPath, JSON.stringify(deck, null, 2), 'utf8')
console.log(`Wrote ${deck.length} cards to ${outputPath}`)
