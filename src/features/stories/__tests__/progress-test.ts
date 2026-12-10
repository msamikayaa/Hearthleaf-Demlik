import { activeGuest, unlockForBrew, unreadCount } from '../progress';

describe('story progress', () => {
  it('prefers the chosen guest while they have pages', () => {
    expect(activeGuest(['mira', 'tomas'], 'mira', {})).toBe('mira');
    expect(activeGuest(['mira', 'tomas'], 'mira', { mira: 12 })).toBe('tomas');
  });

  it('ignores a chosen guest who has not arrived', () => {
    expect(activeGuest(['mira'], 'ines', {})).toBe('mira');
  });

  it('falls back to the most recently arrived guest with pages left', () => {
    expect(activeGuest(['mira', 'tomas', 'ines'], null, {})).toBe('ines');
    expect(activeGuest(['mira', 'tomas', 'ines'], null, { ines: 12 })).toBe('tomas');
    expect(activeGuest(['mira'], null, { mira: 12 })).toBeNull();
  });

  it('opens one page per completed brew, a bonus when all stories are read', () => {
    expect(unlockForBrew(true, ['mira'], null, { mira: 3 })).toEqual({
      kind: 'page',
      guest: 'mira',
      index: 3,
    });
    expect(unlockForBrew(false, ['mira'], null, {})).toEqual({ kind: 'none' });
    expect(unlockForBrew(true, [], null, {})).toEqual({ kind: 'none' });
    expect(unlockForBrew(true, ['mira'], null, { mira: 12 })).toEqual({ kind: 'bonus' });
  });

  it('counts unread pages', () => {
    expect(unreadCount({ mira: 4 }, { mira: 1 }, 'mira')).toBe(3);
    expect(unreadCount({}, {}, 'tomas')).toBe(0);
  });
});
