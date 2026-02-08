import { TelegramUser } from '../types';

type WebAppInsets = {
  top?: number;
  left?: number;
  right?: number;
  bottom?: number;
};

const tg = (window as any).Telegram?.WebApp;

export const isTelegramApp = Boolean(tg);

export const initTelegramApp = () => {
  if (!tg) return;
  try {
    tg.expand?.();
    tg.ready?.();
    tg.enableClosingConfirmation?.();
    tg.setBackgroundColor?.('#030005');
    tg.setHeaderColor?.('#030005');
  } catch (error) {
    console.error('Telegram init error:', error);
  }
};

const applyInsets = (insets?: WebAppInsets) => {
  if (!insets) return;
  const root = document.documentElement;
  root.style.setProperty('--tg-safe-area-top', `${Math.max(0, insets.top ?? 0)}px`);
  root.style.setProperty('--tg-safe-area-right', `${Math.max(0, insets.right ?? 0)}px`);
  root.style.setProperty('--tg-safe-area-bottom', `${Math.max(0, insets.bottom ?? 0)}px`);
  root.style.setProperty('--tg-safe-area-left', `${Math.max(0, insets.left ?? 0)}px`);
};

export const syncThemeVars = () => {
  if (!tg) return;
  const root = document.documentElement;
  const theme = tg.themeParams || {};

  if (theme.bg_color) root.style.setProperty('--tg-bg-color', theme.bg_color);
  if (theme.text_color) root.style.setProperty('--tg-text-color', theme.text_color);

  applyInsets(tg.safeAreaInset);
  applyInsets(tg.contentSafeAreaInset);
};

export const subscribeTelegramUpdates = (handler: () => void) => {
  if (!tg?.onEvent || !tg?.offEvent) return () => {};
  const events = [
    'themeChanged',
    'viewportChanged',
    'safeAreaChanged',
    'contentSafeAreaChanged'
  ];

  events.forEach((event) => tg.onEvent(event, handler));
  return () => events.forEach((event) => tg.offEvent(event, handler));
};

export const getTelegramUser = (): TelegramUser | null => {
  return tg?.initDataUnsafe?.user ?? null;
};

export const showAlert = (message: string) => {
  tg?.showAlert?.(message);
};

export const backButton = {
  show: () => tg?.BackButton?.show?.(),
  hide: () => tg?.BackButton?.hide?.(),
  onClick: (handler: () => void) => tg?.BackButton?.onClick?.(handler),
  offClick: (handler: () => void) => tg?.BackButton?.offClick?.(handler),
};

export const haptics = {
  impact: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') =>
    tg?.HapticFeedback?.impactOccurred?.(style),
  notification: (type: 'error' | 'success' | 'warning') =>
    tg?.HapticFeedback?.notificationOccurred?.(type),
  selectionChanged: () => tg?.HapticFeedback?.selectionChanged?.(),
};
