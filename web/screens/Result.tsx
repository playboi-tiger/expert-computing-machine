import { AnimatePresence, motion } from 'framer-motion';
import React, { useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';
import TarotCardView from '../components/TarotCardView';
import { useOracleStore } from '../store/useOracleStore';
import { pageVariants } from './pageVariants';

type ResultScreenProps = {
  captureEvent?: (eventName: string, properties?: Record<string, unknown>) => void;
};

const ResultScreen: React.FC<ResultScreenProps> = ({ captureEvent }) => {
  const {
    question,
    selectedSpread,
    drawnCards,
    selectedCardDetail,
    interpretation,
    isLoading,
    loadingMessage,
    advanceLoadingMessage,
    setSelectedCardDetail,
    setView,
    showToast
  } = useOracleStore(useShallow((state) => ({
    question: state.question,
    selectedSpread: state.selectedSpread,
    drawnCards: state.drawnCards,
    selectedCardDetail: state.selectedCardDetail,
    interpretation: state.interpretation,
    isLoading: state.isLoading,
    loadingMessage: state.loadingMessage,
    advanceLoadingMessage: state.advanceLoadingMessage,
    setSelectedCardDetail: state.setSelectedCardDetail,
    setView: state.setView,
    showToast: state.showToast
  })));

  useEffect(() => {
    if (!isLoading) return;
    const interval = window.setInterval(() => {
      advanceLoadingMessage();
    }, 3000);
    return () => clearInterval(interval);
  }, [advanceLoadingMessage, isLoading]);

  const handleShare = () => {
    if (captureEvent) {
      captureEvent('share_clicked', {
        spread: selectedSpread,
        card_count: drawnCards.length
      });
    }
    const cardsText = drawnCards.map((card) => card.name).join(', ');
    const text = `🔮 Оракул Полной Луны\nРасклад: ${selectedSpread}\nВопрос: ${
      question || 'Карта дня'
    }\nКарты: ${cardsText}\n\nОтвет: ${interpretation}`;
    if (navigator.clipboard) {
      navigator.clipboard
        .writeText(text)
        .then(() => showToast('Пророчество скопировано'));
    } else {
      showToast('Ошибка копирования');
    }
  };

  return (
    <motion.div key="result" {...pageVariants} className="h-full flex flex-col pt-10 pb-8 px-6 overflow-hidden">
      <div className="flex justify-between items-center mb-6 shrink-0">
        <button
          onClick={() => setView('home')}
          className="flex items-center gap-2 text-amber-500/60 text-[10px] uppercase font-bold tracking-widest group"
        >
          <span className="group-hover:-translate-x-1 transition-transform">←</span> Назад
        </button>
        <button
          onClick={handleShare}
          className="flex items-center gap-2 text-amber-300 text-[10px] uppercase font-bold tracking-widest bg-amber-500/10 px-4 py-1.5 rounded-full border border-amber-500/20 active:scale-95 transition-all"
        >
          Поделиться ✧
        </button>
      </div>

      <div
        className={`flex justify-center gap-2 mb-6 items-end overflow-x-auto py-2 px-1 scroll-smooth shrink-0 ${
          drawnCards.length > 1 ? 'h-36' : 'h-48'
        }`}
      >
        {drawnCards.map((card, idx) => (
          <div
            key={idx}
            className={`transition-all duration-500 shrink-0 cursor-pointer ${
              drawnCards.length > 1 ? 'w-22 h-32' : 'w-32 h-48'
            } ${selectedCardDetail?.id === card.id ? 'scale-105 ring-1 ring-amber-400/30 rounded-2xl z-20' : 'opacity-80'}`}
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
              <motion.p
                key={loadingMessage}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="font-mystic text-amber-200 text-[10px] uppercase tracking-[0.2em] text-center px-6"
              >
                {loadingMessage}
              </motion.p>
            </AnimatePresence>
          </div>
        ) : (
          <div className="space-y-6 h-full">
            {selectedCardDetail ? (
              <motion.div
                key="detail"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-4"
              >
                <div className="flex justify-between items-center border-b border-amber-500/10 pb-2">
                  <h4 className="font-mystic text-sm text-amber-300 uppercase tracking-widest text-gold-glow">
                    {selectedCardDetail.name}
                  </h4>
                  <button
                    onClick={() => setSelectedCardDetail(null)}
                    className="text-[10px] text-amber-500/60 p-1"
                  >
                    ✕
                  </button>
                </div>
                <p className="text-[14px] text-amber-100/70 font-serif-italic italic leading-relaxed">
                  {selectedCardDetail.description}
                </p>
                <div className="bg-amber-950/20 p-3 rounded-xl">
                  <p className="text-[10px] text-amber-400/50 font-bold uppercase mb-1">Ключ:</p>
                  <p className="text-[13px] text-amber-200">{selectedCardDetail.meaning}</p>
                </div>
              </motion.div>
            ) : (
              <div className="space-y-5">
                <div className="text-center">
                  <p className="text-[11px] uppercase tracking-[0.3em] text-amber-500/40 mb-2">
                    Ваш запрос
                  </p>
                  <p className="text-base italic text-amber-200/90 font-serif-italic">
                    "{question || 'Карта дня'}"
                  </p>
                  <div className="w-12 h-px bg-amber-500/20 mx-auto mt-4"></div>
                </div>
                <div className="space-y-4">
                  {interpretation
                    .split('\n')
                    .filter((para) => para.trim())
                    .map((para, i) => (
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
  );
};

export default ResultScreen;
