import { useTheme } from './appearance';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Keyboard, ScrollView, Text, TextInput, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { Alert } from './alert';
import { spacing } from '../theme';
import { BOARD_LIBRARY, countsFromRoles, type Board } from '../game/boards';
import { boardSupport } from '../game/board-support';
import { treasureReserveLog } from '../game/jingcheng-draw';
import { createGame, validateCounts } from '../game/engine';
import { rulesForNewGame } from '../game/flow';
import { openingRulesScript } from '../game/config';
import { isIdentityCard } from '../game/role-catalog';
import { ROLE_IDS } from '../game/roles';
import type { Game, Role, Rules } from '../game/types';
import { Button, InlineError, TopBar } from './kit';
import { usePageEnter } from './motion';
import { hostingModeLabel, type HostingMode, type HostingProfile } from '../game/preferences';
import { makeSetupMemory, type SetupMemory } from '../game/setup-memory';
import { clampFontScale, useResponsive } from './responsive';
import { shuffledRoles, useSetupDraft } from '../hooks/useSetupDraft';
import { useSetupPanels } from '../hooks/useSetupPanels';
import { HostDeal } from './setup/HostDeal';
import { BoardLibrarySheet, CustomBoardSheet, FavoriteSheet, FlowSheet, OpeningSheet, RoleSwapSheet } from './setup/SetupSheets';
import { BoardStep, RosterStep, RulesStep } from './setup/SetupSteps';
import { LastSetupNotice, ProfileIdentity, ReferenceLink, SetupFooter, SetupStepsBar } from './setup/SetupChrome';
import { useStyles } from './setup/styles';
import type { Step } from './setup/types';
import { errorText } from './error-text';

