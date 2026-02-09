export const pageVariants = {
  initial: { opacity: 0, scale: 0.97, filter: 'blur(5px)' },
  animate: { opacity: 1, scale: 1, filter: 'blur(0px)' },
  exit: { opacity: 0, scale: 1.03, filter: 'blur(5px)' },
  transition: { type: 'spring', stiffness: 100, damping: 20 }
};
