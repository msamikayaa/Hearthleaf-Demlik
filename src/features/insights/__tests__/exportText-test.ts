import i18n, { initI18n } from '@/lib/i18n';
import { INITIAL_BREW_STATE, type BrewRecord } from '@/features/brew/settle';
import { exportText } from '../exportText';

beforeAll(async () => {
  initI18n();
  await i18n.changeLanguage('en');
});

describe('journal export', () => {
  it('summarises totals, labels and recent brews', () => {
    const history = [
      {
        day: '2026-12-10',
        minutes: 25,
        result: 'completed',
        intent: 'study',
        startedAt: '2026-12-10T09:00:00Z',
      },
      {
        day: '2026-12-09',
        minutes: 7,
        result: 'bitter',
        intent: null,
        startedAt: '2026-12-09T09:00:00Z',
      },
    ] as BrewRecord[];
    const text = exportText(
      { ...INITIAL_BREW_STATE, history },
      i18n.t,
      'en',
      new Date(2026, 11, 10, 12),
    );
    expect(text).toContain('Finished brews: 1 · phone-free minutes: 32');
    expect(text).toContain('- Study: 25');
    expect(text).toContain('- No label: 7');
    expect(text).toContain('The tea turned bitter');
  });
});
