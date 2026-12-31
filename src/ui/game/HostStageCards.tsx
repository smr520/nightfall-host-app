import { useTheme } from '../appearance';
import { Animated, Text, View } from 'react-native';
import { getNightAnnouncement } from '../../game/engine';
import { ROLES, type RoleMeta } from '../../game/roles';
import type { Action, Game, Stage } from '../../game/types';
import type { NightCallActorStatus } from '../../game/night';
import { Button, Card, SeatGrid } from '../kit';
import { Icon } from '../Icon';
import { useStageReveal } from '../motion';
import type { SpeechClock } from '../../hooks/useSpeechClock';
import { SpeechTimer } from './SpeechTimer';
import { HuntButton, NightRecords, NineTailsMarks } from './HostPanels';
import { useStyles } from './styles';
import type { Draft } from './draft';

/** 主持台按阶段出现的主持人操作卡：身份确认、遗言、白天发言、夜间目标等。 */

/** 盗宝大师：从底牌里选一张今晚借用的牌。 */
function BorrowPanel({ game, doAction }: { game: Game; doAction: (action: Action) => void }) {
  const { type } = useTheme();
  const styles = useStyles();
  const treasure = game.special?.treasure;
  if (!treasure) return null;
  return (
    <View style={styles.borrowPanel}>
      <Text style={type.caption}>今晚借用哪张底牌？</Text>
      <View style={styles.toolRow}>
        {[...new Set(treasure.reserve)].map(card => (
          <Button
            key={card}
            title={treasure.borrowed === card ? `已借：${ROLES[card].name}` : `借用：${ROLES[card].name}`}
            variant={treasure.borrowed === card ? 'primary' : 'secondary'}
            small
            disabled={treasure.lastBorrowed === card}
            onPress={() => doAction({ type: 'borrow', card })}
          />
        ))}
      </View>
      <Text style={type.footnote}>连续两夜不能借用同一张。借用摄梦人、毒师、通灵师时天亮结果自动结算；借到猎人或狼王时出局技能按牌面处理。</Text>
    </View>
  );
}

