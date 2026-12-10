import { fireEvent, render, screen } from '@testing-library/react-native';

import Settings from '../../../../app/(tabs)/settings';
import { useBrewStore } from '@/features/brew/brewStore';
import i18n, { initI18n } from '@/lib/i18n';
import { useSettingsStore } from '../settingsStore';

const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), replace: (p: string) => mockReplace(p) },
}));
jest.mock('expo-haptics', () => ({ selectionAsync: jest.fn(() => Promise.resolve()) }));
jest.mock('@/features/brew/notifications', () => ({
  cancelAllNotifications: jest.fn(() => Promise.resolve()),
  requestNotificationPermission: jest.fn(() => Promise.resolve(true)),
  syncReminder: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/lib/analytics', () => ({ resetAnalytics: jest.fn(), track: jest.fn() }));

beforeAll(async () => {
  initI18n();
  await i18n.changeLanguage('en');
});

describe('Settings screen', () => {
  it('turns the daily reminder on at 17:00 and lets the hour change', async () => {
    useSettingsStore.setState({ reminderHour: null });
    await render(<Settings />);
    await fireEvent(screen.getByTestId('reminder-toggle'), 'valueChange', true);
    expect(useSettingsStore.getState().reminderHour).toBe(17);
    await fireEvent.press(await screen.findByText('08:00'));
    expect(useSettingsStore.getState().reminderHour).toBe(8);
  });

  it('deletes all data only after confirming', async () => {
    useBrewStore.setState({ resources: { leaves: 40, brick: 1, wood: 0, seed: 0, fabric: 0 } });
    useSettingsStore.setState({ onboarded: true, reminderHour: 8 });
    await render(<Settings />);
    await fireEvent.press(screen.getByTestId('delete-data'));
    expect(useBrewStore.getState().resources.leaves).toBe(40);
    await fireEvent.press(screen.getByTestId('delete-yes'));
    expect(useBrewStore.getState().resources.leaves).toBe(0);
    expect(useSettingsStore.getState().onboarded).toBe(false);
    expect(useSettingsStore.getState().reminderHour).toBeNull();
    expect(mockReplace).toHaveBeenCalledWith('/');
  });
});
