import { fireEvent, render, screen } from '@testing-library/react-native';

import Journal from '../../../../app/(tabs)/journal';
import { useBrewStore } from '@/features/brew/brewStore';
import type { BrewRecord } from '@/features/brew/settle';
import i18n, { initI18n } from '@/lib/i18n';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

beforeAll(async () => {
  initI18n();
  await i18n.changeLanguage('en');
});

describe('Journal screen', () => {
  it('shows calendar, focus breakdown and earned badges', async () => {
    const today = new Date();
    const day = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
      today.getDate(),
    ).padStart(2, '0')}`;
    useBrewStore.setState({
      history: [
        {
          day,
          minutes: 25,
          result: 'completed',
          intent: 'study',
          startedAt: today.toISOString(),
          blend: null,
        } as unknown as BrewRecord,
      ],
      badges: { first_brew: day },
    });
    await render(<Journal />);
    expect(screen.getByText('Study')).toBeTruthy();
    expect(screen.getByText('1 of 19 earned')).toBeTruthy();
    expect(screen.getByText('★ First glass')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Previous month' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Next month' }));
  });
});
