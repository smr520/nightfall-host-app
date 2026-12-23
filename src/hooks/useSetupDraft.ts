import { useRef, useState } from 'react';
import { Alert } from '../ui/alert';
import { BOARD_LIBRARY, countsFromRoles, type Board } from '../game/boards';
import { mergeRuleOverrides, mergeRules, ruleChanges, rulesForBoard } from '../game/board-rules';
import { reconcileNightOrder, rulesForNewGame } from '../game/flow';
import { ruleSummary } from '../game/config';
import { boardForSetup, type SetupMemory } from '../game/setup-memory';
import { profileBoard, rulesForHostingMode, type HostingMode, type HostingProfile } from '../game/preferences';
import { hostingSupport, withSupportDefaults } from '../game/support-policy';
import { tableRules } from '../game/table-rules';
import { ROLE_REFERENCE } from '../game/role-reference';
import { isWolf, ROLE_IDS } from '../game/roles';
import type { Role, Rules } from '../game/types';
import { dealBoard } from '../ui/setup/deal';
import type { TreasureDeal } from '../ui/setup/types';

export type SetupDraft = ReturnType<typeof useSetupDraft>;

/**
 * 开局设置的草稿数据：板子、座位身份、姓名和桌规。
 * 只管理这份数据及由它派生的阵容/桌规摘要，不关心步骤流转和弹层。
 */
