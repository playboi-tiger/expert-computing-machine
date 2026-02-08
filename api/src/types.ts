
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
