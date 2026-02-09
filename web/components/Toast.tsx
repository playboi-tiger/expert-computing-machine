import { AnimatePresence, motion } from 'framer-motion';
import React from 'react';

type ToastProps = {
  message: string | null;
};

const Toast: React.FC<ToastProps> = ({ message }) => {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 20, opacity: 1 }}
          exit={{ y: -50, opacity: 0 }}
          className="fixed top-0 left-0 right-0 z-[100] flex justify-center pointer-events-none"
        >
          <div className="px-6 py-2.5 rounded-full bg-amber-500/90 text-black text-[10px] font-bold uppercase tracking-widest shadow-2xl backdrop-blur-md border border-amber-300/30">
            {message}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default Toast;
