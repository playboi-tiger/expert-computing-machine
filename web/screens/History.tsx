import { motion } from 'framer-motion';
import React from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useOracleStore } from '../store/useOracleStore';
import { pageVariants } from './pageVariants';

const HistoryScreen: React.FC = () => {
  const { history, setView, openHistoryItem } = useOracleStore(useShallow((state) => ({
    history: state.history,
    setView: state.setView,
    openHistoryItem: state.openHistoryItem
  })));

  return (
    <motion.div key="history" {...pageVariants} className="h-full flex flex-col pt-12 pb-8 px-6 overflow-hidden">
      <div className="flex justify-between items-center mb-10 shrink-0">
        <button
          onClick={() => setView('home')}
          className="text-amber-500/60 text-[10px] uppercase font-bold tracking-widest"
        >
          ← Домой
        </button>
        <h2 className="font-mystic text-amber-300 uppercase tracking-[0.2em] text-lg text-gold-glow">
          Хроники
        </h2>
        <div className="w-12"></div>
      </div>
      {history.length === 0 ? (
        <div className="flex-grow flex flex-col items-center justify-center opacity-30">
          <p className="text-[10px] uppercase tracking-widest font-mystic">Пустота...</p>
        </div>
      ) : (
        <div className="space-y-4 overflow-y-auto custom-scroll flex-grow pb-10">
          {history.map((item) => (
            <motion.div
              key={item.id}
              onClick={() => openHistoryItem(item)}
              className="glass-panel p-5 rounded-[1.8rem] border-amber-500/5 cursor-pointer active:scale-[0.98] transition-all"
            >
              <div className="flex justify-between items-center mb-2">
                <span className="text-[10px] text-amber-500/40 uppercase font-bold tracking-widest">
                  {item.spreadType}
                </span>
                <span className="text-[10px] text-amber-500/30">
                  {new Date(item.timestamp).toLocaleDateString()}
                </span>
              </div>
              <p className="text-[14px] text-amber-200 font-medium line-clamp-1 italic">
                "{item.question}"
              </p>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
};

export default HistoryScreen;