export function useSetupDraft({ mode, initialRules, initialProfile, initialSetup, quickRoster, editingProfile }: {
  mode: HostingMode;
  initialRules: Rules;
  initialProfile?: HostingProfile;
  initialSetup?: SetupMemory;
  quickRoster?: boolean;
  editingProfile: boolean;
}) {
  const [initialState] = useState(() => {
    const defaultName = initialProfile ? editingProfile ? initialProfile.name : '周末局' : editingProfile ? '' : '周末局';
    if (initialProfile) {
      const startBoard = profileBoard(initialProfile);
      const dealt = startBoard.deck ? dealBoard(startBoard) : { seats: initialProfile.roles };
      return { board: startBoard, ...dealt, name: defaultName, names: [] as string[], fromMemory: false };
    }
    if (initialSetup) {
      const startBoard = boardForSetup(initialSetup);
      const dealt = startBoard.deck ? dealBoard(startBoard) : { seats: quickRoster ? shuffledRoles([...initialSetup.roles]) : initialSetup.roles };
      return { board: startBoard, ...dealt, name: initialSetup.gameName, names: initialSetup.playerNames, fromMemory: true };
    }
    const startBoard = BOARD_LIBRARY[0];
    const dealt = dealBoard(startBoard);
    return { board: startBoard, ...dealt, name: defaultName, names: [] as string[], fromMemory: false };
  });
  const [board, setBoard] = useState<Board>(initialState.board);
  const [deal, setDeal] = useState<TreasureDeal | undefined>(initialState.deal);
  const [usingLastSetup, setUsingLastSetup] = useState(initialState.fromMemory);
  const [name, setName] = useState(initialState.name);
  const [nameError, setNameError] = useState('');
  const [baseRules, setBaseRules] = useState(() => rulesForNewGame(mergeRules(initialSetup && !initialProfile ? initialSetup.rules : initialRules)));
  const hostRuleOverrides = useRef<Partial<Rules>>({});
  const [rules, setAppliedRules] = useState<Rules>(() => rulesForNewGame(initialSetup && !initialProfile ? mergeRules(initialSetup.rules) : rulesForBoard(baseRules, board)));
  const [players, setPlayers] = useState<{ name: string; role: Role }[]>(() => initialState.seats.map((role, index) => ({ name: initialState.names[index] ?? '', role })));

  const [initialSnapshot] = useState(() => JSON.stringify({ board, name, rules, players }));
  const dirty = initialSnapshot !== JSON.stringify({ board, name, rules, players });

  const total = players.length;
  const wolfCount = players.filter(p => isWolf(p.role)).length;
  const thirdCount = players.filter(p => ROLE_REFERENCE[p.role].camp === 'third').length;
  const goodCount = total - wolfCount - thirdCount;
  const playerCounts = countsFromRoles(Object.fromEntries(ROLE_IDS.map(role => [role, players.filter(player => player.role === role).length])));
  const currentRoles = ROLE_IDS.filter(role => playerCounts[role] > 0);
  const manualRoles = currentRoles.filter(role => ROLE_REFERENCE[role].automation !== 'automatic');
  const support = hostingSupport(currentRoles);
  const supportedRules = withSupportDefaults(rules, currentRoles);
  const tableSummary = ruleSummary(supportedRules, currentRoles);
  const hasWitch = currentRoles.includes('witch');
  const hasGuard = currentRoles.includes('guard');
  const table = tableRules(rules);
  const hasGuardSave = currentRoles.includes('guard') && hasWitch;
  const hasHunterPoison = currentRoles.includes('hunter') && hasWitch;

  const normalizedRules = (): Rules => ({ ...supportedRules, flow: supportedRules.flow ? { ...supportedRules.flow, nightOrder: reconcileNightOrder(playerCounts, supportedRules.flow.nightOrder) } : undefined });
  const setRules = (next: Rules, previous = rules) => {
    const edits = ruleChanges(previous, next);
    hostRuleOverrides.current = mergeRuleOverrides(hostRuleOverrides.current, edits);
    setAppliedRules(mergeRules(rules, edits));
  };

  /** 换板子：重新发牌并沿用新板子偏好的桌规，保留已填姓名。 */
  const applyBoard = (next: Board) => {
    if (next !== board) {
      const dealt = dealBoard(next);
      setBoard(next);
      setDeal(dealt.deal);
      setPlayers(old => dealt.seats.map((role, index) => ({ name: old[index]?.name ?? '', role })));
      setAppliedRules(rulesForBoard(baseRules, next, hostRuleOverrides.current));
    }
  };
  const redeal = () => Alert.alert('重新洗牌？', '重新抽取 3 张底牌和 12 张入座身份；已填写的姓名保留。', [
    { text: '取消', style: 'cancel' },
    { text: '重新洗牌', onPress: () => {
      const dealt = dealBoard(board);
      setDeal(dealt.deal);
      setPlayers(old => dealt.seats.map((role, index) => ({ name: old[index]?.name ?? '', role })));
    } },
  ]);
  const shuffleRoles = () => Alert.alert('随机分配身份？', '保留座位和姓名，将当前阵容中的身份随机分配到这些座位。', [
    { text: '取消', style: 'cancel' },
    { text: '确认随机', onPress: () => setPlayers(current => {
      const shuffled = current.map(player => player.role);
      for (let index = shuffled.length - 1; index > 0; index--) { const next = Math.floor(Math.random() * (index + 1)); [shuffled[index], shuffled[next]] = [shuffled[next], shuffled[index]]; }
      return current.map((player, index) => ({ ...player, role: shuffled[index] }));
    }) },
  ]);
  const swapRoles = (seat: number, otherSeat: number) => {
    if (seat === otherSeat) return;
    setPlayers(current => current.map((player, index) => index === seat
      ? { ...player, role: current[otherSeat].role }
      : index === otherSeat ? { ...player, role: current[seat].role } : player));
  };

  /** 从头设置：回到默认板子与当前模式的默认桌规。 */
  const resetDraft = () => {
    const startBoard = BOARD_LIBRARY[0];
    const dealt = dealBoard(startBoard);
    setBoard(startBoard);
    setDeal(dealt.deal);
    setPlayers(dealt.seats.map(role => ({ name: '', role })));
    setName('周末局');
    const defaults = rulesForHostingMode(mode);
    setBaseRules(defaults);
    setAppliedRules(rulesForBoard(defaults, startBoard));
    hostRuleOverrides.current = {};
    setUsingLastSetup(false);
    setNameError('');
  };

  return {
    board, deal, usingLastSetup, name, setName, nameError, setNameError,
    rules, setRules, supportedRules, table, tableSummary, manualRoles, support,
    players, setPlayers, playerCounts, currentRoles, total, wolfCount, goodCount, thirdCount,
    hasWitch, hasGuard, hasGuardSave, hasHunterPoison,
    normalizedRules, applyBoard, redeal, shuffleRoles, swapRoles, resetDraft, dirty,
  };
}

/** 座位上的身份洗牌：只重排当前座位列表，不改人数。 */
export function shuffledRoles(roles: Role[]): Role[] {
  const next = [...roles];
  for (let index = next.length - 1; index > 0; index--) {
    const destination = Math.floor(Math.random() * (index + 1));
    [next[index], next[destination]] = [next[destination], next[index]];
  }
  return next;
}