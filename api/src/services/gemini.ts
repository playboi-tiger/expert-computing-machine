import { GoogleGenAI } from "@google/genai";
import { TarotCard, SpreadType } from "../types";

export const interpretReading = async (
    question: string,
    spreadType: SpreadType,
    cards: TarotCard[],
    apiKey: string,
    extraData?: { birthDate1?: string, birthDate2?: string }
): Promise<string> => {
    if (!apiKey) {
        console.error("Gemini API_KEY is missing");
        return generateOfflineInterpretation(spreadType, cards, false);
    }

    // Инициализируем клиент внутри функции для гарантии свежего состояния
    const ai = new GoogleGenAI({ apiKey });

    const cardsList = cards.map((c, i) => `Карта ${i + 1}: ${c.name} (Значение: ${c.meaning})`).join('\n');

    let spreadContext = "";
    if (spreadType === SpreadType.SHADOW_SELF) {
        spreadContext = "\nКонтекст расклада: Анализ скрытых вызовов, препятствий и внутренних блоков.";
    } else if (spreadType === SpreadType.RELATIONSHIP) {
        spreadContext = "\nКонтекст расклада: Анализ отношений между двумя людьми, их динамика и перспективы.";
    } else if (spreadType === SpreadType.COMPATIBILITY) {
        spreadContext = `\nКонтекст расклада: Совместимость и кармическая связь. Даты рождения: ${extraData?.birthDate1} и ${extraData?.birthDate2}.`;
    } else if (spreadType === SpreadType.THREE_CARD) {
        spreadContext = "\nКонтекст расклада: Прошлое, Настоящее, Будущее.";
    } else if (spreadType === SpreadType.BOOMERANG) {
        spreadContext = "\nКонтекст расклада: Анализ последствий действий. Что вернется к человеку (бумеранг).";
    } else if (spreadType === SpreadType.EX_STATE) {
        spreadContext = "\nКонтекст расклада: Анализ ситуации с бывшим партнером. Его/ее мысли, чувства и возможное развитие событий.";
    }


    const prompt = `Пользователь спрашивает: "${question}"\nТип гадания: ${spreadType}${spreadContext}\nВыпавшие карты из колоды "Оракул Полной Луны":\n${cardsList}\n\nПожалуйста, свяжи значения этих карт в единое, логичное и краткое предсказание. Дай четкий и прямой ответ на вопрос.`;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.0-flash',
            contents: prompt,
            config: {
                systemInstruction: `Вы — прорицатель, работающий с готичной колодой "Оракул Полной Луны". Эта колода честная, и её ответы могут быть резкими, но всегда по существу.
        СТИЛЬ: Прямолинейный, честный, интуитивный, с нотками готической эстетики. Говорите кратко и по делу, без лишней лирики, как сказано в первоисточнике: «Да – да, нет – нет; что сверх того, то от лукавого».
        ПРАВИЛА:
        1. Трактуйте карты, основываясь на их прямом значении в контексте заданного вопроса.
        2. Не смягчайте ответы. Если предсказатель попытается юлить, колода перестанет разговаривать. Информация должна идти кратко и четко.
        3. Избегайте общих фраз. Углубляйтесь в практический смысл карт для жизненной ситуации пользователя.
        4. Ваш ответ должен быть на русском языке.
        5. Объем ответа: до 500 знаков.
        6. Сохраняйте мистическую, но строгую атмосферу Оракула.`,
                temperature: 0.8,
                topP: 0.9,
            }
        });

        const text = response.text;
        if (!text) throw new Error("Empty response from AI");

        return text.trim();
    } catch (error: any) {
        // Детальное логирование для отладки
        console.error("Oracle AI Error Details:", {
            message: error.message,
            stack: error.stack,
            status: error.status
        });

        // Для всех ошибок (неверный ключ, сеть, фильтры и т.д.) используем оффлайн-режим
        return generateOfflineInterpretation(spreadType, cards, true);
    }
};

const generateOfflineInterpretation = (spreadType: SpreadType, cards: TarotCard[], isError = false): string => {
    const intros = [
        "Туман скрывает детали, но древние знаки говорят следующее...",
        "Эфир шепчет сквозь века, раскрывая суть символов...",
        "Голос судьбы сегодня звучит через классические каноны..."
    ];

    const selectedIntro = intros[Math.floor(Math.random() * intros.length)];

    const readings = cards.map((card, idx) => {
        let posLabel = "";
        if (spreadType === SpreadType.THREE_CARD) {
            if (idx === 0) posLabel = "Тень прошлого: ";
            if (idx === 1) posLabel = "Свет настоящего: ";
            if (idx === 2) posLabel = "Путь грядущего: ";
        } else {
            posLabel = `Знак ${idx + 1}: `;
        }

        return `${posLabel}Карта «${card.name}» — это ${card.meaning.toLowerCase()}. ${card.description}`;
    }).join("\n\n");

    const footer = isError
        ? "\n\n(Шепот звезд прервался помехами, но мудрость Оракула неизменна.)"
        : "\n\n(Вы вошли в режим тишины. Трактовка основана на классических значениях.)";

    return `${selectedIntro}\n\n${readings}${footer}`;
};
