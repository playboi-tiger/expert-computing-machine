import { AnimatePresence, motion } from 'framer-motion';
import React from 'react';
import {
  hapticFeedbackImpactOccurred,
  hapticFeedbackSelectionChanged,
  hapticFeedbackNotificationOccurred
} from '@telegram-apps/sdk-react';
import { useShallow } from 'zustand/react/shallow';
import TarotCardView from '../components/TarotCardView';
import { useOracleStore } from '../store/useOracleStore';
import { pageVariants } from './pageVariants';

type ReadingScreenProps = {
  captureEvent?: (eventName: string, properties?: Record<string, unknown>) => void;
  showAlert: (message: string) => void;
  rawInitData?: string;
  devUserId?: string;
};

const ReadingScreen: React.FC<ReadingScreenProps> = ({
  captureEvent,
  showAlert,
  rawInitData,
  devUserId
}) => {
  const { drawnCards, revealedCount, selectedSpread, revealCard, generateInterpretation } =
    useOracleStore(useShallow((state) => ({
      drawnCards: state.drawnCards,
      revealedCount: state.revealedCount,
      selectedSpread: state.selectedSpread,
      revealCard: state.revealCard,
      generateInterpretation: state.generateInterpretation
    })));

  const handleReveal = (index: number) => {
    revealCard(index, {
      captureEvent,
      onImpact: () => {
        if (hapticFeedbackImpactOccurred.isAvailable()) {
          hapticFeedbackImpactOccurred('light');
        }
      }
    });
  };

  const handleInterpretation = () => {
    generateInterpretation({
      rawInitData,
      devUserId,
      captureEvent,
      showAlert,
      onSelection: () => {
        if (hapticFeedbackSelectionChanged.isAvailable()) {
          hapticFeedbackSelectionChanged();
        }
      },
      onSuccess: () => {
        if (hapticFeedbackNotificationOccurred.isAvailable()) {
          hapticFeedbackNotificationOccurred('success');
        }
      }
    });
  };

  return (
    <motion.div
      key="reading"
      {...pageVariants}
      className="flex-grow flex flex-col items-center justify-center p-6 text-center w-full overflow-y-auto custom-scroll"
    >
      <div className="flex flex-col items-center w-full my-auto">
        <h2 className="text-2xl font-mystic mb-2 text-amber-300 uppercase tracking-[0.2em] text-gold-glow">
          {selectedSpread}
        </h2>
        <p className="text-amber-500/40 text-[9px] uppercase tracking-[0.4em] mb-8">
          Коснитесь карт для откровения
        </p>

        <div className="flex flex-wrap justify-center gap-4 mb-8 px-2 w-full">
          {drawnCards.map((card, idx) => (
            <TarotCardView
              key={idx}
              card={card}
              isRevealed={idx < revealedCount}
              onReveal={() => handleReveal(idx)}
              delay={idx * 0.1}
            />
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
                onClick={handleInterpretation}
                className="w-full max-w-xs py-5 rounded-[2.5rem] font-mystic text-sm uppercase tracking-widest text-amber-100 border border-amber-400/40 bg-amber-900/15 shadow-[0_0_40px_rgba(245,185,64,0.2)]"
              >
                Слушать Оракула
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
};

export default ReadingScreen;
