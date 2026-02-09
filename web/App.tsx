import { AnimatePresence } from 'framer-motion';
import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { usePostHog } from '@posthog/react';
import {
  backButton,
  miniApp,
  mountThemeParamsSync,
  showPopup,
  themeParamsState,
  useLaunchParams,
  useRawInitData,
  useSignal,
  viewport
} from '@telegram-apps/sdk-react';
import Toast from './components/Toast';
import HomeScreen from './screens/Home';
import HistoryScreen from './screens/History';
import ReadingScreen from './screens/Reading';
import ResultScreen from './screens/Result';
import { useOracleStore } from './store/useOracleStore';
import { useShallow } from 'zustand/react/shallow';

const App: React.FC = () => {
  const posthog = usePostHog();
  const { view, selectedSpread, toastMessage, setView } =
    useOracleStore(useShallow((state) => ({
      view: state.view,
      selectedSpread: state.selectedSpread,
      toastMessage: state.toastMessage,
      setView: state.setView
    })));
  const hasLoadedLocalSettings = useRef(false);
  const lastHistorySyncKey = useRef<string | null>(null);
  const lastIdentifiedUserId = useRef<number | null>(null);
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
  const user = useMemo(() => {
    const initData = launchParams?.initData as { user?: { id?: number; firstName?: string; first_name?: string } } | undefined;
    return initData?.user;
  }, [launchParams]);
  const userName = user?.firstName ?? user?.first_name;

  const captureEvent = useCallback(
    (eventName: string, properties?: Record<string, unknown>) => {
      if (!posthog) return;
      posthog.capture(eventName, properties);
    },
    [posthog]
  );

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
  }, []);

  useEffect(() => {
    if (hasLoadedLocalSettings.current) return;
    hasLoadedLocalSettings.current = true;
    useOracleStore.getState().loadLocalSettings();
  }, []);

  useEffect(() => {
    const syncKey = rawInitData ? `init:${rawInitData}` : devUserId ? `dev:${devUserId}` : null;
    if (!syncKey || lastHistorySyncKey.current === syncKey) return;
    lastHistorySyncKey.current = syncKey;
    void useOracleStore.getState().syncHistoryFromServer({
      initData: rawInitData,
      userId: rawInitData ? undefined : devUserId,
      limit: 10
    });
  }, [rawInitData, devUserId]);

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
    if (lastIdentifiedUserId.current === user.id) return;
    lastIdentifiedUserId.current = user.id;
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
  }, [setView, view]);

  const showTelegramAlert = useCallback((message: string) => {
    if (showPopup.isAvailable()) {
      showPopup({ message, buttons: [{ type: 'ok' }] });
    } else {
      window.alert(message);
    }
  }, []);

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
      
      <Toast message={toastMessage} />

      <AnimatePresence mode="wait">
        {view === 'home' && (
          <HomeScreen userName={userName} captureEvent={captureEvent} showAlert={showTelegramAlert} />
        )}
        {view === 'reading' && (
          <ReadingScreen
            captureEvent={captureEvent}
            showAlert={showTelegramAlert}
            rawInitData={rawInitData}
            devUserId={devUserId}
          />
        )}
        {view === 'result' && <ResultScreen captureEvent={captureEvent} />}
        {view === 'history' && <HistoryScreen />}
      </AnimatePresence>
    </div>
  );
};


export default App;