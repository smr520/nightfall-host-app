export type MainTab = 'home' | 'skills' | 'personalization';
export type Screen = MainTab | 'setup' | 'game' | 'history' | 'backup' | 'profile-editor' | 'practice';

export const MAIN_TABS: { key: MainTab; label: string }[] = [
  { key: 'home', label: '主持' },
  { key: 'skills', label: '技能表' },
  { key: 'personalization', label: '个性化' },
];

/** 页面切换动画按这个顺序判断方向。 */
export const SCREEN_ORDER: Screen[] = ['home', 'skills', 'personalization', 'setup', 'profile-editor', 'game', 'history', 'backup', 'practice'];
/** 主持端按系统返回键直接回首页的页面；开局与方案编辑按自身未保存状态处理。 */
export const BACK_TO_HOME_SCREENS: readonly Screen[] = ['practice', 'game', 'history', 'backup', 'personalization', 'skills'];
