jest.mock('expo-audio', () => ({ createAudioPlayer: jest.fn(), setAudioModeAsync: jest.fn() }));

// eslint-disable-next-line import/first
import { AMBIENT_VOLUME, nightVolume } from '../useAmbient';

describe('night brew simmer fade', () => {
  it('starts at the normal volume and is silent after ten minutes', () => {
    expect(nightVolume(0)).toBe(AMBIENT_VOLUME);
    expect(nightVolume(5 * 60_000)).toBe(0.3);
    expect(nightVolume(10 * 60_000)).toBe(0);
    expect(nightVolume(40 * 60_000)).toBe(0);
  });
});
