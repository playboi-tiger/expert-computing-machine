import { AnimatePresence, motion } from 'framer-motion';
import React from 'react';
import {
  hapticFeedbackImpactOccurred,
  hapticFeedbackSelectionChanged
} from '@telegram-apps/sdk-react';
import { useShallow } from 'zustand/react/shallow';
import { SpreadType } from '../types';
import { useOracleStore } from '../store/useOracleStore';
import { pageVariants } from './pageVariants';

type HomeScreenProps = {
  userName?: string;
  captureEvent?: (eventName: string, properties?: Record<string, unknown>) => void;
  showAlert: (message: string) => void;
};

const HomeScreen: React.FC<HomeScreenProps> = ({ userName, captureEvent, showAlert }) => {
  const {
    question,
    birthDate1,
    birthDate2,
    selectedSpread,
    soundEnabled,
    isDeckLoading,
    setQuestion,
    setBirthDate1,
    setBirthDate2,
    setSelectedSpread,
    setView,
    toggleSound,
    startReading
  } = useOracleStore(useShallow((state) => ({
    question: state.question,
    birthDate1: state.birthDate1,
    birthDate2: state.birthDate2,
    selectedSpread: state.selectedSpread,
    soundEnabled: state.soundEnabled,
    isDeckLoading: state.isDeckLoading,
    setQuestion: state.setQuestion,
    setBirthDate1: state.setBirthDate1,
    setBirthDate2: state.setBirthDate2,
    setSelectedSpread: state.setSelectedSpread,
    setView: state.setView,
    toggleSound: state.toggleSound,
    startReading: state.startReading
  })));

  const handleToggleSound = () => {
    toggleSound({
      captureEvent,
      onToggleHaptic: () => {
        if (hapticFeedbackSelectionChanged.isAvailable()) {
          hapticFeedbackSelectionChanged();
        }
      }
    });
  };

  const handleStartReading = () => {
    startReading({
      showAlert,
      captureEvent,
      onImpact: () => {
        if (hapticFeedbackImpactOccurred.isAvailable()) {
          hapticFeedbackImpactOccurred('medium');
        }
      }
    });
  };

  return (
    <motion.div
      key="home"
      {...pageVariants}
      className="flex-grow flex flex-col items-center justify-center px-6 text-center py-8 relative overflow-y-auto custom-scroll"
    >
      <motion.button
        whileTap={{ scale: 0.9 }}
        onClick={handleToggleSound}
        className={`absolute top-4 right-4 z-50 p-3 rounded-full border transition-colors duration-300 ${
          soundEnabled
            ? 'bg-amber-950/20 border-amber-500/30 text-amber-300'
            : 'bg-transparent border-white/5 text-gray-600'
        }`}
      >
        {soundEnabled ? (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
          </svg>
        ) : (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
            <line x1="23" y1="9" x2="17" y2="15"></line>
            <line x1="17" y1="9" x2="23" y2="15"></line>
          </svg>
        )}
      </motion.button>

      <motion.div className="mb-10">
        <h1 className="text-4xl font-bold font-mystic text-amber-200 text-gold-glow leading-tight tracking-[0.1em] uppercase">
          Оракул Полной Луны
        </h1>
        <div className="flex items-center justify-center gap-3 my-2">
          <div className="h-px w-8 bg-gradient-to-r from-transparent to-amber-500/40"></div>
          <p className="text-amber-400/50 tracking-[0.3em] uppercase text-[9px] font-bold">
            Конспект Гадалки
          </p>
          <div className="h-px w-8 bg-gradient-to-l from-transparent to-amber-500/40"></div>
        </div>
        {userName && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-amber-200/50 text-[10px] uppercase tracking-[0.3em] mt-3 font-mystic"
          >
            Приветствую, {userName}
          </motion.p>
        )}
      </motion.div>

      <div className="w-full space-y-5">
        <div className="glass-panel p-5 rounded-[2rem]">
          {selectedSpread === SpreadType.COMPATIBILITY ? (
            <div className="space-y-4 py-2">
              <p className="text-[9px] uppercase tracking-widest text-amber-400/40 mb-2">
                Введите даты рождения
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[7px] uppercase tracking-[0.2em] text-amber-500/60 ml-2 text-left">
                    Первый
                  </label>
                  <input
                    type="date"
                    value={birthDate1}
                    onChange={(e) => setBirthDate1(e.target.value)}
                    className="bg-amber-950/20 border border-amber-500/20 rounded-xl px-3 py-3 text-xs text-amber-100 focus:outline-none focus:border-amber-400/40 w-full"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[7px] uppercase tracking-[0.2em] text-amber-500/60 ml-2 text-left">
                    Второй
                  </label>
                  <input
                    type="date"
                    value={birthDate2}
                    onChange={(e) => setBirthDate2(e.target.value)}
                    className="bg-amber-950/20 border border-amber-500/20 rounded-xl px-3 py-3 text-xs text-amber-100 focus:outline-none focus:border-amber-400/40 w-full"
                  />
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
            { type: SpreadType.EX_STATE, label: 'Бывшая', icon: '♡̷' }
          ].map((spread) => (
            <motion.button
              key={spread.type}
              whileTap={{ scale: 0.95 }}
              onClick={() => setSelectedSpread(spread.type)}
              className={`relative flex flex-col items-center justify-center py-3 rounded-2xl border transition-all duration-300 text-center ${
                selectedSpread === spread.type
                  ? 'bg-amber-600/10 border-amber-400/40 text-amber-100 shadow-[0_0_20px_rgba(245,185,64,0.15)]'
                  : 'bg-amber-500/5 border-amber-500/10 text-amber-300/60 hover:bg-amber-500/10 hover:text-amber-200'
              }`}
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
              <span className="text-[8px] font-bold uppercase tracking-[0.1em] leading-tight">
                {spread.label}
              </span>
            </motion.button>
          ))}
        </div>

        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={handleStartReading}
          disabled={isDeckLoading}
          className={`w-full py-5 rounded-[2rem] font-mystic text-base font-bold bg-gradient-to-r from-amber-500 to-orange-700 text-black shadow-2xl border-t border-amber-300/30 tracking-[0.1em] uppercase overflow-hidden relative shimmer-btn ${
            isDeckLoading ? 'opacity-60 cursor-not-allowed' : ''
          }`}
        >
          {isDeckLoading ? 'Загрузка карт...' : 'Войти в поток'}
        </motion.button>

        <button
          onClick={() => setView('history')}
          className="text-amber-500/30 text-[10px] uppercase tracking-[0.3em] hover:text-amber-500/60 transition-colors"
        >
          Архив пророчеств
        </button>
      </div>
    </motion.div>
  );
};

export default HomeScreen;
