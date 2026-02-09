import { AnimatePresence, motion } from 'framer-motion';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { usePostHog } from '@posthog/react';
import {
  backButton,
  hapticFeedbackImpactOccurred,
  hapticFeedbackNotificationOccurred,
  hapticFeedbackSelectionChanged,
  miniApp,
  mountThemeParamsSync,
  showPopup,
  themeParamsState,
  useLaunchParams,
  useRawInitData,
  useSignal,
  viewport
} from '@telegram-apps/sdk-react';
import TarotCardView from './components/TarotCardView';
import { fetchOracleDeck } from './services/cards';
import { interpretReading } from './services/gemini';
import { fetchRecentHistory, saveHistoryItem } from './services/history';
import { ReadingHistoryItem, SpreadType, TarotCard } from './types';

const App: React.FC = () => {
  const posthog = usePostHog();
  const [view, setView] = useState<'home' | 'reading' | 'result' | 'history'>('home');
  const [question, setQuestion] = useState('');
  const [birthDate1, setBirthDate1] = useState('');
  const [birthDate2, setBirthDate2] = useState('');
  const [selectedSpread, setSelectedSpread] = useState<SpreadType>(SpreadType.SINGLE);
  const [drawnCards, setDrawnCards] = useState<TarotCard[]>([]);
  const [revealedCount, setRevealedCount] = useState(0);
  const [interpretation, setInterpretation] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [history, setHistory] = useState<ReadingHistoryItem[]>([]);
  const [selectedCardDetail, setSelectedCardDetail] = useState<TarotCard | null>(null);
  const [loadingMessage, setLoadingMessage] = useState('Связь с эфиром...');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [oracleDeck, setOracleDeck] = useState<TarotCard[] | null>(null);
  const [isDeckLoading, setIsDeckLoading] = useState(false);
  const devUserId = useMemo(() => {
    try {
      const existing = localStorage.getItem('oracle_dev_user_id');
      if (existing) return existing;
      const created = crypto.randomUUID();
      localStorage.setItem('oracle_dev_user_id', created);
      return created;
    } catch (error) {
      return 'dev';
    }
  }, []);
  let launchParams: ReturnType<typeof useLaunchParams> | undefined;
  try {
    launchParams = useLaunchParams(true);
  } catch (error) {
    launchParams = undefined;
  }
  let rawInitData: string | undefined;
  try {
    rawInitData = useRawInitData() ?? undefined;
  } catch (error) {
    rawInitData = undefined;
  }
  const themeParams = useSignal(themeParamsState);
  const safeAreaInsets = useSignal(viewport.safeAreaInsets);
  const user = useMemo(() => launchParams?.initData?.user, [launchParams]);
  const userName = user?.firstName ?? (user as { first_name?: string } | undefined)?.first_name;

  const captureEvent = useCallback(
    (eventName: string, properties?: Record<string, unknown>) => {
      if (!posthog) return;
      posthog.capture(eventName, properties);
    },
    [posthog]
  );

  const loadingMessages = [
    "Шёпот звёзд становится громче...",
    "Астральные нити сплетаются в узор...",
    "Древние символы пробуждаются...",
    "Взгляд проникает сквозь пелену времени...",
    "Тени грядущего обретают форму...",
    "Свет истины пробивается сквозь туман...",
    "Зеркало судьбы отражает ответ..."
  ];

  useEffect(() => {
    const setupTelegram = async () => {
      if (miniApp.mountSync.isAvailable()) miniApp.mountSync();
      if (miniApp.bindCssVars.isAvailable()) miniApp.bindCssVars();
      if (miniApp.setBackgroundColor.isAvailable()) {
        miniApp.setBackgroundColor('bg_color');
      }
      if (miniApp.setHeaderColor.isAvailable()) {
        miniApp.setHeaderColor('bg_color');
      }
      if (miniApp.ready.isAvailable()) miniApp.ready();

      if (mountThemeParamsSync.isAvailable()) mountThemeParamsSync();
      if (viewport.mount.isAvailable() && !viewport.isMounted()) {
        await viewport.mount();
      }
      if (viewport.expand.isAvailable()) {
        await viewport.expand();
      }
      if (viewport.bindCssVars.isAvailable()) viewport.bindCssVars();
    };

    void setupTelegram();

    try {
      const savedHistory = localStorage.getItem('oracle_history_v2');
      if (savedHistory) setHistory(JSON.parse(savedHistory));
      const savedSound = localStorage.getItem('oracle_sound_enabled');
      if (savedSound !== null) setSoundEnabled(JSON.parse(savedSound));
    } catch (e) {
      console.warn("LocalStorage access failed");
    }
  }, []);

  useEffect(() => {
    if (!rawInitData && !devUserId) return;
    let isActive = true;
    fetchRecentHistory({
      initData: rawInitData,
      userId: rawInitData ? undefined : devUserId,
      limit: 10
    })
      .then((items) => {
        if (!isActive || items.length === 0) return;
        setHistory(items);
        try {
          localStorage.setItem('oracle_history_v2', JSON.stringify(items));
        } catch (e) {
          console.warn('LocalStorage access failed');
        }
      })
      .catch((error) => {
        console.warn('History sync failed', error);
      });
    return () => {
      isActive = false;
    };
  }, [rawInitData]);

  useEffect(() => {
    const root = document.documentElement;
    if (themeParams?.bg_color) root.style.setProperty('--tg-bg-color', themeParams.bg_color);
    if (themeParams?.text_color) root.style.setProperty('--tg-text-color', themeParams.text_color);
  }, [themeParams]);

  useEffect(() => {
    if (!safeAreaInsets) return;
    const root = document.documentElement;
    root.style.setProperty('--tg-safe-area-top', `${Math.max(0, safeAreaInsets.top ?? 0)}px`);
    root.style.setProperty('--tg-safe-area-right', `${Math.max(0, safeAreaInsets.right ?? 0)}px`);
    root.style.setProperty('--tg-safe-area-bottom', `${Math.max(0, safeAreaInsets.bottom ?? 0)}px`);
    root.style.setProperty('--tg-safe-area-left', `${Math.max(0, safeAreaInsets.left ?? 0)}px`);
  }, [safeAreaInsets]);

  useEffect(() => {
    if (!posthog || !user?.id) return;
    posthog.identify(String(user.id));
  }, [posthog, user?.id]);

  useEffect(() => {
    captureEvent('view_changed', { view });
  }, [captureEvent, view]);

  useEffect(() => {
    captureEvent('spread_selected', { spread: selectedSpread });
  }, [captureEvent, selectedSpread]);

  useEffect(() => {
    if (backButton.mount.isAvailable()) backButton.mount();
  }, []);

  useEffect(() => {
    const handleBack = () => setView('home');
    if (view !== 'home') {
      if (backButton.show.isAvailable()) backButton.show();
      if (backButton.onClick.isAvailable()) backButton.onClick(handleBack);
    } else {
      if (backButton.hide.isAvailable()) backButton.hide();
    }
    return () => {
      if (backButton.offClick.isAvailable()) backButton.offClick(handleBack);
    };
  }, [view]);

  useEffect(() => {
    let interval: number;
    if (isLoading) {
      let i = 0;
      interval = window.setInterval(() => {
        i = (i + 1) % loadingMessages.length;
        setLoadingMessage(loadingMessages[i]);
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  const showTelegramAlert = useCallback((message: string) => {
    if (showPopup.isAvailable()) {
      showPopup({ message, buttons: [{ type: 'ok' }] });
    } else {
      window.alert(message);
    }
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (hapticFeedbackNotificationOccurred.isAvailable()) {
      hapticFeedbackNotificationOccurred('success');
    }
    setTimeout(() => setToastMessage(null), 3000);
  };

  const toggleSound = () => {
    const newState = !soundEnabled;
    setSoundEnabled(newState);
    localStorage.setItem('oracle_sound_enabled', JSON.stringify(newState));
    captureEvent('sound_toggled', { enabled: newState });
    if (hapticFeedbackSelectionChanged.isAvailable()) {
      hapticFeedbackSelectionChanged();
    }
    if (newState) playMysticalChime(true);
  };

  const playMysticalChime = (short = false) => {
    if (!soundEnabled) return;
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const frequencies = [277.18, 415.30, 622.25, 830.61]; 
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
    } catch (e) { console.error(e); }
  };

  const ensureOracleDeck = useCallback(async () => {
    if (oracleDeck) return oracleDeck;
    setIsDeckLoading(true);
    try {
      const deck = await fetchOracleDeck();
      setOracleDeck(deck);
      return deck;
    } finally {
      setIsDeckLoading(false);
    }
  }, [oracleDeck]);

  const handleStartReading = async () => {
    if (selectedSpread === SpreadType.COMPATIBILITY && (!birthDate1 || !birthDate2)) {
      showTelegramAlert("Укажите обе даты рождения.");
      return;
    }
    captureEvent('reading_started', {
      spread: selectedSpread,
      question_present: Boolean(question.trim()),
      birth_date_1_present: Boolean(birthDate1),
      birth_date_2_present: Boolean(birthDate2),
    });
    if (hapticFeedbackImpactOccurred.isAvailable()) {
      hapticFeedbackImpactOccurred('medium');
    }
    
    let cardCount = 3; // Default
    if (selectedSpread === SpreadType.SINGLE) cardCount = 1;
    if (selectedSpread === SpreadType.WEEKLY) cardCount = 7;

    let deck: TarotCard[];
    try {
      deck = await ensureOracleDeck();
    } catch (error) {
      console.error('Cards load error:', error);
      showTelegramAlert('Не удалось загрузить карты. Проверьте подключение и попробуйте снова.');
      return;
    }

    const shuffled = [...deck].sort(() => 0.5 - Math.random());
    setDrawnCards(shuffled.slice(0, cardCount));
    setRevealedCount(0);
    setInterpretation('');
    setSelectedCardDetail(null);
    setView('reading');
  };

  const handleReveal = (index: number) => {
    if (index === revealedCount) {
      if (hapticFeedbackImpactOccurred.isAvailable()) {
        hapticFeedbackImpactOccurred('light');
      }
      captureEvent('card_revealed', {
        index,
        revealed_count: revealedCount + 1,
        total_cards: drawnCards.length,
        spread: selectedSpread,
      });
      setRevealedCount(prev => prev + 1);
    }
  };

  const handleShare = () => {
    captureEvent('share_clicked', {
      spread: selectedSpread,
      card_count: drawnCards.length,
    });
    const spreadName = selectedSpread;
    const cardsText = drawnCards.map(c => c.name).join(', ');
    const text = `🔮 Оракул Полной Луны\nРасклад: ${spreadName}\nВопрос: ${question || "Карта дня"}\nКарты: ${cardsText}\n\nОтвет: ${interpretation}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => showToast("Пророчество скопировано"));
    } else {
      showToast("Ошибка копирования");
    }
  };

  const generateInterpretation = async () => {
    setIsLoading(true);
    setView('result');
    captureEvent('interpretation_requested', {
      spread: selectedSpread,
      card_count: drawnCards.length,
    });
    if (hapticFeedbackSelectionChanged.isAvailable()) {
      hapticFeedbackSelectionChanged();
    }
    
    let result: string;
    try {
      result = await interpretReading(
        question || "Что мне нужно знать сегодня?",
        selectedSpread,
        drawnCards,
        { birthDate1, birthDate2 },
        rawInitData ?? undefined
      );
    } catch (error) {
      console.error('Interpretation error:', error);
      showTelegramAlert('Оракул молчит. Повторите попытку позже.');
      setIsLoading(false);
      setView('reading');
      return;
    }
    const cleanedResult = result.replace(/[*#_`]/g, '').trim();
    setInterpretation(cleanedResult);
    captureEvent('interpretation_received', {
      spread: selectedSpread,
      card_count: drawnCards.length,
      length: cleanedResult.length,
    });
    playMysticalChime();
    
    const newItem: ReadingHistoryItem = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      question: question || "Вопрос к Оракулу",
      spreadType: selectedSpread,
      cards: drawnCards,
      interpretation: cleanedResult
    };
    const updatedHistory = [newItem, ...history].slice(0, 15);
    setHistory(updatedHistory);
    localStorage.setItem('oracle_history_v2', JSON.stringify(updatedHistory));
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
    if (hapticFeedbackNotificationOccurred.isAvailable()) {
      hapticFeedbackNotificationOccurred('success');
    }
    
    setIsLoading(false);
  };

  const pageVariants = {
    initial: { opacity: 0, scale: 0.97, filter: 'blur(5px)' },
    animate: { opacity: 1, scale: 1, filter: 'blur(0px)' },
    exit: { opacity: 0, scale: 1.03, filter: 'blur(5px)' },
    transition: { type: 'spring', stiffness: 100, damping: 20 }
  };

  return (
    <div
      className="max-w-md mx-auto h-[100dvh] overflow-hidden relative flex flex-col bg-stone-950"
      style={{
        paddingTop: 'var(--tg-safe-area-top, 0px)',
        paddingRight: 'var(--tg-safe-area-right, 0px)',
        paddingBottom: 'var(--tg-safe-area-bottom, 0px)',
        paddingLeft: 'var(--tg-safe-area-left, 0px)',
      }}
    >
      
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 20, opacity: 1 }}
            exit={{ y: -50, opacity: 0 }}
            className="fixed top-0 left-0 right-0 z-[100] flex justify-center pointer-events-none"
          >
            <div className="px-6 py-2.5 rounded-full bg-amber-500/90 text-black text-[10px] font-bold uppercase tracking-widest shadow-2xl backdrop-blur-md border border-amber-300/30">
              {toastMessage}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {view === 'home' && (
          <motion.div 
            key="home"
            {...pageVariants}
            className="flex-grow flex flex-col items-center justify-center px-6 text-center py-8 relative overflow-y-auto custom-scroll"
          >
            <motion.button 
              whileTap={{ scale: 0.9 }}
              onClick={toggleSound}
              className={`absolute top-4 right-4 z-50 p-3 rounded-full border transition-colors duration-300 ${soundEnabled ? 'bg-amber-950/20 border-amber-500/30 text-amber-300' : 'bg-transparent border-white/5 text-gray-600'}`}
            >
               {soundEnabled ? (
                 <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
               ) : (
                 <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>
               )}
            </motion.button>

            <motion.div className="mb-10">
              <h1 className="text-4xl font-bold font-mystic text-amber-200 text-gold-glow leading-tight tracking-[0.1em] uppercase">Оракул Полной Луны</h1>
              <div className="flex items-center justify-center gap-3 my-2">
                 <div className="h-px w-8 bg-gradient-to-r from-transparent to-amber-500/40"></div>
                 <p className="text-amber-400/50 tracking-[0.3em] uppercase text-[9px] font-bold">Конспект Гадалки</p>
                 <div className="h-px w-8 bg-gradient-to-l from-transparent to-amber-500/40"></div>
              </div>
              {userName && (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-amber-200/50 text-[10px] uppercase tracking-[0.3em] mt-3 font-mystic">
                  Приветствую, {userName}
                </motion.p>
              )}
            </motion.div>

            <div className="w-full space-y-5">
              <div className="glass-panel p-5 rounded-[2rem]">
                {selectedSpread === SpreadType.COMPATIBILITY ? (
                  <div className="space-y-4 py-2">
                    <p className="text-[9px] uppercase tracking-widest text-amber-400/40 mb-2">Введите даты рождения</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[7px] uppercase tracking-[0.2em] text-amber-500/60 ml-2 text-left">Первый</label>
                        <input type="date" value={birthDate1} onChange={(e) => setBirthDate1(e.target.value)} className="bg-amber-950/20 border border-amber-500/20 rounded-xl px-3 py-3 text-xs text-amber-100 focus:outline-none focus:border-amber-400/40 w-full" />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[7px] uppercase tracking-[0.2em] text-amber-500/60 ml-2 text-left">Второй</label>
                        <input type="date" value={birthDate2} onChange={(e) => setBirthDate2(e.target.value)} className="bg-amber-950/20 border border-amber-500/20 rounded-xl px-3 py-3 text-xs text-amber-100 focus:outline-none focus:border-amber-400/40 w-full" />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="relative">
                    <textarea
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      placeholder="О чем прошепчет Судьба?.."
                      className="w-full bg-transparent border-none text-amber-100 text-lg placeholder:text-amber-900/40 focus:outline-none h-24 resize-none font-light italic text-center custom-scroll"
                    />
                    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-px bg-amber-500/10"></div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-4 gap-2.5">
                {[
                  { type: SpreadType.SINGLE, label: 'Свет', icon: '✧' },
                  { type: SpreadType.THREE_CARD, label: 'Три Луны', icon: '…' },
                  { type: SpreadType.SHADOW_SELF, label: 'Тень', icon: '🌘' },
                  { type: SpreadType.WEEKLY, label: 'Цикл', icon: '◯' },
                  { type: SpreadType.RELATIONSHIP, label: 'Двое', icon: '⚭' },
                  { type: SpreadType.COMPATIBILITY, label: 'Союз', icon: '♡' },
                  { type: SpreadType.BOOMERANG, label: 'Бумеранг', icon: '⟲' },
                  { type: SpreadType.EX_STATE, label: 'Бывшая', icon: '♡̷' },
                ].map(spread => (
                  <motion.button
                    key={spread.type}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setSelectedSpread(spread.type)}
                    className={`relative flex flex-col items-center justify-center py-3 rounded-2xl border transition-all duration-300 text-center ${selectedSpread === spread.type 
                      ? 'bg-amber-600/10 border-amber-400/40 text-amber-100 shadow-[0_0_20px_rgba(245,185,64,0.15)]'
                      : 'bg-amber-500/5 border-amber-500/10 text-amber-300/60 hover:bg-amber-500/10 hover:text-amber-200'}`}
                  >
                    <AnimatePresence>
                    {selectedSpread === spread.type && (
                      <motion.div 
                        layoutId="selected-spread-glow"
                        className="absolute inset-0 rounded-2xl bg-amber-400/10 [filter:blur(10px)]"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                      ></motion.div>
                    )}
                    </AnimatePresence>
                    <span className="text-lg mb-1 opacity-80">{spread.icon}</span>
                    <span className="text-[8px] font-bold uppercase tracking-[0.1em] leading-tight">{spread.label}</span>
                  </motion.button>
                ))}
              </div>

              <motion.button
                whileTap={{ scale: 0.98 }}
                onClick={handleStartReading}
                disabled={isDeckLoading}
                className={`w-full py-5 rounded-[2rem] font-mystic text-base font-bold bg-gradient-to-r from-amber-500 to-orange-700 text-black shadow-2xl border-t border-amber-300/30 tracking-[0.1em] uppercase overflow-hidden relative shimmer-btn ${isDeckLoading ? 'opacity-60 cursor-not-allowed' : ''}`}
              >
                {isDeckLoading ? 'Загрузка карт...' : 'Войти в поток'}
              </motion.button>

              <button onClick={() => setView('history')} className="text-amber-500/30 text-[10px] uppercase tracking-[0.3em] hover:text-amber-500/60 transition-colors">Архив пророчеств</button>
            </div>
          </motion.div>
        )}

        {view === 'reading' && (
          <motion.div key="reading" {...pageVariants} className="flex-grow flex flex-col items-center justify-center p-6 text-center w-full overflow-y-auto custom-scroll">
            <div className="flex flex-col items-center w-full my-auto">
                <h2 className="text-2xl font-mystic mb-2 text-amber-300 uppercase tracking-[0.2em] text-gold-glow">{selectedSpread}</h2>
                <p className="text-amber-500/40 text-[9px] uppercase tracking-[0.4em] mb-8">Коснитесь карт для откровения</p>
                
                <div className="flex flex-wrap justify-center gap-4 mb-8 px-2 w-full">
                  {drawnCards.map((card, idx) => (
                    <TarotCardView key={idx} card={card} isRevealed={idx < revealedCount} onReveal={() => handleReveal(idx)} delay={idx * 0.1} />
                  ))}
                </div>

                <div className="h-16 w-full flex items-center justify-center">
                    <AnimatePresence>
                      {revealedCount === drawnCards.length && (
                        <motion.button
                          key="interpret-btn"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={generateInterpretation}
                          className="w-full max-w-xs py-5 rounded-[2.5rem] font-mystic text-sm uppercase tracking-widest text-amber-100 border border-amber-400/40 bg-amber-900/15 shadow-[0_0_40px_rgba(245,185,64,0.2)]"
                        >
                          Слушать Оракула
                        </motion.button>
                      )}
                    </AnimatePresence>
                </div>
            </div>
          </motion.div>
        )}

        {view === 'result' && (
          <motion.div key="result" {...pageVariants} className="h-full flex flex-col pt-10 pb-8 px-6 overflow-hidden">
            <div className="flex justify-between items-center mb-6 shrink-0">
              <button onClick={() => setView('home')} className="flex items-center gap-2 text-amber-500/60 text-[10px] uppercase font-bold tracking-widest group">
                <span className="group-hover:-translate-x-1 transition-transform">←</span> Назад
              </button>
              <button onClick={handleShare} className="flex items-center gap-2 text-amber-300 text-[10px] uppercase font-bold tracking-widest bg-amber-500/10 px-4 py-1.5 rounded-full border border-amber-500/20 active:scale-95 transition-all">
                Поделиться ✧
              </button>
            </div>

            <div className={`flex justify-center gap-2 mb-6 items-end overflow-x-auto py-2 px-1 scroll-smooth shrink-0 ${drawnCards.length > 1 ? 'h-36' : 'h-48'}`}>
              {drawnCards.map((card, idx) => (
                <div 
                  key={idx} 
                  className={`transition-all duration-500 shrink-0 cursor-pointer ${drawnCards.length > 1 ? 'w-22 h-32' : 'w-32 h-48'} ${selectedCardDetail?.id === card.id ? 'scale-105 ring-1 ring-amber-400/30 rounded-2xl z-20' : 'opacity-80'}`}
                  onClick={() => setSelectedCardDetail(card)}
                >
                  <TarotCardView card={card} isRevealed={true} className="w-full h-full" />
                </div>
              ))}
            </div>

            <div className="glass-panel p-6 rounded-[2.5rem] flex-grow overflow-y-auto custom-scroll mb-6 relative">
              {isLoading ? (
                <div className="h-full flex flex-col items-center justify-center">
                  <div className="relative mb-10 w-28 h-28">
                    <motion.div 
                      className="absolute inset-0 rounded-full border-2 border-amber-300/30"
                      animate={{ rotate: 360, scale: [1, 0.8, 1] }}
                      transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                    />
                     <motion.div 
                      className="absolute inset-2 rounded-full border-t-2 border-t-amber-400"
                      animate={{ rotate: -360 }}
                      transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center font-mystic text-2xl text-amber-200 text-gold-glow">
                      ∞
                    </div>
                  </div>
                  <AnimatePresence mode="wait">
                    <motion.p key={loadingMessage} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="font-mystic text-amber-200 text-[10px] uppercase tracking-[0.2em] text-center px-6">
                      {loadingMessage}
                    </motion.p>
                  </AnimatePresence>
                </div>
              ) : (
                <div className="space-y-6 h-full">
                  {selectedCardDetail ? (
                    <motion.div key="detail" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
                      <div className="flex justify-between items-center border-b border-amber-500/10 pb-2">
                        <h4 className="font-mystic text-sm text-amber-300 uppercase tracking-widest text-gold-glow">{selectedCardDetail.name}</h4>
                        <button onClick={() => setSelectedCardDetail(null)} className="text-[10px] text-amber-500/60 p-1">✕</button>
                      </div>
                      <p className="text-[14px] text-amber-100/70 font-serif-italic italic leading-relaxed">{selectedCardDetail.description}</p>
                      <div className="bg-amber-950/20 p-3 rounded-xl">
                        <p className="text-[10px] text-amber-400/50 font-bold uppercase mb-1">Ключ:</p>
                        <p className="text-[13px] text-amber-200">{selectedCardDetail.meaning}</p>
                      </div>
                    </motion.div>
                  ) : (
                    <div className="space-y-5">
                      <div className="text-center">
                         <p className="text-[11px] uppercase tracking-[0.3em] text-amber-500/40 mb-2">Ваш запрос</p>
                         <p className="text-base italic text-amber-200/90 font-serif-italic">"{question || "Карта дня"}"</p>
                         <div className="w-12 h-px bg-amber-500/20 mx-auto mt-4"></div>
                      </div>
                      <div className="space-y-4">
                        {interpretation.split('\n').filter(p => p.trim()).map((para, i) => (
                          <p key={i} className="text-amber-100/90 text-[16px] leading-relaxed font-light">
                            {para}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <motion.button
              whileTap={{ scale: 0.98 }}
              onClick={() => setView('home')}
              className="w-full py-4 rounded-[1.5rem] bg-amber-950/20 border border-amber-500/20 text-amber-400 font-mystic text-[10px] uppercase tracking-[0.3em] shrink-0"
            >
              Новое предсказание
            </motion.button>
          </motion.div>
        )}

        {view === 'history' && (
          <motion.div key="history" {...pageVariants} className="h-full flex flex-col pt-12 pb-8 px-6 overflow-hidden">
            <div className="flex justify-between items-center mb-10 shrink-0">
              <button onClick={() => setView('home')} className="text-amber-500/60 text-[10px] uppercase font-bold tracking-widest">← Домой</button>
              <h2 className="font-mystic text-amber-300 uppercase tracking-[0.2em] text-lg text-gold-glow">Хроники</h2>
              <div className="w-12"></div>
            </div>
            {history.length === 0 ? (
              <div className="flex-grow flex flex-col items-center justify-center opacity-30">
                 <p className="text-[10px] uppercase tracking-widest font-mystic">Пустота...</p>
              </div>
            ) : (
              <div className="space-y-4 overflow-y-auto custom-scroll flex-grow pb-10">
                {history.map((item) => (
                  <motion.div key={item.id} onClick={() => { setQuestion(item.question); setDrawnCards(item.cards); setInterpretation(item.interpretation); setSelectedSpread(item.spreadType); setView('result'); }} className="glass-panel p-5 rounded-[1.8rem] border-amber-500/5 cursor-pointer active:scale-[0.98] transition-all">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-[10px] text-amber-500/40 uppercase font-bold tracking-widest">{item.spreadType}</span>
                      <span className="text-[10px] text-amber-500/30">{new Date(item.timestamp).toLocaleDateString()}</span>
                    </div>
                    <p className="text-[14px] text-amber-200 font-medium line-clamp-1 italic">"{item.question}"</p>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};


export default App;