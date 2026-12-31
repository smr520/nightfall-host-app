import { useTheme } from '../appearance';
import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Animated, Pressable, ScrollView, Text, View, type ScrollViewInstance } from 'react-native';
import { callActorStatus, callIdentitySeats, nightCallIdentityConfirmed, nightIdentitySeats } from '../../game/engine';
import { isNightStage } from '../../game/host-ui';
import { hostingProgress } from '../../game/hosting-reference';
import { hostNarration, latestPublicOutcome } from '../../game/narration';
import { ROLES } from '../../game/roles';
import type { Action, Game, NightCall, Stage } from '../../game/types';
import { Button, CompactSeats, InlineError } from '../kit';
import { stageInfo } from '../labels';
import { DawnReview, dawnDraftNeedsConfirmation } from './DawnReview';
import type { SpeechClock } from '../../hooks/useSpeechClock';
import { VotePanel } from './VotePanel';
import { Icon } from '../Icon';
import { useResponsive } from '../responsive';
import { useStyles } from './styles';
import type { Draft } from './draft';
import { EndedPanel, PendingPanel, WitchPanel } from './HostPanels';
import { GuidedSteps, HostNoteGuide, HostScriptPanel, PendingQueue, PracticeBanner, RecentOutcome, StageBanner } from './HostSections';
import { DawnAnnouncementCard, DiscussionCard, IdentityCheckCard, IdentityStageCard, LastWordsCard, LinkPendingCard, NightTargetCard, SheriffSignupCard } from './HostStageCards';
import type { HostTextSize } from '../../game/preferences';
import { hostTextMetrics } from '../host-text';
import { useDawnLight } from '../motion';

/** 主持台的回调集合，避免平铺十几个 on* 属性。 */
export type HostPageActions = {
  onCompact?: (next: boolean) => void;
  onGuided?: () => void;
  onRematch?: () => void;
  onOpenTools: () => void;
  onOpenSupport?: () => void;
  onGoSeats: () => void;
  onGoLog: () => void;
  onTemporarySpeech: () => void;
  onNote: () => void;
};

/** 主持台的只读界面状态。 */
export type HostPageView = {
  compact: boolean;
  guided?: boolean;
  showRoles: boolean;
  error: string;
  activeVoter: number | null;
  speechClock: SpeechClock;
  hostTextSize?: HostTextSize;
  supportTaskCount?: number;
  voiceRevision?: number;
  practice?: { tip: string; show?: () => void; exit: () => void };
};

