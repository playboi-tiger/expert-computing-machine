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
    throw error;
  }
};