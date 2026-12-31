import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { AppearanceProvider } from '../src/ui/appearance';
import { ThemeButton } from '../src/ui/kit';
import { MotionProvider } from '../src/ui/motion';

jest.mock('expo-sqlite/kv-store', () => ({
  __esModule: true,
  default: { getItem: jest.fn().mockResolvedValue(null), setItem: jest.fn().mockResolvedValue(undefined) },
}));

describe('appearance cycle', () => {
  it('cycles follow-system → light → dark → follow-system from the top bar button', () => {
    let renderer!: TestRenderer.ReactTestRenderer;
    act(() => {
      renderer = TestRenderer.create(
        <MotionProvider>
          <AppearanceProvider>
            <ThemeButton />
          </AppearanceProvider>
        </MotionProvider>,
      );
    });
    const button = () => renderer.root.findAll(node => node.props.accessibilityRole === 'button' && typeof node.props.onPress === 'function' && String(node.props.accessibilityLabel).startsWith('界面外观：'))[0];
    expect(button().props.accessibilityLabel).toBe('界面外观：跟随系统，点按切换到深海靛');
    act(() => button().props.onPress());
    expect(button().props.accessibilityLabel).toBe('界面外观：深海靛，点按切换到午夜靛');
    act(() => button().props.onPress());
    expect(button().props.accessibilityLabel).toBe('界面外观：午夜靛，点按切换到跟随系统');
    act(() => button().props.onPress());
    expect(button().props.accessibilityLabel).toBe('界面外观：跟随系统，点按切换到深海靛');
    act(() => renderer.unmount());
  });
});
