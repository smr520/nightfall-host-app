import { useCallback, useEffect, useRef, useState } from 'react';
import {
  clearDamagedSession, clearSession, exportRawData, getWarnings, persistSession, readHistory, readSession, retryPersistSession,
  type AppRole,
} from '../storage';
import { applyAction } from '../game/engine';
import { archiveTransition, addHistoryGame, redoSession, removeHistoryGame, undoSession } from '../game/session';
import { refreshSetupMemory, setupMemoryFromGame, type SetupMemory } from '../game/setup-memory';
import { errorText } from '../ui/error-text';
import { backupFilename, shareBackupText } from '../ui/backup-file';
import { Alert } from '../ui/alert';
import type { Action, Game, Session } from '../game/types';
import type { Screen } from '../ui/screen-nav';

/**
 * 主持端的对局、历史、存档与自动保存状态。
 * 管理真实数据读写；页面切换和 UI 状态仍留在 App.tsx。
 */
export function useHostSession({ appRole, hostingMode, loadPreferences, rememberSetup, setScreen }: {
  appRole: AppRole | null;
  hostingMode: Parameters<typeof setupMemoryFromGame>[1];
  loadPreferences: () => Promise<unknown>;
  rememberSetup: (setup: SetupMemory) => void;
  setScreen: (screen: Screen) => void;
}) {
  const [session, setSession] = useState<Session | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const savingRef = useRef(false);
  const removingSession = useRef(false);
  const hostLoaded = useRef(false);
  const [history, setHistory] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<number>();
  const [clearing, setClearing] = useState(false);
  const [recoveryWarning, setRecoveryWarning] = useState('');
  const [sessionLoadFailed, setSessionLoadFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [selectionRevision, setSelectionRevision] = useState(0);
  const saveVersion = useRef(0);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);

  // 只在主持人身份下读取本机存档与偏好；玩家身份不读取主持数据。
  useEffect(() => {
    if (appRole !== 'host' || hostLoaded.current) return;
    let cancelled = false;
    Promise.allSettled([readSession(), readHistory(), loadPreferences()]).then(([saved, old]) => {
      if (cancelled) return;
      const errors: string[] = [];
      if (saved.status === 'fulfilled') { sessionRef.current = saved.value; setSession(saved.value); }
      else errors.push('进行中对局读取失败');
      if (old.status === 'fulfilled') {
        setHistory(saved.status === 'fulfilled' && saved.value
          ? saved.value.current.stage === 'ended' ? addHistoryGame(old.value, saved.value.current) : removeHistoryGame(old.value, saved.value.current.id)
          : old.value);
      } else errors.push('历史记录读取失败');
      hostLoaded.current = true;
      setSessionLoadFailed(saved.status === 'rejected');
      setLoadError(errors.length ? `${errors.join('；')}。原数据未覆盖；恢复前已暂停新建、修改和自动保存。` : '');
      setRecoveryWarning(getWarnings().join('\n'));
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [appRole, loadAttempt, loadPreferences]);

  const writeBlocked = loading || !!loadError || clearing;
  const isWriteLocked = () => writeBlocked || removingSession.current || !!saveError || savingRef.current;
  const stopLoading = useCallback(() => setLoading(false), []);
  const prepareHostLoading = () => { if (!hostLoaded.current) setLoading(true); };
  const clearErrors = () => { setActionError(''); setLoadError(''); setSaveError(''); };
  const retryLoad = () => { hostLoaded.current = false; setLoading(true); setLoadAttempt(n => n + 1); };

  const save = (next: Session, retry = false) => {
    const version = ++saveVersion.current;
    savingRef.current = true;
    setSaving(true);
    void (retry ? retryPersistSession(next) : persistSession(next)).then(() => {
      if (mounted.current && version === saveVersion.current) {
        setSaveError('');
        setLastSavedAt(Date.now());
      }
    }).catch(() => {
      if (mounted.current && version === saveVersion.current) setSaveError('对局或复盘保存失败。请保持应用打开，检查存储空间后点“重试保存”；不要开始新局。');
    }).finally(() => {
      if (version === saveVersion.current) {
        savingRef.current = false;
        if (mounted.current) setSaving(false);
      }
    });
  };

  const start = (game: Game, setup?: SetupMemory) => {
    if (loading || !!loadError || removingSession.current || saveError || savingRef.current) return;
    rememberSetup(refreshSetupMemory(setup ?? setupMemoryFromGame(game, hostingMode), hostingMode));
    const next = { current: game, undo: [], redo: [] };
    save(next); setActionError(''); sessionRef.current = next; setSession(next); setScreen('game');
  };

  const removeCurrent = async (destination: Screen, after?: () => void) => {
    if (writeBlocked || removingSession.current || saveError || savingRef.current) return;
    removingSession.current = true;
    setClearing(true);
    let removed = false;
    try {
      const current = sessionRef.current;
      if (current) await persistSession(current);
      await clearSession();
      sessionRef.current = null; setSession(null); setActionError(''); setScreen(destination);
      removed = true;
    } catch { setSaveError('移除未完成：备份或归档保存失败，原对局已保留。请重试保存。'); }
    finally { removingSession.current = false; setClearing(false); }
    if (removed) after?.();
  };

  const dispatch = (action: Action): boolean => {
    const current = sessionRef.current;
    if (!current || writeBlocked || removingSession.current) return false;
    try {
      const next = applyAction(current.current, action);
      const updated = { current: next, undo: [...current.undo, current.current].slice(-50), redo: [] };
      setActionError('');
      save(updated);
      sessionRef.current = updated;
      setSession(updated);
      const historyChange = archiveTransition(current.current, next);
      if (historyChange === 'add') setHistory(old => addHistoryGame(old, next));
      if (historyChange === 'remove') setHistory(old => removeHistoryGame(old, next.id));
      return true;
    } catch (error) { setActionError(errorText(error, '请检查当前状态')); return false; }
  };

  const undo = () => {
    const current = sessionRef.current;
    if (!current || writeBlocked || removingSession.current) return;
    const updated = undoSession(current);
    if (!updated) return;
    setActionError('');
    setSelectionRevision(n => n + 1);
    save(updated);
    sessionRef.current = updated;
    setSession(updated);
    if (archiveTransition(current.current, updated.current) === 'remove') setHistory(old => removeHistoryGame(old, current.current.id));
  };

  const redo = () => {
    const current = sessionRef.current;
    if (!current || writeBlocked || removingSession.current) return;
    const updated = redoSession(current);
    if (!updated) return;
    setActionError('');
    setSelectionRevision(n => n + 1);
    save(updated);
    sessionRef.current = updated;
    setSession(updated);
    if (archiveTransition(current.current, updated.current) === 'add') setHistory(old => addHistoryGame(old, updated.current));
  };

  const reset = () => Alert.alert('移除当前对局？', '移除前会备份原始会话；已结束对局先完成归档。备份或归档失败时不会移除。', [
    { text: '取消', style: 'cancel' },
    { text: '移除', style: 'destructive', onPress: () => { void removeCurrent('home'); } },
  ]);

  const shareRecovery = () => Alert.alert('分享私密存档数据？', '包含全部身份与夜间记录，只应发送给你信任的人。', [
    { text: '取消', style: 'cancel' },
    { text: '继续分享', onPress: () => { void exportRawData().then(message => shareBackupText('夜幕原始存档（私密）', message, `${backupFilename()}-raw`)).catch(() => setRecoveryWarning('原始数据读取或分享失败，未清除任何记录。')); } },
  ]);

  const clearBroken = () => Alert.alert('备份后清除异常会话？', '只清除无法读取的进行中会话，不清除历史。原始字符串先存入恢复备份；备份失败则不清除。', [
    { text: '取消', style: 'cancel' },
    { text: '备份并清除', style: 'destructive', onPress: () => { void clearDamagedSession().then(() => { setSaveError(''); retryLoad(); }).catch(() => setLoadError('备份失败，原始记录未清除。请释放存储空间后重试；新建仍已锁定。')); } },
  ]);

  return {
    session, history, loading, writeBlocked, saving, lastSavedAt, clearing, selectionRevision,
    actionError, setActionError, loadError, saveError, recoveryWarning, setRecoveryWarning, sessionLoadFailed,
    stopLoading, prepareHostLoading, clearErrors, retryLoad, isWriteLocked,
    save, start, removeCurrent, dispatch, undo, redo, reset, shareRecovery, clearBroken,
  };
}