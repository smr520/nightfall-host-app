import { NativeModules, Platform } from 'react-native';

type AndroidTools = {
  speak(text: string): Promise<boolean>;
  stop(): void;
  saveReport(json: string): Promise<boolean>;
};

export const androidTools: AndroidTools | undefined = Platform.OS === 'android' ? NativeModules.NightfallTools : undefined;
