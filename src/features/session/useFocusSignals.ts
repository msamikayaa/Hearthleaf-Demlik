import { useCallback, useEffect, useState } from 'react';
import { SteepFocus, type FocusSignal } from 'steep-focus';

import { classifyAway, type AwayOutcome } from './away';

export type ProbeEntry = { signal: FocusSignal; outcome?: AwayOutcome };

/** Live view of native focus signals, used by the developer probe screen. */
export function useFocusSignals() {
  const [entries, setEntries] = useState<ProbeEntry[]>(() =>
    (SteepFocus?.getSignals() ?? []).map((signal) => ({ signal })),
  );

  useEffect(() => {
    if (!SteepFocus) return;
    const sub = SteepFocus.addListener('onSignal', (signal) => {
      setEntries((prev) => {
        const outcome =
          signal.type === 'app_foreground'
            ? classifyAway(
                prev.map((e) => e.signal),
                signal.atMs,
              )
            : undefined;
        return [...prev, { signal, outcome }];
      });
    });
    return () => sub.remove();
  }, []);

  const clear = useCallback(() => {
    SteepFocus?.clearSignals();
    setEntries([]);
  }, []);

  return { available: SteepFocus !== null, entries, clear };
}
