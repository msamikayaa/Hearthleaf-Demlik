const mockUpdateWidget = jest.fn();
jest.mock('steep-focus', () => ({
  SteepFocus: { updateWidget: (...a: unknown[]) => mockUpdateWidget(...a) },
}));

// eslint-disable-next-line import/first
import type { BrewRecord } from '@/features/brew/settle';
// eslint-disable-next-line import/first
import { syncWidget, widgetSnapshot } from '../widget';

const rec = (day: string, minutes: number, result: BrewRecord['result'] = 'completed') =>
  ({ id: `${day}-${minutes}`, day, minutes, result, startedAt: `${day}T10:00:00` }) as BrewRecord;

describe('widget snapshot', () => {
  const now = new Date(2026, 11, 10, 15);

  it('counts today’s completed cups, all phone-free minutes and the streak', () => {
    const history = [
      rec('2026-12-10', 25),
      rec('2026-12-10', 10, 'bitter'),
      rec('2026-12-10', 50),
      rec('2026-12-09', 25),
    ];
    expect(widgetSnapshot(history, now)).toEqual({
      streak: 2,
      lastBrewDay: '2026-12-10',
      todayCups: 2,
      todayMinutes: 85,
      dayKey: '2026-12-10',
    });
  });

  it('is empty for a new player', () => {
    expect(widgetSnapshot([], now)).toEqual({
      streak: 0,
      lastBrewDay: '',
      todayCups: 0,
      todayMinutes: 0,
      dayKey: '2026-12-10',
    });
  });

  it('passes the numbers and language to the native widget', () => {
    syncWidget([rec('2026-12-10', 25)], 'tr', now);
    expect(mockUpdateWidget).toHaveBeenCalledWith(1, '2026-12-10', 1, 25, '2026-12-10', 'tr');
  });
});
