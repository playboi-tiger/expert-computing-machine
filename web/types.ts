
export enum Suit {
  ORACLE = 'Оракул Полной Луны'
}

export interface TarotCard {
  id: string;
  name: string;
  suit: Suit;
  meaning: string;
  image_url: string;
  description: string;
}

export enum SpreadType {
  SINGLE = 'Лунный Свет',
  THREE_CARD = 'Три Луны',
  SHADOW_SELF = 'Теневая Сторона',
  RELATIONSHIP = 'Путь Двоих',
  WEEKLY = 'Цикл Луны',
  COMPATIBILITY = 'Совместимость',
  BOOMERANG = 'Бумеранг',
  EX_STATE = 'Бывшая'
}

export interface ReadingHistoryItem {
  id: string;
  timestamp: number;
  question: string;
  spreadType: SpreadType;
  cards: TarotCard[];
  interpretation: string;
}

export interface TelegramUser {
  id: number;
  is_bot?: boolean;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  is_premium?: boolean;
  photo_url?: string;
}