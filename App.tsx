import { themedStyles, AppearanceProvider, useTheme } from './src/ui/appearance';
import { StatusBar } from 'expo-status-bar';
import { useKeepAwake } from 'expo-keep-awake';
import { usePreventScreenCapture } from 'expo-screen-capture';
import { useEffect, useState } from 'react';
import { BackHandler, KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { exportBackup, exportRawData, getWarnings, persistAppRole, readAppRole, restoreBackup, type AppRole } from './src/storage';
import { requiresAbandonConfirmation } from './src/game/host-ui';
import type { Game, Role, Rules } from './src/game/types';
import { GameScreen } from './src/ui/GameScreen';
import { PracticeScreen } from './src/ui/PracticeScreen';
import { HistoryScreen } from './src/ui/HistoryScreen';
import { HomeScreen } from './src/ui/HomeScreen';
import { SetupScreen } from './src/ui/SetupScreen';
import { PersonalizationScreen } from './src/ui/PersonalizationScreen';
import { PlayerScreen } from './src/ui/player/PlayerScreen';
import { playerNotebookStorage } from './src/player/device-storage';
import { SkillTableScreen } from './src/ui/SkillTableScreen';
import { ReferenceModal } from './src/ui/ReferenceModal';
import { DataBackupScreen } from './src/ui/DataBackupScreen';
import { RoleGate } from './src/ui/RoleGate';
import { PageTransition, TabBar } from './src/ui/kit';
import { AppSplash } from './src/ui/AppSplash';
import { MotionProvider } from './src/ui/motion';
import { ErrorBoundary } from './src/ui/ErrorBoundary';
import { HostLockGate } from './src/ui/HostLockGate';
import { rulesForHostingMode } from './src/game/preferences';
import { setupMemoryFromGame, type SetupMemory } from './src/game/setup-memory';
import { useHostingPreferences } from './src/hooks/useHostingPreferences';
import { useHostSession } from './src/hooks/useHostSession';
import { useAppNavigation } from './src/hooks/useAppNavigation';
import { useHostLock } from './src/hooks/useHostLock';
import { AppBanner } from './src/ui/AppBanner';
import { BACK_TO_HOME_SCREENS, MAIN_TABS, type MainTab } from './src/ui/screen-nav';
import { backupFilename, shareBackupText } from './src/ui/backup-file';
import { Alert } from './src/ui/alert';
import { errorText } from './src/ui/error-text';

function AppContent() {
  const { dark } = useTheme();
  const styles = useStyles();
  const nav = useAppNavigation();
  const {
    screen, setScreen, navigation, quickRoster, setQuickRoster, selectedHistoryId, openHistory, closeHistory, repeatSetup,
  } = nav;
  const [appRole, setAppRole] = useState<AppRole | null>(null);
  const [appRoleError, setAppRoleError] = useState('');
  const [handingOff, setHandingOff] = useState(false);
  const [publicClock, setPublicClock] = useState(false);
  const [referenceContext, setReferenceContext] = useState<{ game?: Game; roles?: Role[]; rules?: Rules; initialRole?: Role } | null>(null);
  const {
    preferences, preferencesReadable, preferenceError, preferenceWarning, preferenceSaving,
    editingProfile, setEditingProfile, preferenceWritePending, loadPreferences,
    hostingMode, selectedProfile, lastSetup, textSize, hostPin, changeHostingMode, changeTextSize,
    setHostPin, clearHostPin, verifyHostPin,
    saveProfile, favoriteRules, duplicateProfile, deleteProfile, selectProfile, rememberSetup,
  } = useHostingPreferences();
  const {
    session, history, loading, writeBlocked, saving, lastSavedAt, selectionRevision,
    actionError, setActionError, loadError, saveError, recoveryWarning, setRecoveryWarning, sessionLoadFailed, clearing,
    stopLoading, prepareHostLoading, clearErrors, retryLoad,
    save, start, removeCurrent, dispatch, undo, redo, reset, shareRecovery, clearBroken, isWriteLocked,
  } = useHostSession({ appRole, hostingMode, loadPreferences, rememberSetup, setScreen });
  const {
    hostLocked, relock, unlockHost, saveHostPin, removeHostPin, lockHostNow,
  } = useHostLock({ appRole, hostPin, verifyHostPin, setHostPin, clearHostPin, onLock: () => { setScreen('home'); setActionError(''); } });
  usePreventScreenCapture('private-game');
  useKeepAwake('host-session');

  useEffect(() => {
    let cancelled = false;
    readAppRole().then(role => {
      if (cancelled) return;
      setAppRole(role);
      if (role !== 'host') stopLoading();
    }).catch(() => {
      if (cancelled) return;
      setAppRoleError('身份入口读取失败，请重新选择主持人或玩家；原有存档不受影响。');
      stopLoading();
    });
    return () => { cancelled = true; };
  }, [stopLoading]);

  useEffect(() => {
    if (appRole !== 'host' || publicClock) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (BACK_TO_HOME_SCREENS.includes(screen)) {
        if (screen === 'personalization' && preferenceWritePending.current) return true;
        setActionError('');
        setScreen('home');
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [screen, preferenceWritePending, appRole, publicClock, setActionError, setScreen]);

  const retryPreferences = () => {
    void loadPreferences(true).then(loaded => { if (loaded) setRecoveryWarning(getWarnings().join('\n')); });
  };
  const selectMainTab = (tab: MainTab) => {
    if (preferenceWritePending.current && screen === 'personalization') return;
    setActionError('');
    setScreen(tab);
  };
  const chooseRole = (role: AppRole) => {
    if (role === 'host') prepareHostLoading();
    setAppRole(role);
    relock();
    setAppRoleError('');
    setActionError('');
    setScreen('home');
    void persistAppRole(role).catch(() => setAppRoleError('身份选择未能保存，下次打开会重新询问；主持存档和玩家笔记不受影响。'));
  };
  const requestRoleSwitch = () => {
    if (!appRole) return;
    const next: AppRole = appRole === 'host' ? 'player' : 'host';
    Alert.alert(
      next === 'player' ? '切换到玩家模式？' : '切换到主持模式？',
      next === 'player'
        ? '当前主持对局会保留，随时可以切回来继续；玩家笔记只保存在本机。'
        : hostPin
          ? '将打开本机的主持数据。需要输入主持人设置的 PIN。'
          : '将打开本机的主持数据，请确认你是主持人。主持对局和玩家笔记分别保存，不会互相覆盖。',
      [
        { text: '取消', style: 'cancel' },
        { text: '切换', onPress: () => chooseRole(next) },
      ],
    );
  };
  const selectHostingMode = (mode: typeof hostingMode) => {
    if (!changeHostingMode(mode)) {
      if (preferences.profiles.length) setScreen('personalization');
      else { setEditingProfile(undefined); setScreen('profile-editor'); }
    }
  };
  const newGame = () => {
    setQuickRoster(false);
    if (preferenceWritePending.current) return;
    if (hostingMode === 'custom' && !selectedProfile) { setScreen('personalization'); return; }
    if (writeBlocked || isWriteLocked()) return;
    setScreen('setup');
  };
  const launchGame = (game: Game, setup: SetupMemory) => {
    if (writeBlocked || isWriteLocked()) return;
    if (!session || !requiresAbandonConfirmation(true, session.current.stage)) { start(game, setup); return; }
    Alert.alert('当前对局还没结束', '新开一局会替换本机正在进行的对局。取消可留在本页。要先放弃当前局并继续吗？', [
      { text: '取消', style: 'cancel' },
      { text: '放弃并新开', style: 'destructive', onPress: () => { void removeCurrent('game', () => start(game, setup)); } },
    ]);
  };
  const currentSetup = session && (!lastSetup || session.current.startedAt > lastSetup.savedAt)
    ? setupMemoryFromGame(session.current, hostingMode)
    : undefined;
  const latestHistory = history.reduce<Game | undefined>((latest, game) => !latest || game.startedAt > latest.startedAt ? game : latest, undefined);
  const repeatableSetup = currentSetup ?? lastSetup ?? (latestHistory ? setupMemoryFromGame(latestHistory, hostingMode) : undefined);
  const setupPrefill = hostingMode === 'custom' ? undefined : repeatableSetup?.mode === hostingMode ? repeatableSetup : undefined;

  if (loading) return <AppSplash />;

  const hostMessage = [loadError, saveError, recoveryWarning, preferenceWarning, appRoleError].filter(Boolean).join('\n');
  const privateUI = !hostLocked && !handingOff && !publicClock && screen !== 'practice';
  const banner = appRole === 'host' ? privateUI ? hostMessage : '' : appRole === 'player' ? appRoleError : '';
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'android' ? 'height' : undefined}>
          {banner ? (
            <AppBanner text={banner}
              onRetryLoad={appRole === 'host' && loadError ? retryLoad : undefined}
              onRetrySave={appRole === 'host' && saveError && session && !loadError ? () => save(session, true) : undefined}
              onShareRaw={appRole === 'host' ? shareRecovery : undefined}
              onClearBroken={appRole === 'host' && sessionLoadFailed ? clearBroken : undefined} />
          ) : null}
          {appRole === 'host' && privateUI && (saving || clearing) ? <Text style={styles.savingText}>{clearing ? '正在备份并移除本局，请稍候…' : '正在保存，请勿替换本局…'}</Text> : null}
          <PageTransition pageKey={appRole === null ? 'role-gate' : appRole === 'player' ? 'player' : hostLocked ? 'host-locked' : screen} direction={navigation.direction}>
          {appRole === null ? <RoleGate onSelect={chooseRole} error={appRoleError || undefined} /> : null}
          {appRole === 'player' ? <PlayerScreen storage={playerNotebookStorage} onOpenReference={setReferenceContext} onSwitchRole={requestRoleSwitch} /> : null}
          {appRole === 'host' && hostLocked ? <HostLockGate onUnlock={unlockHost} onSwitchRole={requestRoleSwitch} /> : null}
          {appRole === 'host' && !hostLocked ? <>
          {screen === 'home' ? (
            <HomeScreen
              session={session}
              history={history}
              hostingMode={hostingMode}
              selectedProfile={selectedProfile}
              lastSetup={repeatableSetup}
              preferenceError={preferenceError}
              saving={saving}
              saveError={saveError}
              lastSavedAt={lastSavedAt}
              onPersonalize={() => setScreen('personalization')}
              disabled={writeBlocked || !!saveError || saving || preferenceSaving}
              onNew={newGame}
              onPractice={() => setScreen('practice')}
              onRepeat={setupPrefill ? repeatSetup : undefined}
              onResume={() => setScreen('game')}
              onHistory={openHistory}
              onUndo={undo}
              onSwitchRole={requestRoleSwitch}
            />
          ) : null}
          {screen === 'skills' ? <SkillTableScreen onOpenGuide={() => setReferenceContext({})} /> : null}
          {screen === 'practice' ? <PracticeScreen onBack={() => setScreen('home')} onReference={game => setReferenceContext({ game })} /> : null}
          {screen === 'setup' ? (
            <SetupScreen
              key="game-setup"
              quickRoster={quickRoster}
              history={history}
              mode={hostingMode}
              verifyPin={hostPin ? verifyHostPin : undefined}
              onHandOff={setHandingOff}
              onFavorite={preferencesReadable && !writeBlocked ? favoriteRules : undefined}
              initialProfile={hostingMode === 'custom' ? selectedProfile : undefined}
              initialSetup={setupPrefill}
              initialRules={hostingMode === 'custom' && selectedProfile ? { ...selectedProfile.rules } : rulesForHostingMode(hostingMode)}
              onBack={() => setScreen('home')}
              onStart={launchGame}
              onOpenReference={setReferenceContext}
            />
          ) : null}
          {screen === 'personalization' ? (
            <PersonalizationScreen
              profiles={preferences.profiles}
              selectedProfileId={preferences.selectedProfileId}
              hostingMode={hostingMode}
              textSize={textSize}
              disabled={!preferencesReadable || preferenceSaving}
              error={preferenceError}
              onRetry={!preferencesReadable ? retryPreferences : undefined}
              onHostingModeChange={selectHostingMode}
              onTextSizeChange={changeTextSize}
              onCreate={() => { setEditingProfile(undefined); setScreen('profile-editor'); }}
              onEdit={profile => { setEditingProfile(profile); setScreen('profile-editor'); }}
              onDuplicate={profile => { void duplicateProfile(profile.id).catch(error => setActionError(errorText(error, '复制方案失败'))); }}
              onBackup={() => setScreen('backup')}
              onSelect={selectProfile}
              onDelete={deleteProfile}
              hostPinEnabled={!!hostPin}
              onSetHostPin={saveHostPin}
              onClearHostPin={removeHostPin}
              onLockHost={lockHostNow}
              onSwitchRole={requestRoleSwitch}
            />
          ) : null}
          {screen === 'profile-editor' ? (
            <SetupScreen
              key={`profile-${editingProfile?.id ?? 'new'}`}
              mode="custom"
              initialProfile={editingProfile}
              initialRules={editingProfile ? { ...editingProfile.rules } : rulesForHostingMode('standard')}
              onBack={() => setScreen('personalization')}
              onStart={start}
              onSaveProfile={async draft => { await saveProfile(draft); setScreen('personalization'); }}
              onOpenReference={setReferenceContext}
            />
          ) : null}
          {screen === 'history' ? <HistoryScreen games={history} initialOpenId={selectedHistoryId} onBack={closeHistory} /> : null}
          {screen === 'backup' ? <DataBackupScreen
            hasActiveSession={!!session && session.current.stage !== 'ended'}
            currentSessionDamaged={sessionLoadFailed}
            onBack={() => setScreen('personalization')}
            onExportBackup={exportBackup}
            onRestoreBackup={async (raw, replaceCurrent) => { await restoreBackup(raw, replaceCurrent); }}
            onImported={() => { clearErrors(); setScreen('home'); retryLoad(); }}
          /> : null}
          {screen === 'game' && session ? (
            <GameScreen
              onPublic={setPublicClock}
              key={session.current.id}
              game={session.current}
              selectionRevision={selectionRevision}
              hostTextSize={textSize}
              canUndo={!writeBlocked && session.undo.length > 0}
              canRedo={!writeBlocked && session.redo.length > 0}
              error={actionError}
              onBack={() => setScreen('home')}
              onUndo={undo}
              onRedo={redo}
              onReset={reset}
              onRematch={!writeBlocked && !saveError && !saving && !preferenceSaving ? newGame : undefined}
              onOpenReference={() => setReferenceContext({ game: session.current })}
              dispatch={dispatch}
            />
          ) : null}
          </> : null}
          </PageTransition>
          {appRole === 'host' && !hostLocked && MAIN_TABS.some(tab => tab.key === screen) ? (
            <View testID="main-navigation">
              <TabBar
                tabs={MAIN_TABS}
                value={screen as MainTab}
                onChange={selectMainTab}
                disabled={screen === 'personalization' && preferenceSaving}
              />
            </View>
          ) : null}
        </KeyboardAvoidingView>
        <ReferenceModal
          visible={referenceContext !== null}
          {...(referenceContext ?? {})}
          onClose={() => setReferenceContext(null)}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

export default function App() {
  const exportPrivateData = async () => {
    const message = await exportRawData();
    await shareBackupText('夜幕原始存档（私密）', message, `${backupFilename()}-raw`);
  };
  return (
    <AppearanceProvider><ErrorBoundary onExportRawData={exportPrivateData}>
      <MotionProvider><AppContent /></MotionProvider>
    </ErrorBoundary></AppearanceProvider>
  );
}

const useStyles = themedStyles(({ colors, type }) => StyleSheet.create({
  root: { flex: 1, overflow: 'hidden', backgroundColor: colors.bg },
  flex: { flex: 1 },
  savingText: { ...type.footnote, fontSize: 12, textAlign: 'center', paddingVertical: 4, color: colors.textTertiary },
}));