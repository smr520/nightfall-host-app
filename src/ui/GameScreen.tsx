import { useTheme } from './appearance';
import { useEffect, useRef, useState } from 'react';
import { Text, View, type ScrollViewInstance } from 'react-native';
import { alive } from '../game/engine';
import type { Action, Game, Stage } from '../game/types';
import { PageTransition, TabBar, ThemeButton, TopBar } from './kit';
import { isNightStageId, stageInfo } from './labels';
import { Icon } from './Icon';
import { speechSecondsForGame } from '../game/speech';
import { SeatsPage } from './game/SeatsPage';
import { LogPage } from './game/LogPage';
import { MorePage } from './game/MorePage';
import { TemporarySpeech } from './game/TemporarySpeech';
import { useSpeechClock } from '../hooks/useSpeechClock';
import { shouldSplitHost, useResponsive } from './responsive';
import { useStyles } from './game/styles';
import { emptyDraft, type Draft } from './game/draft';
import { HostPage } from './game/HostPage';
import { HostFooter } from './game/HostFooter';
import type { HostTextSize } from '../game/preferences';
import { hostTasks } from '../game/host-tasks';
import { HostSupportSheet } from './game/HostSupportSheet';
import { NoteSheet } from './game/NoteSheet';
import { HostToolsSheet } from './game/HostToolsSheet';
import { FinishSheet } from './game/FinishSheet';
import { PublicClock, ShowClock } from './game/PublicClock';

type Tab = 'host' | 'seats' | 'log' | 'more';

const TABS: { key: Tab; label: string }[] = [
  { key: 'host', label: '主持' },
  { key: 'seats', label: '座位' },
  { key: 'log', label: '记录' },
  { key: 'more', label: '更多' },
];

