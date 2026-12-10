import React, { useEffect, useState } from 'react';
import { AppState, ScrollView, Text, View } from 'react-native';
import { boardSeats, type Board } from '../../game/boards';
import { drawJingchengTreasure } from '../../game/jingcheng-draw';
import { ROLES } from '../../game/roles';
import { Button, PageHeader, SeatToken } from '../kit';
import { styles } from './styles';

function deal(board: Board) {
  if (board.deck) {
    const draw = drawJingchengTreasure();
    return draw.roles.map(role => ({ role, note: role === 'treasure-master' ? `底牌：${draw.reserve.map(card => ROLES[card].name).join('、')}` : '' }));
  }
  const cards = boardSeats(board).map(role => ({ role, note: '' }));
  for (let end = cards.length - 1; end > 0; end--) {
    const next = Math.floor(Math.random() * (end + 1));
    [cards[end], cards[next]] = [cards[next], cards[end]];
  }
  return cards;
}

export function PassCards({ board, onDone }: { board: Board; onDone: () => void }) {
  const [cards, setCards] = useState(() => deal(board));
  const [open, setOpen] = useState(false);
  const [total] = useState(cards.length);
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => { if (state !== 'active') setOpen(false); });
    return () => sub.remove();
  }, []);
  const seat = total - cards.length + 1;
  const card = cards[0];
  const finishSeat = () => { setOpen(false); setCards(cards.slice(1)); };
  return <ScrollView contentContainerStyle={styles.passPage}>
    <PageHeader title={card ? open ? '你的身份牌' : '牌面已遮蔽' : '全桌已看完'} note={card ? `请将手机交给 ${seat} 号本人。` : '本次牌面已移除。拿回自己的手机后，可以开始记笔记。'} />
    {card ? <View style={styles.card}>
      <SeatToken seat={seat} />
      {open ? <><Text accessibilityRole="header" style={styles.roleName}>{ROLES[card.role].name}</Text><Text style={styles.footnote}>{ROLES[card.role].tagline}</Text>{card.note ? <Text style={styles.footnote}>{card.note}</Text> : null}</> : <Text style={styles.footnote}>拿稳手机，确认旁人看不到屏幕后再翻牌。</Text>}
      <Button title={open ? '遮蔽并结束本座查看' : `我是 ${seat} 号，查看身份`} onPress={open ? finishSeat : () => setOpen(true)} />
    </View> : <Button title="返回玩家笔记" onPress={onDone} />}
  </ScrollView>;
}
