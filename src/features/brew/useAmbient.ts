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

/** Soft samovar simmer while brewing, if the player turned it on. */
export function useAmbient(active: boolean) {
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
}