/** 夜间行动前，先确认本步实际睁眼的座位。 */
export function IdentityStageCard({ game, stage, draft, patch, compact, identity }: {
  game: Game;
  stage: Stage;
  draft: Draft;
  patch: (next: Partial<Draft>) => void;
  compact: boolean;
  identity: { required: boolean; expectedCount: number; confirmedCount: number; total: number; unit: string; label: string; hint: string; seats: number[] };
}) {
  const { colors, type } = useTheme();
  const styles = useStyles();
  const motion = useStageReveal(`${stage}:${identity.required ? 'waiting' : 'ready'}`);
  const { required, expectedCount, confirmedCount, total, unit, label, hint, seats } = identity;
  return (
    <Animated.View style={motion}><Card style={styles.panel}>
      <View style={styles.rowBetween}>
        <View style={styles.identityHead}>
          <Icon name="eye" size={18} color={colors.textSecondary} />
          <Text style={type.headline}>{required ? '确认本步身份/阵营' : '本步身份/阵营'}</Text>
        </View>
        <Text accessibilityLabel={`身份记录 ${confirmedCount} / ${total} ${unit}`} style={type.caption}>已记 {confirmedCount} / {total} {unit}</Text>
      </View>
      {required ? <>
        <Text accessibilityLabel="本步身份选择说明" style={type.footnote}>{compact ? `请选择实际睁眼的 ${expectedCount} 个座位。` : `请点选本步实际睁眼的座位。选定 ${expectedCount} 个座位后才能进行本步行动；身份不会在赛前预设。`}</Text>
        <SeatGrid
          game={game}
          selected={null}
          multi={draft.identitySeats}
          onSelect={seat => patch({
            identitySeats: draft.identitySeats.includes(seat)
              ? draft.identitySeats.filter(item => item !== seat)
              : draft.identitySeats.length >= expectedCount
                ? draft.identitySeats
                : [...draft.identitySeats, seat],
          })}
          showRoles={false}
          tapDead
        />
      </> : <>
        <Text accessibilityLabel="本步身份座位" selectable style={styles.identitySeats}>{seats.length ? seats.map(seat => `${seat}号`).join('、') : '暂无可显示座位'}</Text>
      </>}
      {!required ? <Text style={type.footnote}>{label}。{hint}公开台词仍只念角色名，不念座位号。</Text> : null}
    </Card></Animated.View>
  );
}
/** 旧版逐座身份核对。 */
export function IdentityCheckCard({ game, draft, patch, showRoles, identityConfirmed }: {
  game: Game;
  draft: Draft;
  patch: (next: Partial<Draft>) => void;
  showRoles: boolean;
  identityConfirmed: number[];
}) {
  const { type } = useTheme();
  const styles = useStyles();
  return (
    <Card style={styles.panel}>
      <View style={styles.rowBetween}>
        <Text style={type.headline}>旧版逐座身份核对</Text>
        <Text style={type.caption}>已确认 {identityConfirmed.length} / {game.players.length}</Text>
      </View>
      <Text style={type.footnote}>请玩家闭眼。主持人按座位逐人核对，公开只读座位号；具体身份留在“仅主持人 · 请勿念出”区域的深色卡片里。也可以点选其他未确认座位调整顺序。</Text>
      <SeatGrid
        game={game}
        selected={draft.selected}
        onSelect={seat => patch({ selected: draft.selected === seat ? null : seat })}
        showRoles={showRoles}
        filter={player => !identityConfirmed.includes(player.seat)}
      />
      <Text style={type.footnote}>全部 {game.players.length} 个座位确认完成后，才会进入第一个夜间角色行动。</Text>
    </Card>
  );
}
/** 当前遗言队列的计时卡片。 */
export function LastWordsCard({ game, pending, speechClock }: { game: Game; pending: Game['pending'][number]; speechClock: SpeechClock }) {
  const { type } = useTheme();
  const styles = useStyles();
  return (
    <Card style={styles.panel}>
      <View style={styles.rowBetween}>
        <Text style={type.headline}>当前遗言</Text>
        <Text style={type.caption}>{game.pending.filter(item => item.kind === 'last-words').length} 人待处理</Text>
      </View>
      <Text style={type.body}>{pending.seat} 号玩家按赛前约定进入遗言队列。可先计时，再确认发言结束或放弃遗言。</Text>
      <SpeechTimer
        game={game}
        clock={speechClock}
        eligibleSeats={[pending.seat]}
        label="遗言"
        autoSelectSingle
      />
    </Card>
  );
}
/** 「先公布再竞选」时，在竞选前复述昨晚结果。 */
export function DawnAnnouncementCard({ game }: { game: Game }) {
  const { type } = useTheme();
  const styles = useStyles();
  return (
    <Card style={styles.panel}>
      <Text style={type.caption}>已公布的昨夜结果</Text>
      <Text style={type.headline}>{game.nightAnnouncement ?? getNightAnnouncement(game)}</Text>
      <Text style={type.footnote}>已出局玩家不再参与本次竞选或投票。</Text>
    </Card>
  );
}
/** 夜间角色行动卡：选目标、特殊技能附加信息和昨夜记录。 */
export function NightTargetCard({ game, stage, draft, patch, showRoles, doAction, actorStatus, meta }: {
  game: Game;
  stage: Stage;
  draft: Draft;
  patch: (next: Partial<Draft>) => void;
  showRoles: boolean;
  doAction: (action: Action) => void;
  actorStatus: NightCallActorStatus;
  meta: RoleMeta | null;
}) {
  const { type } = useTheme();
  const styles = useStyles();
  return (
    <Card style={styles.panel}>
      <View style={styles.rowBetween}>
        <Text style={type.headline}>{meta?.night?.targetLabel ?? '记录狼队刀口'}</Text>
        <Text style={type.caption}>{stage === 'dancer' ? `已选 ${draft.dance.length} / 3` : draft.selected === null ? '未选择' : `${draft.selected} 号`}</Text>
      </View>
      {!actorStatus.canAct ? <Text style={styles.inactiveNote}>{actorStatus.blockedByFear ? '这个角色仍然存活，但本夜被恐惧，不能行动。点击下方“跳过并继续”即可。' : '这个角色已经出局，本夜无需行动。点击下方“跳过并继续”即可。'}</Text> : null}
      {actorStatus.canAct ? (
        stage === 'dancer' ? (
          <SeatGrid
            game={game}
            selected={null}
            multi={draft.dance}
            onSelect={seat => patch({ dance: draft.dance.includes(seat) ? draft.dance.filter(item => item !== seat) : draft.dance.length >= 3 ? draft.dance : [...draft.dance, seat] })}
            showRoles={showRoles}
            filter={p => p.alive && !(game.special?.danceVisited ?? []).includes(p.seat)}
          />
        ) : (
          <SeatGrid
            game={game}
            selected={draft.selected}
            onSelect={seat => patch({ selected: draft.selected === seat ? null : seat })}
            showRoles={showRoles}
            filter={p => p.alive && !(stage === 'seer' && p.role === 'seer')}
          />
        )
      ) : null}
      {stage === 'dancer' ? <Text style={styles.pickedLine}>舞池：{draft.dance.length ? draft.dance.map(seat => `${seat} 号`).join('、') : '尚未选择'}（整局只能进一次舞池）</Text> : null}
      {stage === 'nine-tails' ? <NineTailsMarks game={game} /> : null}
      {stage === 'baize' ? <NineTailsMarks game={game} title="当前标记" /> : null}
      {stage === 'mech-wolf' ? <Text style={type.footnote}>{game.special?.mechLearned ? `已学习：${ROLES[game.special.mechLearned].name}（整局只能学习一次）` : '整局只能学习一次；学习后不会立即获得技能。'}</Text> : null}
      {stage === 'treasure-master' ? <BorrowPanel game={game} doAction={doAction} /> : null}
      <NightRecords game={game} stage={stage} />
    </Card>
  );
}
/** 上警名单：点选仍留在警上的玩家，按顺序安排警上发言。 */
export function SheriffSignupCard({ game, draft, patch, showRoles, speechClock }: {
  game: Game;
  draft: Draft;
  patch: (next: Partial<Draft>) => void;
  showRoles: boolean;
  speechClock: SpeechClock;
}) {
  const { type } = useTheme();
  const styles = useStyles();
  return (
    <Card style={styles.panel}>
      <View style={styles.rowBetween}>
        <Text style={type.headline}>上警名单</Text>
        <Text style={type.caption}>{draft.signup.length} 人</Text>
      </View>
      <Text style={type.footnote}>点亮上警玩家并依次发言；退水时再次点选取消，最后确认留在警上的名单。</Text>
      <SeatGrid game={game} selected={null} multi={draft.signup} onSelect={seat => patch({ signup: draft.signup.includes(seat) ? draft.signup.filter(n => n !== seat) : [...draft.signup, seat] })} showRoles={showRoles} filter={p => p.alive && !p.exposed} />
      <Text style={styles.pickedLine}>当前上警：{draft.signup.length ? draft.signup.map(n => `${n}号`).join('、') : '无人'}</Text>
      {draft.signup.length ? <SpeechTimer game={game} clock={speechClock} eligibleSeats={draft.signup} label="警上发言" /> : null}
    </Card>
  );
}
/** 白天发言环节：计时器与白天工具。 */
export function DiscussionCard({ game, speechClock, doAction, onOpenTools, onGoSeats }: {
  game: Game;
  speechClock: SpeechClock;
  doAction: (action: Action) => void;
  onOpenTools: () => void;
  onGoSeats: () => void;
}) {
  const styles = useStyles();
  return (
    <Card style={styles.panel}>
      <SpeechTimer game={game} clock={speechClock} />
      <View style={styles.dayTools}>
        <Text style={styles.toolsLabel}>白天工具</Text>
        <View style={styles.toolRow}>
          <Button title="自爆 / 人工裁定" variant="secondary" small onPress={onOpenTools} style={styles.flex} />
          <Button title="查看座位" variant="secondary" small onPress={onGoSeats} style={styles.flex} />
        </View>
        {game.players.some(p => p.alive && p.role === 'nine-tails') ? <HuntButton game={game} doAction={doAction} /> : null}
      </View>
    </Card>
  );
}
/** 狼美人带人出局的提示卡。 */
export function LinkPendingCard({ pending }: { pending: Game['pending'][number] }) {
  const { type } = useTheme();
  const styles = useStyles();
  return (
    <Card style={styles.panel}>
      <Text style={type.headline}>狼美人出局</Text>
      <Text style={type.body}>{pending.target ? `${pending.target} 号被魅惑，随之出局。` : '没有可带走的魅惑目标。'}</Text>
    </Card>
  );
}
