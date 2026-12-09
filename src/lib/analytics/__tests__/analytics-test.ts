import { useSettingsStore } from '@/features/settings/settingsStore';
import { minutesBucket } from '../events';
import { track } from '../index';

describe('minutesBucket', () => {
  it.each([
    [0, '<15'],
    [14, '<15'],
    [25, '15-29'],
    [50, '30-59'],
    [90, '60-119'],
    [180, '120+'],
  ])('%i min → %s', (min, bucket) => {
    expect(minutesBucket(min)).toBe(bucket);
  });
});

describe('track', () => {
  it('does nothing without consent or a key (offline-safe)', () => {
    useSettingsStore.setState({ consent: { analytics: false, crashReports: false } });
    expect(() => track({ name: 'app_opened' })).not.toThrow();
    useSettingsStore.setState({ consent: { analytics: true, crashReports: false } });
    expect(() => track({ name: 'app_opened' })).not.toThrow();
  });
});
