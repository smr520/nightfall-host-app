import { useState } from 'react';
import { SCREEN_ORDER, type Screen } from '../ui/screen-nav';

/**
 * 主持端的页面位置与转场方向。
 * 只记录界面位置（当前屏、是否快速入座、要打开哪一局复盘），不碰对局数据。
 */
export function useAppNavigation() {
  const [screen, setScreen] = useState<Screen>('home');
  const [quickRoster, setQuickRoster] = useState(false);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string>();
  const [navigation, setNavigation] = useState({ screen, direction: 1 });
  // 页面转场靠方向决定滑入方向；只在渲染期按 SCREEN_ORDER 的先后同步一次。
  if (navigation.screen !== screen) {
    setNavigation({ screen, direction: SCREEN_ORDER.indexOf(screen) >= SCREEN_ORDER.indexOf(navigation.screen) ? 1 : -1 });
  }

  const openHistory = (gameId?: string) => { setSelectedHistoryId(gameId); setScreen('history'); };
  const closeHistory = () => { setSelectedHistoryId(undefined); setScreen('home'); };
  const repeatSetup = () => { setQuickRoster(true); setScreen('setup'); };

  return {
    screen, setScreen, navigation,
    quickRoster, setQuickRoster,
    selectedHistoryId, openHistory, closeHistory, repeatSetup,
  };
}