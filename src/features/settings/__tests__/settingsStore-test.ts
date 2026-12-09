import { useSettingsStore } from '../settingsStore';

describe('settings store', () => {
  it('defaults to privacy-friendly opt-out consent, not yet decided', () => {
    const { consent } = useSettingsStore.getState();
    expect(consent.analytics).toBe(false);
    expect(consent.crashReports).toBe(false);
    expect(consent.decidedAt).toBeUndefined();
  });

  it('stamps the time when consent is decided', () => {
    useSettingsStore.getState().setConsent({ analytics: true, crashReports: false });
    const { consent } = useSettingsStore.getState();
    expect(consent.analytics).toBe(true);
    expect(consent.decidedAt).toEqual(expect.any(String));
  });

  it('toggles sound settings', () => {
    const before = useSettingsStore.getState().music;
    useSettingsStore.getState().toggle('music');
    expect(useSettingsStore.getState().music).toBe(!before);
  });
});
