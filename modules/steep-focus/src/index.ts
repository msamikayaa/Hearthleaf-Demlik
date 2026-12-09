import { NativeModule, requireOptionalNativeModule } from 'expo';

import type { FocusSignal, SteepFocusEvents } from './SteepFocus.types';

declare class SteepFocusNativeModule extends NativeModule<SteepFocusEvents> {
  elapsedRealtimeMs(): number;
  bootCount(): number;
  isInteractive(): boolean;
  isDeviceLocked(): boolean;
  getSignals(): FocusSignal[];
  clearSignals(): void;
}

/**
 * Null on platforms without the native implementation (iOS until phase 2,
 * web, Jest). Callers must handle null and fall back to "unknown".
 */
export const SteepFocus = requireOptionalNativeModule<SteepFocusNativeModule>('SteepFocus');

export type { FocusSignal, SignalType, SteepFocusEvents } from './SteepFocus.types';
