import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { createGame } from '../src/game/engine';
import { BOARD_LIBRARY, boardSeats } from '../src/game/boards';
import { DEFAULT_RULES } from '../src/game/config';
import { emptyDraft } from '../src/ui/game/draft';
import { HostPage } from '../src/ui/game/HostPage';
import { MotionProvider } from '../src/ui/motion';
import type { SpeechClock } from '../src/hooks/useSpeechClock';
import type { Game } from '../src/game/types';

const clock: SpeechClock = {
  speaker: null, remaining: 120, running: false, direction: 1,
  toggleDirection: jest.fn(), select: jest.fn(), toggle: jest.fn(), reset: jest.fn(),
};

const board = BOARD_LIBRARY.find(item => item.id === '12-guard')!;

function fixture(): Game {
  return createGame('夜间进度', board.name, boardSeats(board).map((role, index) => ({ name: `P${index + 1}`, role })), { ...DEFAULT_RULES, ...(board.rules ?? {}) });
}

function render(game: Game) {
  const draft = emptyDraft('night-rail', game);
  const scroll = React.createRef<any>();
  let renderer!: TestRenderer.ReactTestRenderer;
  act(() => {
    renderer = TestRenderer.create(
      <MotionProvider>
        <HostPage
          game={game}
          stage={game.stage}
          draft={draft}
          patch={jest.fn()}
          doAction={jest.fn()}
          scroll={scroll}
          footer={null}
          view={{ compact: false, showRoles: false, error: '', activeVoter: null, speechClock: clock, hostTextSize: 'standard' }}
          actions={{ onOpenTools: jest.fn(), onGoSeats: jest.fn(), onGoLog: jest.fn(), onTemporarySpeech: jest.fn(), onNote: jest.fn() }}
        />
      </MotionProvider>,
    );
  });
  return renderer;
}

describe('night progress rail', () => {
  it('shows the night order with the current step highlighted', () => {
    const game = fixture();
    const renderer = render(game);
    const rail = renderer.root.findAll(node => typeof node.props.accessibilityLabel === 'string' && node.props.accessibilityLabel.startsWith('夜间行动进度'))[0];
    expect(rail).toBeDefined();
    expect(rail.props.accessibilityLabel).toContain(`第 1 / ${game.nightCalls.length} 步`);
    act(() => renderer.unmount());
  });

  it('hides the rail once the game reaches daytime', () => {
    const game = { ...fixture(), stage: 'discussion' as const };
    const renderer = render(game);
    expect(renderer.root.findAll(node => typeof node.props.accessibilityLabel === 'string' && node.props.accessibilityLabel.startsWith('夜间行动进度'))).toHaveLength(0);
    act(() => renderer.unmount());
  });
});