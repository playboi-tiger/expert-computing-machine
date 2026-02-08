import { TarotCard, SpreadType } from "../types";

const API_URL = import.meta.env.VITE_API_URL;

export const interpretReading = async (
  question: string,
  spreadType: SpreadType,
  cards: TarotCard[],
  extraData?: { birthDate1?: string, birthDate2?: string },
  initData?: string
): Promise<string> => {
  if (!API_URL) {
    throw new Error("VITE_API_URL is required. Set it in .env.local for dev or Cloudflare Pages Variables/Secrets for deploys.");
  }
  try {
    const response = await fetch(`${API_URL}/predict`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        question,
        spreadType,
        cards,
        extraData,
        initData
      }),
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    if (data.error) {
      throw new Error(data.error);
    }

    return data.prediction;
  } catch (error: any) {
    console.error("Oracle API Error:", error);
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