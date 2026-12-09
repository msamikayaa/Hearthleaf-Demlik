export type SignalType =
  | 'app_background_screen_on'
  | 'app_background_screen_off'
  | 'app_foreground'
  | 'screen_off'
  | 'screen_on'
  | 'user_present';

export type FocusSignal = {
  type: SignalType;
  /** Monotonic milliseconds since boot (Android SystemClock.elapsedRealtime). */
  atMs: number;
};

export type SteepFocusEvents = {
  onSignal: (signal: FocusSignal) => void;
};
