import { useState } from 'react';
import type { AppRole } from '../storage';
import type { HostPreferences } from '../game/preferences';

/**
 * 主持端的 PIN 锁状态。解锁只保留在内存里：刷新、重开或切换身份后重新上锁。
 * PIN 的加盐哈希与校验仍由偏好设置 hook 负责。
 */
export function useHostLock({ appRole, hostPin, verifyHostPin, setHostPin, clearHostPin, onLock }: {
  appRole: AppRole | null;
  hostPin: HostPreferences['hostPin'];
  verifyHostPin: (pin: string) => Promise<boolean>;
  setHostPin: (pin: string) => Promise<void>;
  clearHostPin: () => Promise<void>;
  onLock: () => void;
}) {
  const [hostUnlocked, setHostUnlocked] = useState(false);
  const hostLocked = appRole === 'host' && !!hostPin && !hostUnlocked;

  const relock = () => setHostUnlocked(false);
  const unlockHost = async (pin: string) => {
    const valid = await verifyHostPin(pin);
    if (valid) setHostUnlocked(true);
    return valid;
  };
  const saveHostPin = async (pin: string) => {
    await setHostPin(pin);
    setHostUnlocked(false);
  };
  const removeHostPin = async () => {
    await clearHostPin();
    setHostUnlocked(true);
  };
  const lockHostNow = () => {
    onLock();
    setHostUnlocked(false);
  };

  return { hostLocked, relock, unlockHost, saveHostPin, removeHostPin, lockHostNow };
}