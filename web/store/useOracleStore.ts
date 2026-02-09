import { create } from 'zustand';
import { fetchOracleDeck } from '../services/cards';
import { interpretReading } from '../services/gemini';
import { fetchRecentHistory, saveHistoryItem } from '../services/history';
import { ReadingHistoryItem, SpreadType, TarotCard } from '../types';

type ViewState = 'home' | 'reading' | 'result' | 'history';

type CaptureEvent = (eventName: string, properties?: Record<string, unknown>) => void;

type StartReadingOptions = {
  showAlert: (message: string) => void;
  captureEvent?: CaptureEvent;
  onImpact?: () => void;
};

type RevealCardOptions = {
  captureEvent?: CaptureEvent;
  onImpact?: () => void;
};

type GenerateInterpretationOptions = {
  rawInitData?: string;
  devUserId?: string;
  captureEvent?: CaptureEvent;
  showAlert: (message: string) => void;
  onSelection?: () => void;
  onSuccess?: () => void;
};

type ToggleSoundOptions = {
  captureEvent?: CaptureEvent;
  onToggleHaptic?: () => void;
  playChime?: (short?: boolean) => void;
};

type ToastOptions = {
  onSuccess?: () => void;
};

type OracleState = {
  view: ViewState;
  question: string;
  birthDate1: string;
  birthDate2: string;
  selectedSpread: SpreadType;
  drawnCards: TarotCard[];
  revealedCount: number;
  interpretation: string;
  isLoading: boolean;
  history: ReadingHistoryItem[];
  selectedCardDetail: TarotCard | null;
  loadingMessage: string;
  toastMessage: string | null;
  soundEnabled: boolean;
  oracleDeck: TarotCard[] | null;
  isDeckLoading: boolean;
};

type OracleActions = {
  setView: (view: ViewState) => void;
  setQuestion: (value: string) => void;
  setBirthDate1: (value: string) => void;
  setBirthDate2: (value: string) => void;
  setSelectedSpread: (spread: SpreadType) => void;
  setSelectedCardDetail: (card: TarotCard | null) => void;
  setInterpretation: (value: string) => void;
  setLoadingMessage: (value: string) => void;
  advanceLoadingMessage: () => void;
  setToastMessage: (value: string | null) => void;
  loadLocalSettings: () => void;
  syncHistoryFromServer: (params: { initData?: string; userId?: string; limit?: number }) => Promise<void>;
  showToast: (message: string, options?: ToastOptions) => void;
  toggleSound: (options?: ToggleSoundOptions) => void;
  playMysticalChime: (short?: boolean) => void;
  ensureOracleDeck: () => Promise<TarotCard[]>;
  startReading: (options: StartReadingOptions) => Promise<void>;
  revealCard: (index: number, options?: RevealCardOptions) => void;
  generateInterpretation: (options: GenerateInterpretationOptions) => Promise<void>;
  openHistoryItem: (item: ReadingHistoryItem) => void;
};

const loadingMessages = [
  'Связь с эфиром...',
  'Шёпот звёзд становится громче...',
  'Астральные нити сплетаются в узор...',
  'Древние символы пробуждаются...',
  'Взгляд проникает сквозь пелену времени...',
  'Тени грядущего обретают форму...',
  'Свет истины пробивается сквозь туман...',
  'Зеркало судьбы отражает ответ...'
];

const getNextLoadingMessage = (current: string) => {
  const currentIndex = loadingMessages.indexOf(current);
  if (currentIndex === -1) return loadingMessages[0];
  return loadingMessages[(currentIndex + 1) % loadingMessages.length];
};

