import { NativeModule, requireOptionalNativeModule } from 'expo';

import type { FocusSignal, SteepFocusEvents } from './SteepFocus.types';

declare class SteepFocusNativeModule extends NativeModule<SteepFocusEvents> {
  elapsedRealtimeMs(): number;
  bootCount(): number;
  isInteractive(): boolean;
  isDeviceLocked(): boolean;
  getSignals(): FocusSignal[];
  clearSignals(): void;
  /** Push today's numbers to the home-screen widget (Android). */
  updateWidget(
    streak: number,
    lastBrewDay: string,
    todayCups: number,
    todayMinutes: number,
    dayKey: string,
    lang: string,
  ): void;
  /** True when the launcher supports adding the widget from inside the app. */
  canPinWidget(): boolean;
  /** Opens the launcher's "add widget" dialog; false when unsupported. */
  requestPinWidget(): boolean;
}

/**
 * Null on platforms without the native implementation (iOS until phase 2,
 * web, Jest). Callers must handle null and fall back to "unknown".
 */
export const SteepFocus = requireOptionalNativeModule<SteepFocusNativeModule>('SteepFocus');

export type { FocusSignal, SignalType, SteepFocusEvents } from './SteepFocus.types';