export function SetupScreen({ mode, initialRules, initialProfile, initialSetup, quickRoster, onBack, onStart, onSaveProfile, onFavorite, onOpenReference, history = [], verifyPin, onHandOff }: {
  quickRoster?: boolean;
  verifyPin?: (pin: string) => Promise<boolean>;
  onHandOff?: (active: boolean) => void;
  onFavorite?: (draft: Omit<HostingProfile, 'id'>) => Promise<void>;
  history?: Game[];
  mode: HostingMode;
  initialRules: Rules;
  initialProfile?: HostingProfile;
  initialSetup?: SetupMemory;
  onBack: () => void;
  onStart: (game: Game, setup: SetupMemory) => void;
  onSaveProfile?: (profile: Omit<HostingProfile, 'id'>) => Promise<void>;
  onOpenReference?: (context: { roles: Role[]; rules: Rules; initialRole?: Role }) => void;
}) {
  const { type } = useTheme();
  const styles = useStyles();
  const editingProfile = !!onSaveProfile;
  const { fontScale } = useWindowDimensions();
  const responsive = useResponsive();
  const seatNumberWidth = Math.max(38, Math.ceil(26 * clampFontScale(fontScale)));

  // 草稿数据（板子、座位身份、姓名、桌规）与弹层状态由两个 hook 分别管理。
  const draft = useSetupDraft({ mode, initialRules, initialProfile, initialSetup, quickRoster, editingProfile });
  const panels = useSetupPanels(draft, editingProfile);
  const {
    board, deal, usingLastSetup, name, setName, nameError, setNameError, rules, setRules, supportedRules,
    table, tableSummary, manualRoles, support, players, setPlayers, playerCounts, currentRoles,
    total, wolfCount, goodCount, thirdCount, hasWitch, hasGuard, hasGuardSave, hasHunterPoison,
    normalizedRules, dirty, redeal, shuffleRoles,
  } = draft;
  const {
    libraryOpen, libraryPreview, filter, boardSearch, visibleBoards, builderOpen, builderRoles, builderName, builderError,
    roleSeat, flowOpen, openingOpen, detailsOpen, favoriteName, favoriteError, savedFavorite,
    setLibraryOpen, setLibraryPreview, setBuilderOpen, setRoleSeat, setOpeningOpen, setFlowOpen,
  } = panels;

  const [step, setStep] = useState<Step>(quickRoster && initialSetup && !initialProfile ? 2 : 0);
  const [handoff, setHandoff] = useState<{ game: Game; setup: SetupMemory } | null>(null);
  const [stepDirection, setStepDirection] = useState(1);
  const stepMotion = usePageEnter(String(step), stepDirection);
  const contentScroll = useRef<ScrollViewInstance>(null);
  useEffect(() => { contentScroll.current?.scrollTo({ y: 0, animated: false }); }, [step]);
  const profileNameInput = useRef<React.ElementRef<typeof TextInput>>(null);
  const profileNameY = useRef(0);
  const profileSavePending = useRef(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [error, setError] = useState('');

  const requestBack = useCallback(() => {
    if (profileSavePending.current || profileSaving) return;
    if (step > 0) { setError(''); setStepDirection(-1); setStep((step - 1) as Step); return; }
    if (!dirty) { onBack(); return; }
    Alert.alert(editingProfile ? '放弃本次方案修改？' : '放弃本次开局设置？', editingProfile ? '本次修改尚未保存，返回后不会保留。已保存的方案不受影响。' : '对局尚未开始，返回后已填写的名称、桌规和座位将不会保留。', [
      { text: '继续设置', style: 'cancel' },
      { text: '放弃设置', style: 'destructive', onPress: onBack },
    ]);
  }, [dirty, editingProfile, onBack, profileSaving, step]);
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (handoff) return true;
      if (libraryOpen) { if (libraryPreview) setLibraryPreview(null); else setLibraryOpen(false); }
      else if (builderOpen) setBuilderOpen(false);
      else if (roleSeat !== null) setRoleSeat(null);
      else if (openingOpen) setOpeningOpen(false);
      else if (flowOpen) setFlowOpen(false);
      else requestBack();
      return true;
    });
    return () => subscription.remove();
  }, [handoff, libraryOpen, libraryPreview, builderOpen, roleSeat, openingOpen, flowOpen, requestBack, setLibraryOpen, setLibraryPreview, setBuilderOpen, setRoleSeat, setOpeningOpen, setFlowOpen]);

  const openReference = (initialRole?: Role) => onOpenReference?.({
    roles: builderOpen ? ROLE_IDS.filter(role => (builderRoles[role] ?? 0) > 0) : players.map(player => player.role),
    rules: { ...supportedRules }, initialRole,
  });

  const chooseBoard = (item: Board) => { draft.applyBoard(item); setError(''); panels.closeLibrary(); };

  const applyCustom = () => {
    if (ROLE_IDS.some(role => !isIdentityCard(role) && (builderRoles[role] ?? 0) > 0)) { panels.setBuilderError('幸运儿是附加状态，不单独占座。请移除旧的幸运儿身份，补回该玩家的原身份。'); return; }
    const counts = countsFromRoles(builderRoles);
    const count = Object.values(counts).reduce((a, b) => a + b, 0);
    const sameLineup = !board.deck && ROLE_IDS.every(role => counts[role] === board.counts[role]);
    const keepBoardRules = !!board.rules && (sameLineup || table.lineupMode === 'free');
    try { validateCounts(counts, keepBoardRules ? rules : undefined); }
    catch (e) { panels.setBuilderError(errorText(e, '请检查阵容人数与角色')); return; }
    const sourceBoardId = sameLineup ? board.sourceBoardId ?? (board.tag !== 'custom' ? board.id : undefined) : undefined;
    const next: Board = {
      id: 'custom', name: builderName.trim() || '自定义板子', subtitle: `${count} 人 · 自定义阵容`, tag: 'custom',
      playerCount: count, roles: builderRoles, counts, note: '由你在开局前自定义的阵容。',
      ...(keepBoardRules ? { rules: board.rules } : {}),
      ...(sourceBoardId ? { sourceBoardId, ...(board.catalog ? { catalog: board.catalog } : {}) } : {}),
    };
    panels.setBuilderOpen(false);
    draft.applyBoard(next);
    setError('');
    panels.closeLibrary();
  };

  const editLineup = () => {
    panels.setBuilderError('');
    panels.setLibraryOpen(false);
    panels.setBuilderName(board.name);
    panels.setBuilderRoles(board.deck ? Object.fromEntries(currentRoles.map(role => [role, playerCounts[role]])) : { ...board.roles });
    panels.setBuilderOpen(true);
  };

  /** 今晚玩什么：从已验证的常规板子里随机抽一套，给朋友局换换口味。 */
  const drawRandomBoard = () => {
    const pool = BOARD_LIBRARY.filter(item => item.id !== board.id && boardSupport(item).level === 'verified');
    if (!pool.length) return;
    chooseBoard(pool[Math.floor(Math.random() * pool.length)]);
  };

  const start = (method: 'table' | 'random' | 'assigned' = 'table') => {
    try {
      setError('');
      if (players.some(player => !isIdentityCard(player.role))) throw new Error('旧方案把幸运儿当成了独立身份。请返回板子页编辑阵容，移除幸运儿并补回玩家原身份。');
      const privateNotes = deal && deal.boardId === board.id ? [treasureReserveLog({ reserve: deal.reserve, treasureCamp: deal.camp })] : [];
      const treasure = deal && deal.boardId === board.id ? { reserve: deal.reserve, camp: deal.camp } : undefined;
      const rulesToUse = rulesForNewGame(normalizedRules());
      const rolesToUse = players.map(player => player.role);
      const seatRoles = method === 'random' || (method === 'table' && rulesToUse.flow?.identityCheck === 'during-night')
        ? shuffledRoles(rolesToUse)
        : rolesToUse;
      const setup = makeSetupMemory({
        mode,
        boardId: board.sourceBoardId ?? (board.tag !== 'custom' ? board.id : undefined),
        boardName: board.name,
        roles: rolesToUse,
        rules: rulesToUse,
        playerNames: players.map(player => player.name.trim()),
        gameName: name.trim() || '周末局',
      });
      const gameRules: Rules = method === 'table' ? rulesToUse : { ...rulesToUse, flow: { ...rulesToUse.flow, identityCheck: 'after-deal' } };
      const game = createGame(name, board.name, players.map((p, index) => ({ name: p.name || `${index + 1}号玩家`, role: seatRoles[index] })), gameRules, { privateNotes, ...(treasure ? { treasure } : {}) });
      if (method === 'table') onStart(game, setup);
      else { Keyboard.dismiss(); setHandoff({ game, setup }); }
    } catch (e) {
      setError(errorText(e, '请检查开局配置'));
    }
  };

  const resetToDefaults = () => Alert.alert('从头设置？', '会清空上次带入的板子、桌规和姓名；已保存的方案不受影响。', [
    { text: '取消', style: 'cancel' },
    { text: '从头设置', style: 'destructive', onPress: () => {
      draft.resetDraft();
      panels.setDetailsOpen(false);
      setStep(0);
      setError('');
    } },
  ]);

  const validateProfileName = () => {
    const trimmed = name.trim();
    if (trimmed && trimmed.length <= 24) { setNameError(''); return true; }
    setNameError(trimmed ? '方案名称最多 24 个字' : '请填写方案名称');
    contentScroll.current?.scrollTo({ y: Math.max(0, profileNameY.current - spacing.md), animated: false });
    profileNameInput.current?.focus();
    return false;
  };

  const profileDraft = (title: string) => {
    const sourceBoardId = board.deck ? undefined : board.sourceBoardId ?? (board.tag !== 'custom' ? board.id : undefined);
    return { name: title.trim(), boardName: board.name, roles: players.map(player => player.role), rules: normalizedRules(), ...(sourceBoardId ? { sourceBoardId } : {}) };
  };

  const addFavorite = async () => {
    if (!onFavorite || !favoriteName?.trim() || profileSavePending.current) return;
    profileSavePending.current = true;
    setProfileSaving(true);
    try {
      await onFavorite(profileDraft(favoriteName));
      panels.setSavedFavorite(favoriteName.trim());
      panels.setFavoriteName(null);
    } catch (e) {
      panels.setFavoriteError(errorText(e, '收藏失败，请重试。'));
    } finally {
      profileSavePending.current = false;
      setProfileSaving(false);
    }
  };

  const next = () => {
    if (profileSavePending.current) return;
    setError('');
    if (editingProfile && !validateProfileName()) return;
    if (step === 0) { setError(''); Keyboard.dismiss(); setStepDirection(1); setStep(1); return; }
    if (onSaveProfile) {
      if (profileSaving) return;
      if (players.some(player => !isIdentityCard(player.role))) { setError('旧方案把幸运儿当成了独立身份。请返回阵容页编辑，移除幸运儿并补回玩家原身份。'); return; }
      try {
        validateCounts(playerCounts, normalizedRules());
      } catch (e) { setError(errorText(e, '请检查阵容')); return; }
      setError('');
      Keyboard.dismiss();
      profileSavePending.current = true;
      setProfileSaving(true);
      const profile = profileDraft(name);
      void (async () => {
        try { await onSaveProfile(profile); }
        catch {
          profileSavePending.current = false;
          setError('方案保存失败，请检查存储空间后重试。你的修改仍保留在这里。');
          setProfileSaving(false);
        }
      })();
      return;
    }
    if (step === 1) { Keyboard.dismiss(); setStepDirection(1); setStep(2); return; }
    start();
  };
  if (handoff) return <HostDeal game={handoff.game} verifyPin={verifyPin} onHandOff={onHandOff}
    onCancel={() => setHandoff(null)} onStart={() => onStart(handoff.game, handoff.setup)} />;

  return (
    <View style={styles.root}>
      <TopBar
        title={editingProfile ? initialProfile ? '编辑自定义方案' : '新建自定义方案' : '新建对局'}
        subtitle={`${initialProfile?.name ?? hostingModeLabel(mode)} · 第 ${step + 1} 步 / ${editingProfile ? 2 : 3}`}
        onBack={requestBack}
      />
      <ScrollView
        ref={contentScroll}
        pointerEvents={profileSaving ? 'none' : 'auto'}
        contentContainerStyle={[styles.content, { paddingHorizontal: responsive.gutter, width: '100%', maxWidth: Math.min(responsive.maxContentWidth, 960), alignSelf: 'center' }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <SetupStepsBar step={step} editingProfile={editingProfile} />

        {usingLastSetup && !editingProfile ? <LastSetupNotice quickRoster={quickRoster} onReset={resetToDefaults} /> : null}

        {editingProfile ? <ProfileIdentity
          name={name}
          nameError={nameError}
          disabled={profileSaving}
          inputRef={profileNameInput}
          onLayoutY={y => { profileNameY.current = y; }}
          onChangeName={setName}
          onClearError={() => setNameError('')}
        /> : null}

        <Animated.View style={[styles.stepContent, stepMotion]}>
          {step === 0 ? <BoardStep
            editingProfile={editingProfile}
            board={board}
            total={total}
            name={name}
            players={players}
            error={error}
            onNameChange={setName}
            onOpenLibrary={() => panels.openLibrary()}
            onPreviewBoard={() => panels.openLibrary(board)}
            onEditLineup={editLineup}
            onRandomBoard={drawRandomBoard}
          /> : null}

          {step === 1 ? <RulesStep
            editingProfile={editingProfile}
            board={board}
            rules={rules}
            supportedRules={supportedRules}
            table={table}
            tableSummary={tableSummary}
            manualRoles={manualRoles}
            detailsOpen={detailsOpen}
            hasWitch={hasWitch}
            hasGuardSave={hasGuardSave}
            hasHunterPoison={hasHunterPoison}
            hasGuard={hasGuard}
            onSetRules={nextRules => setRules(nextRules)}
            onToggleDetails={() => panels.setDetailsOpen(value => !value)}
            onOpenReference={openReference}
            onOpenFlow={() => panels.setFlowOpen(true)}
            onOpenOpening={() => panels.setOpeningOpen(true)}
          /> : null}

          {step === 1 && onFavorite && !board.deck ? <View style={{ gap: 8 }}>
            <Button title="收藏这套桌规" variant="secondary" onPress={() => { panels.setFavoriteName(board.name.slice(0, 24)); panels.setFavoriteError(''); }} />
            {savedFavorite ? <Text accessibilityLiveRegion="polite" style={type.footnote}>已收藏「{savedFavorite}」，可在个性化的主持方案中使用。</Text> : null}
          </View> : null}
          {step === 2 ? <RosterStep
            onPhoneDeal={start}
            previousNames={history.flatMap(item => item.players.map(p => p.name))}
            total={total}
            wolfCount={wolfCount}
            goodCount={goodCount}
            thirdCount={thirdCount}
            board={board}
            deal={deal}
            players={players}
            tableSummary={tableSummary}
            support={support}
            supportedRules={supportedRules}
            error={error}
            seatNumberWidth={seatNumberWidth}
            onNameChange={(index, value) => setPlayers(old => old.map((p, i) => i === index ? { ...p, name: value } : p))}
            onShuffle={shuffleRoles}
            onRedeal={redeal}
            onRoleSeat={panels.setRoleSeat}
            onOpenReference={() => openReference()}
            onOpenFlow={() => panels.setFlowOpen(true)}
          /> : null}
        </Animated.View>
        {onOpenReference ? <ReferenceLink onPress={() => openReference()} /> : null}
      </ScrollView>

      <SetupFooter step={step} editingProfile={editingProfile} saving={profileSaving} onBack={() => { setError(''); setStepDirection(-1); setStep((step - 1) as Step); }} onNext={next} />
      {editingProfile && step === 1 && error ? <View style={styles.profileError}><InlineError>{error}</InlineError></View> : null}

      <FavoriteSheet
        visible={favoriteName !== null}
        name={favoriteName}
        error={favoriteError}
        saving={profileSaving}
        onNameChange={panels.setFavoriteName}
        onClose={() => { if (!profileSavePending.current) panels.setFavoriteName(null); }}
        onSave={addFavorite}
      />
      <FlowSheet
        visible={flowOpen}
        onClose={() => panels.setFlowOpen(false)}
        roles={players.map(player => player.role)}
        rules={normalizedRules()}
        onChange={nextRules => setRules(nextRules, normalizedRules())}
      />
      <OpeningSheet visible={openingOpen} onClose={() => panels.setOpeningOpen(false)} script={openingRulesScript(supportedRules, currentRoles)} />

      <BoardLibrarySheet
        visible={libraryOpen}
        board={board}
        preview={libraryPreview}
        filter={filter}
        search={boardSearch}
        boards={visibleBoards}
        isTablet={responsive.isWideTablet}
        rules={rules}
        onClose={panels.closeLibrary}
        onClearPreview={() => panels.setLibraryPreview(null)}
        onPreview={item => panels.openLibrary(item)}
        onChoose={chooseBoard}
        onEditLineup={editLineup}
        onOpenReference={onOpenReference}
        onFilterChange={panels.setFilter}
        onSearchChange={panels.setBoardSearch}
      />

      <CustomBoardSheet
        visible={builderOpen}
        name={builderName}
        roles={builderRoles}
        error={builderError}
        onClose={() => panels.setBuilderOpen(false)}
        onApply={applyCustom}
        onNameChange={panels.setBuilderName}
        onRoleChange={(role, count) => panels.setBuilderRoles({ ...builderRoles, [role]: count })}
        onOpenReference={onOpenReference ? role => openReference(role) : undefined}
      />

      <RoleSwapSheet
        roleSeat={roleSeat}
        players={players}
        currentRoles={currentRoles}
        playerCounts={playerCounts}
        onClose={() => panels.setRoleSeat(null)}
        onOpenReference={onOpenReference ? role => openReference(role) : undefined}
        onSwap={panels.swapRoles}
      />
    </View>
  );
}

