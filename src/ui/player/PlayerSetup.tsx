import { useTheme } from '../appearance';
import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { BOARD_LIBRARY, boardRoles, type Board } from '../../game/boards';
import { ROLES, type Role } from '../../game/roles';
import { Button, Chip, InlineError, Sheet } from '../kit';
import { Crest } from '../Crest';
import { Icon } from '../Icon';
import { MotionPressable } from '../motion';
import { useResponsive } from '../responsive';
import { PlayerBoardPickerSheet } from './PlayerBoardPickerSheet';
import { RoleChoiceList } from './RoleChoiceList';
import { PassCards } from './PassCards';
import { useStyles } from './styles';
import { errorText } from '../error-text';

function PlayerRolePickerSheet({ visible, board, selected, onSelect, onClose }: {
  visible: boolean;
  board: Board;
  selected: Role | null;
  onSelect: (role: Role) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const roles = boardRoles(board);

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="选择你的身份"
      subtitle={`只显示「${board.name}」中的 ${roles.length} 张身份`}
    >
      <RoleChoiceList
        roles={roles}
        selected={selected}
        onSelect={role => {
          onSelect(role);
          setQuery('');
          onClose();
        }}
        query={query}
        onQueryChange={setQuery}
        showSearch={roles.length > 10}
        searchLabel="搜索本板身份"
        accessibilityPrefix="选择身份"
      />
    </Sheet>
  );
}

export function PlayerSetup({ onCreate, onOpenReference, onPassingChange }: {
  onPassingChange?: (passing: boolean) => void;
  onCreate: (input: { boardId: string; boardName: string; gameName: string; playerCount: number; ownSeat: number; ownRole: Role }) => void;
  onOpenReference?: (context: { roles: Role[]; initialRole?: Role }) => void;
}) {
  const { colors, type } = useTheme();
  const styles = useStyles();
  const responsive = useResponsive();
  const [board, setBoard] = useState(BOARD_LIBRARY[0]);
  const [boardOpen, setBoardOpen] = useState(false);
  const [ownSeat, setOwnSeat] = useState<number | null>(null);
  const [ownRole, setOwnRole] = useState<Role | null>(null);
  const [gameName, setGameName] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSession, setPickerSession] = useState(0);
  const [error, setError] = useState('');
  const [passing, setPass] = useState(false);
  const setPassing = (value: boolean) => { setPass(value); onPassingChange?.(value); };
  const roles = boardRoles(board);

  const chooseBoard = (next: Board) => {
    setBoard(next);
    setBoardOpen(false);
    if (ownSeat !== null && ownSeat > next.playerCount) setOwnSeat(null);
    if (ownRole !== null && !boardRoles(next).includes(ownRole)) setOwnRole(null);
  };

  const start = () => {
    if (ownSeat === null || ownRole === null) {
      setError('先选择你的座位和身份');
      return;
    }
    try {
      onCreate({
        boardId: board.id,
        boardName: board.name,
        gameName,
        playerCount: board.playerCount,
        ownSeat,
        ownRole,
      });
    } catch (reason) {
      setError(errorText(reason, '无法创建玩家笔记'));
    }
  };

  if (passing) return <PassCards board={board} onDone={() => setPassing(false)} />;
  return (
    <ScrollView
      contentContainerStyle={[styles.scrollContent, {
        paddingHorizontal: responsive.gutter,
        width: '100%',
        maxWidth: responsive.maxReadingWidth,
        alignSelf: 'center',
      }]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.hero}>
        <Text accessibilityRole="header" style={type.title}>今晚玩什么？</Text>
        <MotionPressable accessibilityRole="button" accessibilityLabel={`选择板子：${board.name}`} onPress={() => setBoardOpen(true)} style={styles.boardLink}>
          <View style={styles.sectionHead}>
            <View style={styles.flex}><Text style={type.caption}>本局板子 · {board.playerCount} 人</Text><Text style={type.title2}>{board.name}</Text></View>
            <Text style={[type.callout, { color: colors.accent }]}>换板子</Text><Icon name="chevron-right" size={18} color={colors.accent} />
          </View>
          <Text style={styles.footnote}>{board.deck ? '含底牌 · 按本板规则抽取' : roles.map(role => ROLES[role].name + (board.counts[role] > 1 ? ` ×${board.counts[role]}` : '')).join(' · ')}</Text>
        </MotionPressable>
      </View>
      <View style={{ gap: 12 }}>
        <View style={styles.sectionHead}>
          <Crest size={48} />
          <View style={styles.flex}><Text accessibilityRole="header" style={type.headline}>共用手机发牌</Text><Text style={type.footnote}>随机洗牌，从 1 号开始。看完遮蔽再交接。</Text></View>
        </View>
        <Button title="按座号传阅身份牌" onPress={() => { setOwnRole(null); setOwnSeat(null); setPassing(true); }} />
      </View>

      <View style={styles.card}>
        <View style={styles.sectionHead}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>我的私人笔记</Text>
          <Text style={styles.caption}>{ownSeat === null ? '未选择' : `${ownSeat} 号`}</Text>
        </View>
        <Text style={styles.footnote}>已有身份牌？选你的座位，再登记身份。笔记只保存在本机，不会读取主持人的对局。</Text>
        <View style={styles.seatGrid}>
          {Array.from({ length: board.playerCount }, (_, index) => index + 1).map(seat => (
            <MotionPressable
              key={seat} popSelected={ownSeat === seat}
              accessibilityRole="button"
              accessibilityLabel={`我的座位 ${seat} 号`}
              accessibilityState={{ selected: ownSeat === seat }}
              onPress={() => setOwnSeat(seat)}
              style={({ pressed }) => [styles.seatButton, ownSeat === seat && styles.seatButtonActive, pressed && { opacity: 0.65 }]}
            >
              <Text style={[styles.seatText, ownSeat === seat && styles.seatTextActive]}>{seat}{ownSeat === seat ? ' ✓' : ''}</Text>
            </MotionPressable>
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>你的身份</Text>
          {ownRole ? <Chip>{ROLES[ownRole].name}</Chip> : null}
        </View>
        {ownRole ? <Text style={styles.roleTagline}>{ROLES[ownRole].tagline}</Text> : null}
        <Button
          title={ownRole ? '更换身份' : '选择身份'}
          variant="secondary"
          onPress={() => {
            setPickerSession(value => value + 1);
            setPickerOpen(true);
          }}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>对局名称（可选）</Text>
        <TextInput
          accessibilityLabel="玩家对局名称"
          value={gameName}
          onChangeText={setGameName}
          placeholder="例如：周五固定局"
          placeholderTextColor={colors.textTertiary}
          style={styles.input}
          maxLength={24}
        />
      </View>

      {error ? <InlineError>{error}</InlineError> : null}
      <Button title="开始记录" onPress={start} disabled={ownSeat === null || ownRole === null} style={styles.primary} />
      {onOpenReference ? <Button title="查看规则与角色" variant="ghost" onPress={() => onOpenReference({ roles, initialRole: ownRole ?? undefined })} /> : null}

      <PlayerRolePickerSheet
        key={`role-${board.id}-${pickerSession}`}
        visible={pickerOpen}
        board={board}
        selected={ownRole}
        onSelect={setOwnRole}
        onClose={() => setPickerOpen(false)}
      />
      <PlayerBoardPickerSheet
        visible={boardOpen}
        selectedId={board.id}
        onSelect={chooseBoard}
        onClose={() => setBoardOpen(false)}
      />
    </ScrollView>
  );
}
