import en from '@/lib/i18n/locales/en.json';
import tr from '@/lib/i18n/locales/tr.json';
import { INITIAL_BREW_STATE, type BrewRecord, type BrewState } from '@/features/brew/settle';
import { BADGES, awardBadges, qualifyingBadges } from '../badges';

const NOW = new Date(2026, 11, 10, 12);
const rec = (day: string, minutes: number, hour = 10, extra: Partial<BrewRecord> = {}) =>
  ({
    day,
    minutes,
    result: 'completed',
    startedAt: new Date(`${day}T${String(hour).padStart(2, '0')}:00:00`).toISOString(),
    ...extra,
  }) as BrewRecord;
const withHistory = (history: BrewRecord[], more: Partial<BrewState> = {}): BrewState => ({
  ...INITIAL_BREW_STATE,
  history,
  ...more,
});

describe('badges', () => {
  it('every badge has EN and TR copy', () => {
    for (const id of BADGES) {
      expect(en.badges[id].name).toBeTruthy();
      expect(tr.badges[id].name).toBeTruthy();
      expect(en.badges[id].how).toBeTruthy();
      expect(tr.badges[id].how).toBeTruthy();
    }
  });

  it('a fresh village qualifies for nothing', () => {
    expect(qualifyingBadges(INITIAL_BREW_STATE, NOW).size).toBe(0);
  });

  it('counts brews, minutes, long brews and time of day', () => {
    const q = qualifyingBadges(
      withHistory([rec('2026-12-10', 95, 6), rec('2026-12-09', 25, 23), rec('2026-12-08', 25)]),
      NOW,
    );
    expect([...q].sort()).toEqual(
      ['early_bird', 'first_brew', 'long_brew', 'night_owl', 'one_hour', 'streak_3'].sort(),
    );
  });

  it('village, story, journal and order badges', () => {
    const q = qualifyingBadges(
      withHistory([], {
        buildings: [
          { id: 'a', type: 'tea_stove', x: 0, y: 0, rotation: 0, level: 3 },
          { id: 'b', type: 'flower_bed', x: 3, y: 3, rotation: 0, level: 1 },
          { id: 'c', type: 'fountain', x: 5, y: 5, rotation: 0, level: 1 },
          { id: 'd', type: 'bakery', x: 7, y: 7, rotation: 0, level: 1 },
        ],
        storyProgress: { mira: 12 },
      }),
      NOW,
    );
    expect(q.has('village_4')).toBe(true);
    expect(q.has('full_grown')).toBe(true);
    expect(q.has('story_done')).toBe(true);
    expect(q.has('village_all')).toBe(false);
  });

  it('awards once and keeps badges even if history is later trimmed', () => {
    const s = withHistory([rec('2026-12-10', 25)]);
    const first = awardBadges(s, NOW, '2026-12-10');
    expect(first.newly).toEqual(['first_brew']);
    const again = awardBadges({ ...s, badges: first.badges }, NOW, '2026-12-11');
    expect(again.newly).toEqual([]);
    const trimmed = awardBadges({ ...INITIAL_BREW_STATE, badges: first.badges }, NOW, 'x');
    expect(trimmed.badges.first_brew).toBe('2026-12-10');
  });
});

describe('night and chain badges', () => {
  const now = new Date(2026, 11, 20, 12);
  it('Moonlit needs five completed night brews', () => {
    const four = [1, 2, 3, 4].map((d) => rec(`2026-12-0${d}`, 30, 22, { night: true }));
    expect(qualifyingBadges(withHistory(four), now).has('moonlit')).toBe(false);
    const five = [...four, rec('2026-12-05', 30, 22, { night: true })];
    expect(qualifyingBadges(withHistory(five), now).has('moonlit')).toBe(true);
  });

  it('Long chain needs the bonus of a finished 4-round chain', () => {
    const three = rec('2026-12-05', 25, 10, { chain: { round: 3, rounds: 3 }, chainBonus: 10 });
    expect(qualifyingBadges(withHistory([three]), now).has('chain_4')).toBe(false);
    const four = rec('2026-12-05', 25, 10, { chain: { round: 4, rounds: 4 }, chainBonus: 10 });
    expect(qualifyingBadges(withHistory([four]), now).has('chain_4')).toBe(true);
  });
});
