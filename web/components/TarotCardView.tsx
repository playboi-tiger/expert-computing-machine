
import { motion, AnimatePresence } from 'framer-motion';
import React from 'react';
import { TarotCard } from '../types';

interface TarotCardViewProps {
  card?: TarotCard;
  isRevealed: boolean;
  onReveal?: () => void;
  className?: string;
  delay?: number;
}

const TarotCardView: React.FC<TarotCardViewProps> = ({ card, isRevealed, onReveal, className = "", delay = 0 }) => {
  return (
    <motion.div
      initial={{ y: 50, opacity: 0, scale: 0.9, rotateX: 10 }}
      animate={{ y: 0, opacity: 1, scale: 1, rotateX: 0 }}
      transition={{
        type: "spring",
        stiffness: 100,
        damping: 20,
        delay: delay
      }}
      whileHover={!isRevealed ? {
        scale: 1.05,
        y: -10,
        transition: { type: 'spring', stiffness: 300, damping: 15 }
      } : {}}
      whileTap={!isRevealed ? { scale: 0.97 } : {}}
      onClick={!isRevealed ? onReveal : undefined}
      className={`relative w-[120px] h-[192px] sm:w-[140px] h-[224px] cursor-pointer perspective-2000 ${className}`}
      style={{ zIndex: isRevealed ? 10 : 1 }}
    >
      <motion.div
        animate={{ rotateY: isRevealed ? 180 : 0 }}
        transition={{ type: "spring", stiffness: 60, damping: 12 }}
        className="w-full h-full relative preserve-3d"
      >
        {/* Card Back - New Design */}
        <div
          className={`absolute inset-0 w-full h-full rounded-2xl overflow-hidden shadow-[0_12px_50px_rgba(0,0,0,0.9)] border-[1px] border-violet-500/10 bg-[#0a0514] flex items-center justify-center backface-hidden transform-gpu ${!isRevealed ? 'z-[2]' : 'z-[0]'}`}
        >
          {/* Ornate Symbol */}
          <div className="absolute w-28 h-28 opacity-20">
            <motion.div
              className="w-full h-full"
              animate={{ rotate: 360 }}
              transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
            >
              <div className="absolute inset-0 border-2 border-amber-300/30 rounded-full"></div>
              <div className="absolute inset-2 border border-amber-200/20 rounded-full"></div>
              {[...Array(4)].map((_, i) => (
                <div key={i} className="absolute inset-0" style={{ transform: `rotate(${i * 45}deg)` }}>
                  <div className="absolute top-1/2 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-amber-200/30 to-transparent"></div>
                </div>
              ))}
            </motion.div>
          </div>
          <motion.div
            className="text-amber-300/70 text-5xl font-mystic select-none"
            animate={{ scale: [1, 1.05, 1], opacity: [0.5, 0.8, 0.5] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
          >
            ✧
          </motion.div>
          <div className="absolute inset-0 rounded-2xl border-2 border-transparent hover:border-amber-300/50 transition-colors duration-300"></div>
          <div className="absolute inset-0 bg-gradient-to-br from-transparent via-transparent to-black/70"></div>
        </div>

        {/* Card Front */}
        <div
          className={`absolute inset-0 w-full h-full rounded-2xl overflow-hidden shadow-[0_15px_45px_rgba(0,0,0,0.9)] border-[1px] border-amber-300/20 bg-[#070210] flex flex-col rotate-y-180 transform-gpu ${isRevealed ? 'z-[2]' : 'z-[1]'}`}
        >
          <AnimatePresence>
            {isRevealed && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { delay: 0.4 } }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 pointer-events-none z-20"
              >
                {[...Array(20)].map((_, i) => (
                  <motion.div
                    key={`sparkle-${i}`}
                    className="absolute w-1 h-1 bg-amber-200 rounded-full"
                    style={{
                      top: '50%',
                      left: '50%',
                    }}
                    animate={{
                      x: (Math.random() - 0.5) * 200,
                      y: (Math.random() - 0.5) * 300,
                      scale: [1, 1.5, 0],
                      opacity: [1, 0],
                    }}
                    transition={{
                      duration: Math.random() * 1 + 0.5,
                      ease: 'easeOut',
                    }}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {card && (
            <>
              <div
                className="h-[70%] overflow-hidden relative"
                style={{ transform: 'rotateY(180deg)' }}
              >
                <motion.img
                  initial={{ scale: 1.15 }}
                  animate={isRevealed ? {
                    scale: 1
                  } : {}}
                  transition={{ delay: 0.2, duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
                  src={card.image_url}
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    if (!target.src.includes('placeholder.png') && !target.src.includes('placeholder')) {
                      target.src = '/cards/placeholder.png';
                    }
                  }}
                  alt={card.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-1 left-1.5 right-1.5 flex justify-between items-center opacity-70">
                  <span className="text-amber-200 text-[9px] font-bold tracking-tighter uppercase">{card.suit}</span>
                  <span className="text-amber-200 text-[10px]">✧</span>
                </div>
              </div>
              <div
                className="p-1.5 sm:p-2 flex-grow flex flex-col justify-center items-center text-center bg-[#070210] -mt-1"
                style={{ transform: 'rotateY(180deg)' }}
              >
                <h3 className="font-mystic text-[12px] sm:text-[13px] text-amber-100 uppercase tracking-widest leading-none mb-1.5 line-clamp-1 text-gold-glow">{card.name}</h3>
                <div className="h-[0.5px] w-12 bg-amber-300/20 mb-1.5"></div>
                <p className="text-[9px] sm:text-[10px] text-amber-200/50 leading-tight italic line-clamp-2 px-1 font-light font-serif-italic">
                  {card.meaning}
                </p>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default TarotCardView;
