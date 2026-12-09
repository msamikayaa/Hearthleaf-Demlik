import { createMMKV } from 'react-native-mmkv';
import type { StateStorage } from 'zustand/middleware';

/** Single on-device key-value store. Game state, settings and consent live here. */
export const storage = createMMKV({ id: 'semaver' });

/** Adapter so Zustand `persist` can write to MMKV synchronously. */
export const zustandStorage: StateStorage = {
  getItem: (name) => storage.getString(name) ?? null,
  setItem: (name, value) => storage.set(name, value),
  removeItem: (name) => {
    storage.remove(name);
  },
};