export function HostPage({ game, stage, draft, patch, doAction, scroll, footer, actions, view }: {
  game: Game;
  stage: Stage;
  draft: Draft;
  patch: (next: Partial<Draft>) => void;
  doAction: (action: Action) => void;
  scroll: React.RefObject<ScrollViewInstance | null>;
  footer: React.ReactNode;
  actions: HostPageActions;
  view: HostPageView;
}) {
  const { compact = false, guided, showRoles, error, activeVoter, speechClock, hostTextSize = 'standard', supportTaskCount = 0, voiceRevision, practice } = view;
  const { onCompact, onGuided, onRematch, onOpenTools, onOpenSupport = () => {}, onGoSeats, onGoLog, onTemporarySpeech, onNote } = actions;
  const { colors, type } = useTheme();
  const styles = useStyles();
  const info = stageInfo(stage, game);
  const responsive = useResponsive();
  const [footerHeight, setFooterHeight] = React.useState(0);
  const hostText = hostTextMetrics(hostTextSize);
  const headlineTextStyle = { fontSize: hostText.headlineSize, lineHeight: hostText.headlineLineHeight };
  const scriptTextStyle = { fontSize: hostText.scriptSize, lineHeight: hostText.scriptLineHeight };
  const privateTextStyle = { fontSize: hostText.privateSize, lineHeight: hostText.privateLineHeight };
  const ruleTextStyle = { fontSize: Math.max(15, hostText.privateSize), lineHeight: Math.max(23, hostText.privateLineHeight) };
  const narrationGame = dawnDraftNeedsConfirmation(game, draft.dawn) ? { ...game, night: { ...game.night, manualDeaths: undefined } } : game;
  const narration = hostNarration(narrationGame, info.script, { selected: draft.selected, activeVoter, speaker: speechClock.speaker, signup: draft.signup, pkSpeaking: draft.pkSpeaking, voteMode: draft.voteMode, batchVoters: draft.batchVoters, editingVoter: draft.voter });
  const recentOutcome = draft.selected === null && draft.poison === null && !draft.save && speechClock.speaker === null ? latestPublicOutcome(game) : null;
  const night = isNightStage(stage);
  const light = useDawnLight(night);
  const meta = night && stage !== 'wolves' ? ROLES[stage as keyof typeof ROLES] : null;
  const progress = hostingProgress(game);
  const actorStatus = night ? callActorStatus(game, stage as NightCall) : { hasActor: true, canAct: true, blockedByFear: false };
  const vote = game.vote;
  const pending = game.pending[0];
  const identityConfirmed = game.identityConfirmed ?? [];
  const identityMode = game.rules.flow?.identityCheck;
  const progressiveIdentity = night
    && stage !== 'identity-check'
    && (identityMode === 'during-night' || identityMode === 'at-nightfall' && identityConfirmed.length >= game.players.length);
  const expectedIdentitySeats = progressiveIdentity ? callIdentitySeats(game, stage as NightCall) : [];
  const identityRequired = progressiveIdentity
    && identityMode === 'during-night'
    && !nightCallIdentityConfirmed(game, stage as NightCall);
  const identitySeats = expectedIdentitySeats.filter(seat => identityConfirmed.includes(seat));
  const identityTotal = progressiveIdentity
    ? identityMode === 'at-nightfall' ? game.players.length : nightIdentitySeats(game).length
    : 0;
  const identityUnit = identityMode === 'at-nightfall' ? '个已确认座位' : '个夜间行动座位';
  const identityLabel = stage === 'wolves' ? '狼人阵营' : ROLES[stage as keyof typeof ROLES]?.name ?? '当前角色';
  const hideRedundantPrivatePrompt = progressiveIdentity
    && !identityRequired
    && actorStatus.hasActor
    && draft.selected === null
    && draft.poison === null
    && !draft.save
    && stage !== 'treasure-master';
  const identityHint = actorStatus.blockedByFear
    ? '角色仍存活，但本夜被恐惧，不能行动；本步仍保留身份核对。'
    : !actorStatus.hasActor
      ? '角色已出局，按赛前设置保留空唤醒，不录入行动。'
      : '本步身份已确认，立即完成本步技能。';


  return (
    <CompactSeats.Provider value={compact}>
    <Animated.View style={[styles.flex, light]}>
      <ScrollView
        style={{ flex: 1, minHeight: 0 }}
        ref={scroll}
        contentContainerStyle={[styles.content, { paddingBottom: footerHeight, paddingHorizontal: responsive.gutter, width: '100%', maxWidth: responsive.maxContentWidth, alignSelf: 'center' }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {practice ? <PracticeBanner stage={stage} practice={practice} /> : null}
        {stage !== 'ended' ? <StageBanner game={game} title={info.title} /> : null}
        {stage !== 'ended' && recentOutcome ? <RecentOutcome outcome={recentOutcome} headlineStyle={headlineTextStyle} scriptStyle={scriptTextStyle} /> : null}
        {stage !== 'ended' ? <HostScriptPanel
          game={game}
          stage={stage}
          info={info}
          narration={narration}
          compact={compact}
          onCompact={onCompact}
          voiceRevision={voiceRevision}
          headlineStyle={headlineTextStyle}
          scriptStyle={scriptTextStyle}
        /> : null}

        {stage !== 'ended' ? <View style={styles.privateZone}>
        <View style={styles.privateZoneHead}>
          <View style={styles.scriptEyebrow}><Icon name="eye-off" size={15} color={colors.accent} /><Text style={[styles.privateZoneLabel, { fontSize: hostText.operationSize }]}>仅主持人 · 请勿念出</Text></View>
          <View style={styles.operationMeta}>
            {onGuided && !compact && <Button title={guided ? '收起引导' : '新手引导'} small variant="secondary" onPress={onGuided} />}
            {supportTaskCount > 0 ? <Button title={`清单 ${supportTaskCount}`} accessibilityLabel="打开技能清单" variant="secondary" small onPress={onOpenSupport} /> : null}
          </View>
        </View>
        <PendingQueue game={game} />

        {narration.privateNote && !identityRequired && !hideRedundantPrivatePrompt ? <View style={styles.privatePrompt}><Text style={styles.privateCardLabel}>仅主持人 · 刀口 / 查验 / 目标</Text><Text style={[styles.privateText, privateTextStyle]}>{narration.privateNote}</Text></View> : null}

        {guided && !compact ? <GuidedSteps identityRequired={identityRequired} expectedCount={expectedIdentitySeats.length} progress={progress} info={info} ruleStyle={ruleTextStyle} /> : null}
        {progressiveIdentity ? (
          <IdentityStageCard game={game} stage={stage} draft={draft} patch={patch} compact={compact} identity={{
            required: identityRequired, expectedCount: expectedIdentitySeats.length, confirmedCount: identityConfirmed.length,
            total: identityTotal, unit: identityUnit, label: identityLabel, hint: identityHint, seats: identitySeats,
          }} />
        ) : null}

        {stage === 'identity-check' ? <IdentityCheckCard game={game} draft={draft} patch={patch} showRoles={showRoles} identityConfirmed={identityConfirmed} /> : null}

        {stage === 'last-words' && pending?.kind === 'last-words' ? <LastWordsCard game={game} pending={pending} speechClock={speechClock} /> : null}

        {(stage === 'dawn' || stage === 'dawn-announcement') ? <DawnReview game={game} draft={draft.dawn} onChange={next => patch({ dawn: { ...draft.dawn, ...next } })} doAction={doAction} /> : null}

        {game.day === 1 && game.rules.sheriffTiming === 'after-announcement' && (stage === 'sheriff-signup' || stage === 'sheriff-vote') ? <DawnAnnouncementCard game={game} /> : null}

        {night && stage !== 'witch' && !identityRequired ? <NightTargetCard game={game} stage={stage} draft={draft} patch={patch} showRoles={showRoles} doAction={doAction} actorStatus={actorStatus} meta={meta} /> : null}

        {stage === 'witch' && !identityRequired ? <WitchPanel game={game} showRoles={showRoles} draft={draft} patch={patch} actorStatus={actorStatus} /> : null}

        {stage === 'sheriff-signup' ? <SheriffSignupCard game={game} draft={draft} patch={patch} showRoles={showRoles} speechClock={speechClock} /> : null}

        {(stage === 'sheriff-vote' || stage === 'exile-vote') && vote ? <VotePanel game={game} draft={draft} patch={patch} doAction={doAction} activeVoter={activeVoter} showRoles={showRoles} speechClock={speechClock} /> : null}

        {stage === 'discussion' ? <DiscussionCard game={game} speechClock={speechClock} doAction={doAction} onOpenTools={onOpenTools} onGoSeats={onGoSeats} /> : null}

        {(stage === 'hunter' || stage === 'shot' || stage === 'badge' || stage === 'heir') && pending ? <PendingPanel game={game} pending={pending} selected={draft.selected} onSelect={seat => patch({ selected: draft.selected === seat ? null : seat })} showRoles={showRoles} /> : null}

        {stage === 'link' && pending ? <LinkPendingCard pending={pending} /> : null}

        {!(guided && !compact) && !(compact && identityRequired) ? <HostNoteGuide progress={progress} info={info} ruleStyle={ruleTextStyle} /> : null}
        </View> : null}

        {stage === 'ended' ? <EndedPanel game={game} onRematch={onRematch} spoken={narration.spoken} /> : null}

        {error ? <InlineError>{error}</InlineError> : null}

        {stage !== 'ended' ? <View style={styles.toolRow}>
          <Button title="临时发言 / 遗言" variant="ghost" small onPress={onTemporarySpeech} style={styles.flex} />
          <Button title="现场备忘" variant="ghost" small onPress={onNote} style={styles.flex} />
        </View> : null}
        {game.rules.flow?.manualVictory && stage !== 'ended' ? <Text style={type.footnote}>本局胜负由主持人确认；满足本桌胜利条件后，到“更多”结束并选择获胜阵营。</Text> : null}

        {stage !== 'ended' ? <View style={styles.nextStep}><Icon name="chevron-right" size={16} color={colors.textTertiary} /><Text style={[styles.nextStepText, hostTextSize !== 'standard' && { fontSize: hostText.operationSize + 2, lineHeight: hostText.operationSize + 7 }]}>下一环节：{progress.next}</Text></View> : null}

        <View style={styles.bottomMeta}>
          <Pressable accessibilityRole="button" accessibilityLabel="查看主持记录" onPress={onGoLog} style={styles.logLink}><Icon name="history" size={16} color={colors.textSecondary} /><Text style={styles.linkText}>主持记录 · {game.events.length} 条</Text></Pressable>
          <Text style={type.footnote}>{game.sheriff ? `警长 ${game.sheriff} 号` : '暂无警长'}</Text>
        </View>
        <SafeAreaView edges={['bottom']} />
      </ScrollView>
      <View onLayout={event => setFooterHeight(event.nativeEvent.layout.height)}>{footer}</View>
    </Animated.View>
    </CompactSeats.Provider>
  );
}