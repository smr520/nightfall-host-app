import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import App from '../App';
import { HomeScreen } from '../src/ui/HomeScreen';
import { HostLockGate } from '../src/ui/HostLockGate';

jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'sha256' },
  randomUUID: jest.fn(() => '12345678-1234-4234-8234-123456789012'),
  digestStringAsync: jest.fn(async (_algorithm: string, input: string) => (input.endsWith(':2468') ? 'a' : 'b').repeat(64)),
}));
jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));
jest.mock('expo-screen-capture', () => ({ usePreventScreenCapture: jest.fn() }));
jest.mock('expo-status-bar', () => ({ StatusBar: () => null }));
jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return { SafeAreaProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>, SafeAreaView: View };
});
jest.mock('../src/storage', () => ({
  clearDamagedSession: jest.fn(),
  clearSession: jest.fn(),
  exportBackup: jest.fn(),
  exportRawData: jest.fn(async () => '{}'),
  getWarnings: jest.fn(() => []),
  persistAppRole: jest.fn(async () => undefined),
  persistPreferences: jest.fn(async () => undefined),
  persistSession: jest.fn(async () => undefined),
  readAppRole: jest.fn(async () => 'host'),
  readHistory: jest.fn(async () => []),
  readPreferences: jest.fn(async () => ({
    hostingMode: 'standard',
    hostPin: { salt: '12345678-1234-4234-8234-123456789012', hash: 'a'.repeat(64) },
  })),
  readSession: jest.fn(async () => null),
  restoreBackup: jest.fn(),
  retryPersistSession: jest.fn(async () => undefined),
}));

describe('app-level host lock', () => {
  it('requires the configured host PIN at launch and again when cancelling a phone deal', async () => {
    let renderer!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = TestRenderer.create(<App />);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(renderer.root.findByType(HostLockGate)).toBeDefined();
    expect(renderer.root.findAllByType(HomeScreen)).toHaveLength(0);

    const input = renderer.root.findByProps({ accessibilityLabel: '主持 PIN' });
    act(() => input.props.onChangeText('2468'));
    const unlock = renderer.root.findAll(node => (
      node.props.accessibilityLabel === '解锁主持端'
      && typeof node.props.onPress === 'function'
    ))[0];
    await act(async () => {
      await unlock.props.onPress();
      await Promise.resolve();
    });
    expect(renderer.root.findAllByType(HomeScreen)).toHaveLength(1);
    expect(renderer.root.findAllByType(Text).map(node => String(node.props.children)).join('\n')).not.toContain('主持端已锁定');
    const press = async (label: string) => {
      const button = renderer.root.findAll(node => node.props.accessibilityLabel === label && typeof node.props.onPress === 'function')[0];
      await act(async () => { button.props.onPress(); });
    };
    for (const label of ['新建一场对局', '下一步', '下一步', '手机随机发牌', '开始传牌', '交还主持人']) await press(label);
    expect(renderer.root.findAllByProps({ accessibilityLabel: '本局交接码' })).toHaveLength(0);
    const enter = (value: string) => act(() => renderer.root.findByProps({ accessibilityLabel: '主持 PIN' }).props.onChangeText(value));
    enter('1357');
    await press('验证并取消发牌');
    expect(renderer.root.findAllByProps({ accessibilityLabel: '手机随机发牌' })).toHaveLength(0);
    enter('2468');
    await press('验证并取消发牌');
    expect(renderer.root.findAllByProps({ accessibilityLabel: '手机随机发牌' }).length).toBeGreaterThan(0);
    act(() => renderer.unmount());
  }, 30000);
});
