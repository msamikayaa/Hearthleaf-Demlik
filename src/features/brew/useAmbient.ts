import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { useEffect } from 'react';

import { useSettingsStore } from '@/features/settings/settingsStore';

const SIMMER = require('../../../assets/sounds/simmer.wav') as number;

let player: AudioPlayer | null = null;

function simmer(): AudioPlayer {
  if (!player) {
    player = createAudioPlayer(SIMMER);
    player.loop = true;
    player.volume = 0.6;
  }
  return player;
}

export const AMBIENT_VOLUME = 0.6;

/**
 * Soft samovar simmer while brewing, if the player turned it on. `volume`
 * can change while playing (the night brew fades it out).
 */
export function useAmbient(active: boolean, volume = AMBIENT_VOLUME) {
  const enabled = useSettingsStore((s) => s.ambient);
  useEffect(() => {
    if (!active || !enabled) {
      player?.pause();
      return;
    }
    void setAudioModeAsync({ playsInSilentMode: false, shouldPlayInBackground: false }).catch(
      () => {},
    );
    const p = simmer();
    p.play();
    return () => p.pause();
  }, [active, enabled]);
  useEffect(() => {
    if (player) player.volume = Math.max(0, Math.min(1, volume));
  }, [volume]);
}

/** Night brew: the simmer fades to silence over the first ten minutes. */
export function nightVolume(elapsedMs: number, fadeMs = 10 * 60_000): number {
  const left = 1 - Math.max(0, elapsedMs) / fadeMs;
  return Math.round(AMBIENT_VOLUME * Math.max(0, left) * 100) / 100;
}
