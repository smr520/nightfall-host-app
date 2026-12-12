import React, { useEffect, useState } from 'react';
import { Animated, AppState, Platform, ScrollView, Text, View, Vibration } from 'react-native';
import type { Role } from '../../game/types';
import { boardSeats, type Board } from '../../game/boards';
import { drawJingchengTreasure } from '../../game/jingcheng-draw';
import { ROLES } from '../../game/roles';
import { Button, PageHeader } from '../kit';
import { Alert } from '../alert';
import { useTheme } from '../appearance';
import { Crest } from '../Crest';
import { useAnimatedScalar, useReduceMotion } from '../motion';
import { enamel, motionTokens } from '../../theme';
import { useStyles } from './styles';

function deal(board: Board) {
  if (board.deck) {
    const draw = drawJingchengTreasure();
    return draw.roles.map(role => ({ role, camp: role === 'treasure-master' ? draw.treasureCamp : ROLES[role].camp, note: role === 'treasure-master' ? `底牌：${draw.reserve.map(card => ROLES[card].name).join('、')}` : '' }));
  }
  const cards = boardSeats(board).map(role => ({ role, camp: ROLES[role].camp, note: '' }));
  for (let end = cards.length - 1; end > 0; end--) {
    const next = Math.floor(Math.random() * (end + 1));
    [cards[end], cards[next]] = [cards[next], cards[end]];
  }
  return cards;
}

export type Face = { role: Role; camp: typeof ROLES[Role]['camp']; note: string };

export function PassCards(props: { board: Board; onDone: () => void } | {
  faces: Face[];
  handBack: (complete: boolean, resume: () => void) => React.ReactElement;
}) {
  const styles = useStyles();
  const { colors, type } = useTheme();
  const [waiting, setWaiting] = useState(false);
  const [cards, setCards] = useState<Face[]>(() => 'faces' in props ? props.faces : deal(props.board));
  const [paused, setPaused] = useState(false);
  const [open, setOpen] = useState(false);
  const [total] = useState(cards.length);
  const reduce = useReduceMotion();
  const flip = useAnimatedScalar(open ? 1 : 0, motionTokens.base);
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setWaiting(false), 450);
    return () => clearTimeout(timer);
  }, [waiting]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => { if (state !== 'active') setOpen(false); });
    return () => sub.remove();
  }, []);
  const seat = total - cards.length + 1;
  const card = cards[0];
  const finishSeat = () => { setOpen(false); setWaiting(true); setCards(cards.slice(1)); };
  const reveal = () => {
    if (waiting) return;
    if (Platform.OS === 'android' && !reduce) Vibration.vibrate(16);
    setOpen(true);
  };
  if ('handBack' in props && (!card || paused)) return props.handBack(!card, () => setPaused(false));
  const quit = () => 'handBack' in props ? setPaused(true) : Alert.alert('结束传牌？', '未查看的牌会被移除。重新开始会重新洗牌。', [
    { text: '继续传牌', style: 'cancel' }, { text: '结束传牌', style: 'destructive', onPress: props.onDone },
  ]);
  if (!card && 'onDone' in props) return <ScrollView contentContainerStyle={styles.passPage}>
    <PageHeader title="全桌已看完" note="本次牌面已移除。拿回自己的手机后，可以开始记笔记。" />
    <Button title="返回玩家笔记" onPress={props.onDone} />
  </ScrollView>;
  const accent = card.camp === 'wolf' ? colors.wolf : card.camp === 'third' ? colors.clay : colors.accent;
  return <View style={{ flex: 1, width: '100%', maxWidth: 456, alignSelf: 'center', padding: 24, gap: 16 }}>
    <View style={styles.sectionHead}>
      <Text style={type.callout}>夜幕 · {open ? '仅本人可见' : '牌面已遮蔽'}</Text>
      <Text style={type.numeric}>{String(seat).padStart(2, '0')} / {total}</Text>
    </View>
    <ScrollView key={`card-${seat}-${open}`} style={styles.flex} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingVertical: 8 }}>
      <Animated.View style={[{ padding: 8, backgroundColor: open ? colors.surface : enamel.ink, borderWidth: 1, borderColor: open ? colors.line : enamel.rim, borderRadius: 18 }, open && !reduce && { transform: [{ perspective: 800 }, { rotateY: flip.interpolate({ inputRange: [0, 1], outputRange: ['65deg', '0deg'] }) }] }]}>
        <View style={{ minHeight: 388, justifyContent: 'center', alignItems: 'center', gap: 16, borderWidth: 1, borderColor: open ? colors.line : enamel.rim, borderRadius: 12, padding: 24 }}>
          <Text style={[type.callout, { letterSpacing: 2, color: open ? colors.textSecondary : enamel.pearl }]}>第 {seat} 号座位</Text>
          {open ? <>
            <Crest role={card.role} tint={accent} size={136} />
            <Text accessibilityRole="header" style={type.display}>{ROLES[card.role].name}</Text>
            <Text style={[type.headline, { color: accent }]}>{card.camp === 'wolf' ? '狼人阵营' : card.camp === 'third' ? '第三方阵营' : '好人阵营'}</Text>
            <Text style={[type.body, { textAlign: 'center' }]}>{ROLES[card.role].tagline}</Text>
            {card.note ? <Text style={type.callout}>{card.note}</Text> : null}
          </> : <>
            <Crest size={168} tint={enamel.foil} />
            <Text accessibilityRole="header" style={[type.title2, { color: enamel.pearl }]}>请交给 {seat} 号本人</Text>
            <Text style={[type.footnote, { color: enamel.pearl }]}>确认屏幕只朝向自己，再翻牌。</Text>
          </>}
        </View>
      </Animated.View>
    </ScrollView>
    {open ? <Text style={[type.callout, { textAlign: 'center' }]}>{cards.length === 1 ? '最后一位，看完请遮蔽并结束传牌。' : '看完请先遮蔽，再把手机交给下一位。'}</Text> : <Button title={'handBack' in props ? '交还主持人' : '退出传牌'} variant="ghost" small onPress={quit} />}
    <Button key={`action-${seat}-${open}`} title={open ? '看完了，遮蔽' : `我是 ${seat} 号，查看身份`} accessibilityLabel={open ? '遮蔽并结束本座查看' : undefined} disabled={!open && waiting} onPress={open ? finishSeat : reveal} />
  </View>;
}
