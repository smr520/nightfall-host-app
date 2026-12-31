import { useTheme } from '../appearance';
import React from 'react';
import { Animated, Text, View } from 'react-native';
import { isNightStage } from '../../game/host-ui';
import { alive } from '../../game/engine';
import { ROLES } from '../../game/roles';
import { callTitle } from '../../game/boards';
import { hostingProgress } from '../../game/hosting-reference';
import { spacing } from '../../theme';
import type { StageInfo } from '../../game/config';
import type { HostNarration, PublicOutcome } from '../../game/narration';
import type { Game, NightCall, Stage } from '../../game/types';
import { Button, Chip } from '../kit';
import { Icon } from '../Icon';
import { useStageReveal } from '../motion';
import { ReadAloud } from './ReadAloud';
import { useStyles } from './styles';

/** 主持台的口播与提示区：练习条、刚刚公布的结果、主持人口播、新手引导和主持人手记。 */

/** 主持台里按字号动态计算的文本样式。 */
type HostTextStyle = { fontSize: number; lineHeight: number };

type GuideProgress = ReturnType<typeof hostingProgress>;
/** 模拟练习提示条。 */
export function PracticeBanner({ stage, practice }: { stage: Stage; practice: { tip: string; show?: () => void; exit: () => void } }) {
  const { colors, type } = useTheme();
  const styles = useStyles();
  return (
    <View style={{ padding: 12, gap: 8, borderRadius: 12, backgroundColor: colors.accentDim }}>
      <Text style={type.headline}>{stage === 'ended' ? '练习完成 · 本局不计战绩' : '模拟练习 · 仅自己可见'}</Text>
      {stage !== 'ended' && <Text style={type.body}>{practice.tip}</Text>}
      <View style={styles.toolRow}>
        {practice.show && <Button small title="示范这一步" onPress={practice.show} />}
        <Button small variant="secondary" title="退出练习" onPress={practice.exit} />
      </View>
    </View>
  );
}
/** 刚刚公布过的结果，给主持人再念一次的醒目卡片。 */
export function RecentOutcome({ outcome, headlineStyle, scriptStyle }: { outcome: PublicOutcome; headlineStyle: HostTextStyle; scriptStyle: HostTextStyle }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const motion = useStageReveal(`outcome:${outcome.eventId}`);
  return (
    <Animated.View style={[styles.publicOutcome, motion]}>
      <View style={styles.scriptEyebrow}><Icon name="check" size={16} color={colors.danger} /><Text style={styles.outcomeLabel}>刚刚公布的结果</Text></View>
      <Text accessibilityRole="header" accessibilityLabel="刚刚公布的大字结果" style={[styles.speechHeadline, headlineStyle, styles.outcomeHeadline]}>{outcome.headline}</Text>
      <Text accessibilityLabel="刚刚公布的台词" selectable style={[styles.script, scriptStyle]}>{outcome.spoken}</Text>
    </Animated.View>
  );
}
/** 主持人口播区：夜间步骤轨道 + 只含可念台词的白色卡片。 */
export function HostScriptPanel({ game, stage, info, narration, compact, onCompact, voiceRevision, headlineStyle, scriptStyle }: {
  game: Game;
  stage: Stage;
  info: StageInfo;
  narration: HostNarration;
  compact: boolean;
  onCompact?: (next: boolean) => void;
  voiceRevision?: number;
  headlineStyle: HostTextStyle;
  scriptStyle: HostTextStyle;
}) {
  const { colors, type } = useTheme();
  const styles = useStyles();
  const night = isNightStage(stage);
  const position = night ? game.nightCalls.indexOf(stage as NightCall) + 1 : 0;
  const stepShort = (call: NightCall) => call === 'wolves' ? '狼人' : ROLES[call].short;
  const motion = useStageReveal(`${game.day}:${stage}`);
  return (
    <View style={{ gap: compact ? spacing.xs : spacing.md }}>
      {!compact && night && game.nightCalls.length > 1 ? (
        <View style={styles.nightRailRow}>
          <View style={styles.nightRail} accessibilityLabel={`夜间行动进度：第 ${position} / ${game.nightCalls.length} 步，当前 ${callTitle(stage as NightCall)}`}>
            {game.nightCalls.map((call, index) => {
              const active = call === stage;
              const done = index + 1 < position;
              return (
                <View key={call} style={[styles.nightStep, done && styles.nightStepDone, active && styles.nightStepActive]}>
                  <Text style={[styles.nightStepText, done && styles.nightStepTextDone, active && styles.nightStepTextActive]}>
                    {done ? '✓ ' : ''}{stepShort(call)}
                  </Text>
                </View>
              );
            })}
          </View>
          <Text style={styles.nightRailPosition}>{position} / {game.nightCalls.length}</Text>
        </View>
      ) : null}
      <View style={[styles.stageHead, { paddingVertical: compact ? spacing.sm : spacing.lg, gap: compact ? 0 : spacing.md }]}>
        <View style={styles.rowBetween}>
          <View style={styles.scriptEyebrow}>
            <Icon name={night ? 'moon' : 'sun'} size={18} color={colors.accent} />
            <Text style={[compact ? type.headline : styles.scriptLabel, { flexShrink: 1 }]}>{compact ? info.title : '照读'}</Text>
          </View>
          {onCompact ? <Button title={compact ? '展开口播' : '收起口播'} small variant="ghost" onPress={() => onCompact(!compact)} /> : null}
        </View>
        {!compact ? <>
        <Text accessibilityRole="header" accessibilityLabel="本环节大字提示" style={[styles.speechHeadline, headlineStyle, (stage === 'dawn' || stage === 'dawn-announcement' || stage === 'hunter' || stage === 'shot' || stage === 'link') && styles.outcomeHeadline]}>{narration.headline}</Text>
        <Animated.View style={[styles.scriptTextWrap, motion]}><Text accessibilityLabel="完整主持台词" selectable style={[styles.script, scriptStyle]}>{narration.spoken}</Text></Animated.View>
        <ReadAloud key={voiceRevision} text={narration.spoken} turn={`${game.day}:${stage}`} night={night && !game.rules.flow?.scripts?.[stage]?.trim()} />
        </> : null}
      </View>
    </View>
  );
}
/** 顶部状态条：第几夜/日 + 当前环节，右侧在场人数。 */
export function StageBanner({ game, title }: { game: Game; title: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const night = isNightStage(game.stage) || game.stage === 'dawn' || game.stage === 'dawn-announcement';
  return (
    <View style={styles.stageBanner} accessibilityLabel={`第 ${game.day} ${night ? '夜' : '日'}，${title}，在场 ${alive(game).length} 人`}>
      <View style={styles.stageBannerIcon}><Icon name={night ? 'moon' : 'sun'} size={18} color={colors.accent} /></View>
      <View style={styles.stageBannerText}><Text style={styles.stageBannerTitle}>第 {game.day} {night ? '夜' : '日'} · {title}</Text></View>
      <View style={styles.stageBannerCount}><Text style={styles.stageBannerNumber}>{alive(game).length} / {game.players.length}</Text><Text style={styles.stageBannerUnit}>在场</Text></View>
    </View>
  );
}
/** 出局结算队列：遗言 → 出局技能 → 警徽，让主持人知道处理完这一项后面还有谁。 */
export function PendingQueue({ game }: { game: Game }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const items = game.pending;
  if (items.length < 2) return null;
  const label = (item: Game['pending'][number]) => item.kind === 'last-words' ? `遗言 ${item.seat} 号`
    : item.kind === 'hunter' ? `猎人开枪 ${item.seat} 号`
      : item.kind === 'shot' ? `${item.role ? ROLES[item.role].short : '出局技能'}带人 ${item.seat} 号`
        : item.kind === 'link' ? `狼美人殉情 ${item.seat} 号`
          : item.kind === 'badge' ? `警徽处理 ${item.seat} 号`
            : `白泽传承 ${item.seat} 号`;
  return (
    <View style={styles.pendingQueue} accessibilityLabel={`待处理 ${items.length} 项：${items.map(label).join('，')}`}>
      <Icon name="clock" size={14} color={colors.accent} />
      <Text style={styles.pendingQueueLabel}>待处理</Text>
      {items.map((item, index) => (
        <React.Fragment key={`${item.kind}:${item.seat}:${index}`}>
          {index > 0 ? <Icon name="chevron-right" size={12} color={colors.textTertiary} /> : null}
          <Chip tone={index === 0 ? 'accent' : 'neutral'}>{label(item)}</Chip>
        </React.Fragment>
      ))}
    </View>
  );
}
/** 新手引导：逐步说明本步必须完成什么。 */
export function GuidedSteps({ identityRequired, expectedCount, progress, info, ruleStyle }: {
  identityRequired: boolean;
  expectedCount: number;
  progress: GuideProgress;
  info: StageInfo;
  ruleStyle: HostTextStyle;
}) {
  const { type } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.stepGuide}>
      <Text style={styles.privateLabel}>操作引导 · 请勿念出</Text>
      <Text accessibilityLabel="本步必须完成内容" style={[styles.stepGuideText, ruleStyle]}>① {identityRequired ? `先确认实际睁眼的 ${expectedCount} 个座位。` : progress.check}</Text>
      {info.help ? <Text accessibilityLabel="本步规则提醒" style={[styles.stepGuideRule, ruleStyle]}>② {info.help}</Text> : null}
      <Text style={type.footnote}>完成后 → {progress.next}</Text>
    </View>
  );
}
/** 主持人手记：非引导模式下常驻的本步提醒。 */
export function HostNoteGuide({ progress, info, ruleStyle }: { progress: GuideProgress; info: StageInfo; ruleStyle: HostTextStyle }) {
  const styles = useStyles();
  return (
    <View style={styles.stepGuide}>
      <Text style={styles.privateLabel}>主持人手记 · 请勿念出</Text>
      <Text accessibilityLabel="本步必须完成内容" selectable style={[styles.stepGuideText, ruleStyle]}>
        <Text style={styles.stepGuideInlineTitle}>本步必须完成 · </Text>{progress.check}
      </Text>
      {info.help ? <Text accessibilityLabel="本步规则提醒" selectable style={[styles.stepGuideRule, ruleStyle]}>
        <Text style={styles.stepGuideInlineTitle}>规则提醒 · </Text>{info.help}
      </Text> : null}
    </View>
  );
}