export const useOracleStore = create<OracleState & OracleActions>()((set, get) => ({
  view: 'home',
  question: '',
  birthDate1: '',
  birthDate2: '',
  selectedSpread: SpreadType.SINGLE,
  drawnCards: [],
  revealedCount: 0,
  interpretation: '',
  isLoading: false,
  history: [],
  selectedCardDetail: null,
  loadingMessage: loadingMessages[0],
  toastMessage: null,
  soundEnabled: true,
  oracleDeck: null,
  isDeckLoading: false,

  setView: (view) => {
    if (get().view === view) return;
    set({ view });
  },
  setQuestion: (value) => {
    if (get().question === value) return;
    set({ question: value });
  },
  setBirthDate1: (value) => {
    if (get().birthDate1 === value) return;
    set({ birthDate1: value });
  },
  setBirthDate2: (value) => {
    if (get().birthDate2 === value) return;
    set({ birthDate2: value });
  },
  setSelectedSpread: (spread) => {
    if (get().selectedSpread === spread) return;
    set({ selectedSpread: spread });
  },
  setSelectedCardDetail: (card) => {
    if (get().selectedCardDetail === card) return;
    set({ selectedCardDetail: card });
  },
  setInterpretation: (value) => {
    if (get().interpretation === value) return;
    set({ interpretation: value });
  },
  setLoadingMessage: (value) => {
    if (get().loadingMessage === value) return;
    set({ loadingMessage: value });
  },
  advanceLoadingMessage: () => {
    const current = get().loadingMessage;
    set({ loadingMessage: getNextLoadingMessage(current) });
  },
  setToastMessage: (value) => {
    if (get().toastMessage === value) return;
    set({ toastMessage: value });
  },

  loadLocalSettings: () => {
    try {
      const savedHistory = localStorage.getItem('oracle_history_v2');
      if (savedHistory) set({ history: JSON.parse(savedHistory) as ReadingHistoryItem[] });
      const savedSound = localStorage.getItem('oracle_sound_enabled');
      if (savedSound !== null) set({ soundEnabled: JSON.parse(savedSound) as boolean });
    } catch (error) {
      console.warn('LocalStorage access failed');
    }
  },

  syncHistoryFromServer: async ({ initData, userId, limit = 10 }) => {
    if (!initData && !userId) return;
    try {
      const items = await fetchRecentHistory({ initData, userId, limit });
      if (items.length === 0) return;
      set({ history: items });
      try {
        localStorage.setItem('oracle_history_v2', JSON.stringify(items));
      } catch (error) {
        console.warn('LocalStorage access failed');
      }
    } catch (error) {
      console.warn('History sync failed', error);
    }
  },

  showToast: (message, options) => {
    set({ toastMessage: message });
    if (options?.onSuccess) options.onSuccess();
    setTimeout(() => {
      const { toastMessage } = get();
      if (toastMessage === message) set({ toastMessage: null });
    }, 3000);
  },

  toggleSound: (options) => {
    const newState = !get().soundEnabled;
    set({ soundEnabled: newState });
    try {
      localStorage.setItem('oracle_sound_enabled', JSON.stringify(newState));
    } catch (error) {
      console.warn('LocalStorage access failed');
    }
    if (options?.captureEvent) options.captureEvent('sound_toggled', { enabled: newState });
    if (options?.onToggleHaptic) options.onToggleHaptic();
    if (newState) {
      if (options?.playChime) options.playChime(true);
      else get().playMysticalChime(true);
    }
  },

  playMysticalChime: (short = false) => {
    if (!get().soundEnabled) return;
    try {
      const AudioContext = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const frequencies = [277.18, 415.3, 622.25, 830.61];
      frequencies.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        osc.connect(gain);
        gain.connect(ctx.destination);
        const now = ctx.currentTime;
        const duration = short ? 1.5 : 4;
        const delay = i * 0.15;
        gain.gain.setValueAtTime(0, now + delay);
        gain.gain.linearRampToValueAtTime(short ? 0.03 : 0.05, now + delay + 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);
        osc.start(now + delay);
        osc.stop(now + delay + duration + 0.5);
      });
      setTimeout(() => ctx.close(), short ? 2000 : 5000);
    } catch (error) {
      console.error(error);
    }
  },

  ensureOracleDeck: async () => {
    const existing = get().oracleDeck;
    if (existing) return existing;
    set({ isDeckLoading: true });
    try {
      const deck = await fetchOracleDeck();
      set({ oracleDeck: deck });
      return deck;
    } finally {
      set({ isDeckLoading: false });
    }
  },

  startReading: async ({ showAlert, captureEvent, onImpact }) => {
    const { selectedSpread, birthDate1, birthDate2, question } = get();
    if (selectedSpread === SpreadType.COMPATIBILITY && (!birthDate1 || !birthDate2)) {
      showAlert('Укажите обе даты рождения.');
      return;
    }
    if (captureEvent) {
      captureEvent('reading_started', {
        spread: selectedSpread,
        question_present: Boolean(question.trim()),
        birth_date_1_present: Boolean(birthDate1),
        birth_date_2_present: Boolean(birthDate2)
      });
    }
    if (onImpact) onImpact();

    let cardCount = 3;
    if (selectedSpread === SpreadType.SINGLE) cardCount = 1;
    if (selectedSpread === SpreadType.WEEKLY) cardCount = 7;

    let deck: TarotCard[];
    try {
      deck = await get().ensureOracleDeck();
    } catch (error) {
      console.error('Cards load error:', error);
      showAlert('Не удалось загрузить карты. Проверьте подключение и попробуйте снова.');
      return;
    }

    const shuffled = [...deck].sort(() => 0.5 - Math.random());
    set({
      drawnCards: shuffled.slice(0, cardCount),
      revealedCount: 0,
      interpretation: '',
      selectedCardDetail: null,
      view: 'reading'
    });
  },

  revealCard: (index, options) => {
    const { revealedCount, drawnCards, selectedSpread } = get();
    if (index !== revealedCount) return;
    if (options?.onImpact) options.onImpact();
    if (options?.captureEvent) {
      options.captureEvent('card_revealed', {
        index,
        revealed_count: revealedCount + 1,
        total_cards: drawnCards.length,
        spread: selectedSpread
      });
    }
    set({ revealedCount: revealedCount + 1 });
  },

  generateInterpretation: async ({ rawInitData, devUserId, captureEvent, showAlert, onSelection, onSuccess }) => {
    const { selectedSpread, drawnCards, question, birthDate1, birthDate2, history } = get();
    set({ isLoading: true, view: 'result' });
    if (captureEvent) {
      captureEvent('interpretation_requested', {
        spread: selectedSpread,
        card_count: drawnCards.length
      });
    }
    if (onSelection) onSelection();

    let result: string;
    try {
      result = await interpretReading(
        question || 'Что мне нужно знать сегодня?',
        selectedSpread,
        drawnCards,
        { birthDate1, birthDate2 },
        rawInitData ?? undefined
      );
    } catch (error) {
      console.error('Interpretation error:', error);
      showAlert('Оракул молчит. Повторите попытку позже.');
      set({ isLoading: false, view: 'reading' });
      return;
    }

    const cleanedResult = result.replace(/[*#_`]/g, '').trim();
    set({ interpretation: cleanedResult });
    if (captureEvent) {
      captureEvent('interpretation_received', {
        spread: selectedSpread,
        card_count: drawnCards.length,
        length: cleanedResult.length
      });
    }
    get().playMysticalChime();

    const newItem: ReadingHistoryItem = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      question: question || 'Вопрос к Оракулу',
      spreadType: selectedSpread,
      cards: drawnCards,
      interpretation: cleanedResult
    };
    const updatedHistory = [newItem, ...history].slice(0, 15);
    set({ history: updatedHistory });
    try {
      localStorage.setItem('oracle_history_v2', JSON.stringify(updatedHistory));
    } catch (error) {
      console.warn('LocalStorage access failed');
    }

    if (rawInitData || devUserId) {
      saveHistoryItem({
        initData: rawInitData,
        userId: rawInitData ? undefined : devUserId,
        question: newItem.question,
        spreadType: newItem.spreadType,
        cards: newItem.cards,
        interpretation: newItem.interpretation
      }).catch((error) => {
        console.warn('History save failed', error);
      });
    }

    if (onSuccess) onSuccess();
    set({ isLoading: false });
  },

  openHistoryItem: (item) => {
    set({
      question: item.question,
      drawnCards: item.cards,
      interpretation: item.interpretation,
      selectedSpread: item.spreadType,
      selectedCardDetail: null,
      view: 'result'
    });
  }
}));

export { getNextLoadingMessage };
