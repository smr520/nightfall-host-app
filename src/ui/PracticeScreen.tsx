import { useState } from 'react';
import { redoSession, undoSession } from '../game/session';
import type { Action, Game, Session } from '../game/types';
import { GameScreen } from './GameScreen';
import { lesson, practiceStep, rehearsal } from './game/rehearsal';
import { errorText } from './error-text';

export function PracticeScreen({ onBack, onReference }: { onBack: () => void; onReference: (game: Game) => void }) {
  const [session, setSession] = useState(rehearsal);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const restore = (next: Session | null | undefined) => {
    if (!next) return;
    setError(''); setSession(next); setRevision(n => n + 1);
  };
  const play = (actions: Action[], demo = false) => {
    try {
      const next = practiceStep(session, actions);
      if (demo) restore(next);
      else { setSession(next); setError(''); }
      return true;
    } catch (e) { setError(errorText(e, '请核对本步选择。')); return false; }
  };
  const step = lesson(session.current);
  return <GameScreen game={session.current} selectionRevision={revision} error={error}
    practice={{ tip: step?.tip ?? '请按本步提示操作，或撤回到上一环节。', show: step ? () => play(step.actions, true) : undefined }}
    canUndo={!!session.undo.length} canRedo={!!session.redo.length}
    onUndo={() => restore(undoSession(session))} onRedo={() => restore(redoSession(session))}
    onOpenReference={() => onReference(session.current)} onBack={onBack} onReset={onBack}
    onRematch={() => restore(rehearsal())} dispatch={action => play([action])} />;
}