export function GameScreen({ game, canUndo, canRedo, error, selectionRevision, hostTextSize = 'standard', onBack, onUndo, onRedo, onReset, onOpenReference, onRematch, dispatch, practice, onPublic }: {
  onPublic?: (visible: boolean) => void;
  practice?: { tip: string; show?: () => void };
  game: Game;
  canUndo: boolean;
  canRedo: boolean;
  error: string;
  selectionRevision: number;
  hostTextSize?: HostTextSize;
  onBack: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onReset: () => void;
  onRematch?: () => void;
  onOpenReference?: () => void;
  dispatch: (action: Action) => boolean;
}) {
  const { colors, type } = useTheme();
  const styles = useStyles();
  const scope = `${game.day}:${game.stage}:${game.vote?.round ?? 0}:${game.pending[0]?.seat ?? ''}:${selectionRevision}`;
  const speechClock = useSpeechClock(`${game.id}:${scope}`, speechSecondsForGame(game));
  const [tab, setTab] = useState<Tab>('host');
  const [compact, setCompact] = useState(false);
  const [guided, setGuided] = useState(!!practice);
  const [publicSeats, setPublicSeats] = useState<number[] | null>(null);
  const [showRoles, setShowRoles] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [temporaryOpen, setTemporaryOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => emptyDraft(scope, game));
  const [direction, setDirection] = useState(1);
  const scroll = useRef<ScrollViewInstance>(null);
  const tabIndex = useRef(0);

  if (draft.scope !== scope) {
    const pkSpeaking = game.vote?.round === 2 && draft.voteRound === 1 && game.vote.kind === draft.voteKind;
    setDraft({ ...emptyDraft(scope, game), pkSpeaking });
    setToolsOpen(false);
    setFinishOpen(false);
    setTemporaryOpen(false);
    setNotesOpen(false);
    setSupportOpen(false);
  }
  useEffect(() => { scroll.current?.scrollTo({ y: 0, animated: false }); }, [game.day, game.stage]);

  const changeTab = (next: Tab) => {
    const nextIndex = TABS.findIndex(item => item.key === next);
    setDirection(nextIndex >= tabIndex.current ? 1 : -1);
    tabIndex.current = nextIndex;
    setTab(next);
  };

  const patch = (next: Partial<Draft>) => setDraft(current => ({ ...current, ...next }));
  const stage = game.stage;
  const info = stageInfo(stage, game);
  const vote = game.vote;
  const unrecorded = vote?.voters.filter(seat => vote.ballots[seat] === undefined) ?? [];
  const activeVoter = draft.voter !== null && vote?.voters.includes(draft.voter) ? draft.voter : unrecorded[0] ?? null;
  const voteRecorded = vote ? vote.voters.every(seat => vote.ballots[seat] !== undefined) : false;

  const doAction = (action: Action) => {
    if (dispatch(action)) patch({ selected: null, identitySeats: [], dance: [], poison: null, save: false, ...(action.type === 'ballot' || action.type === 'ballots' ? { voter: null, batchVoters: [] } : {}) });
  };
  const responsive = useResponsive();
  if (publicSeats) return <PublicClock clock={speechClock} seats={publicSeats} onExit={() => { setPublicSeats(null); onPublic?.(false); }} />;
  const supportTaskCount = hostTasks(game.players.map(player => player.role)).length;
  const hostPage = (
    <ShowClock.Provider value={seats => { setShowRoles(false); setPublicSeats(seats); onPublic?.(true); }}>
    <HostPage
      game={game}
      stage={stage as Stage}
      draft={draft}
      patch={patch}
      doAction={doAction}
      scroll={scroll}
      view={{
        compact, guided, showRoles, error, activeVoter, speechClock, hostTextSize, supportTaskCount,
        voiceRevision: practice ? 0 : selectionRevision,
        practice: practice && { ...practice, exit: onBack },
      }}
      actions={{
        onCompact: setCompact,
        onGuided: () => setGuided(!guided),
        onRematch,
        onOpenTools: () => setToolsOpen(true),
        onOpenSupport: () => setSupportOpen(true),
        onGoSeats: () => changeTab('seats'),
        onGoLog: () => changeTab('log'),
        onTemporarySpeech: () => { speechClock.select(null); setTemporaryOpen(true); },
        onNote: () => setNotesOpen(true),
      }}
      footer={(
        <HostFooter
          game={game}
          stage={stage}
          draft={draft}
          activeVoter={activeVoter}
          voteRecorded={voteRecorded}
          canUndo={canUndo}
          doAction={doAction}
          onEndPk={() => { speechClock.select(null); patch({ pkSpeaking: false, selected: null, voter: null }); }}
          onUndo={onUndo}
          onBack={onBack}
        />
      )}
    /></ShowClock.Provider>
  );

  const nightPhase = isNightStageId(stage) || stage === 'dawn' || stage === 'dawn-announcement';
  return (
    <View style={styles.root}>
      <TopBar
        title={tab === 'host' ? game.name : `第 ${game.day} ${nightPhase ? '夜' : '日'} · ${info.short}`}
        subtitle={tab === 'host' ? game.board : game.name}
        onBack={onBack}
        icon={<Icon name={nightPhase ? 'moon' : 'sun'} size={18} color={colors.accent} />}
        right={tab === 'host' ? <ThemeButton /> : <><ThemeButton /><View style={styles.liveCount}><Text style={styles.liveCountValue}>{alive(game).length}<Text style={styles.liveCountTotal}> / {game.players.length}</Text></Text><Text style={styles.liveCountLabel}>在场</Text></View></>}
      />
      {shouldSplitHost(responsive.width, tab) ? (
        <View testID="game-split" style={styles.split}>
          <View style={styles.splitHost}>{hostPage}</View>
          <View style={styles.splitSide}>
            <View style={styles.splitSideHead}><Text style={type.caption}>座位一览 · 仅主持人可见</Text><Text style={type.caption}>{alive(game).length} / {game.players.length}</Text></View>
            <SeatsPage game={game} showRoles={showRoles} onToggleRoles={setShowRoles} />
          </View>
        </View>
      ) : (
      <PageTransition pageKey={tab} direction={direction} motion="tab">
        {tab === 'host' ? hostPage : null}
        {tab === 'seats' ? <SeatsPage game={game} showRoles={showRoles} onToggleRoles={setShowRoles} /> : null}
        {tab === 'log' ? <LogPage game={game} /> : null}
        {tab === 'more' ? (
          <MorePage
            practice={!!practice}
            game={game}
            canUndo={canUndo}
            canRedo={canRedo}
            supportTaskCount={supportTaskCount}
            onUndo={onUndo}
            onRedo={onRedo}
            onFinish={() => setFinishOpen(true)}
            onReset={onReset}
            onOpenReference={onOpenReference}
            onOpenTools={() => setToolsOpen(true)}
            onOpenSupport={() => setSupportOpen(true)}
            onTemporarySpeech={() => { speechClock.select(null); setTemporaryOpen(true); }}
            onNote={() => setNotesOpen(true)}
          />
        ) : null}
      </PageTransition>
      )}

      <TabBar tabs={TABS.map(item => ({ ...item, hint: item.key === 'seats' ? `${alive(game).length}` : item.key === 'log' ? `${game.events.length}` : undefined }))} value={tab} onChange={changeTab} />

      <TemporarySpeech game={game} visible={temporaryOpen} onClose={() => setTemporaryOpen(false)} />
      <HostSupportSheet game={game} visible={supportOpen} onClose={() => setSupportOpen(false)} dispatch={dispatch} />
      <NoteSheet visible={notesOpen} onClose={() => setNotesOpen(false)} dispatch={dispatch} error={error} />
      <HostToolsSheet game={game} draft={draft} patch={patch} doAction={doAction} visible={toolsOpen} onClose={() => setToolsOpen(false)} />
      <FinishSheet game={game} dispatch={dispatch} visible={finishOpen} onClose={() => setFinishOpen(false)} />

    </View>
  );
}
