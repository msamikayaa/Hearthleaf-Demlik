import { orderForDay, orderMatches } from '../orders';

describe('guest orders', () => {
  it('is deterministic per day', () => {
    expect(orderForDay('2026-12-09')).toEqual(orderForDay('2026-12-09'));
  });

  it('varies across days', () => {
    const days = Array.from({ length: 30 }, (_, i) => `2026-11-${`${i + 1}`.padStart(2, '0')}`);
    const guests = new Set(days.map((d) => orderForDay(d).guest));
    expect(guests.size).toBeGreaterThan(1);
  });

  it('accepts longer brews than asked and the right day part', () => {
    const order = { day: 'd', guest: 'mira', band: 'steady', dayPart: 'evening' } as const;
    expect(
      orderMatches(order, { day: 'd', band: 'long', dayPart: 'evening', completed: true }),
    ).toBe(true);
    expect(
      orderMatches(order, { day: 'd', band: 'short', dayPart: 'evening', completed: true }),
    ).toBe(false);
    expect(
      orderMatches(order, { day: 'd', band: 'long', dayPart: 'morning', completed: true }),
    ).toBe(false);
    expect(
      orderMatches(order, { day: 'x', band: 'long', dayPart: 'evening', completed: true }),
    ).toBe(false);
    expect(
      orderMatches(order, { day: 'd', band: 'long', dayPart: 'evening', completed: false }),
    ).toBe(false);
  });

  it('accepts any time when no day part is asked', () => {
    const order = { day: 'd', guest: 'ines', band: 'short', dayPart: null } as const;
    expect(
      orderMatches(order, { day: 'd', band: 'short', dayPart: 'night', completed: true }),
    ).toBe(true);
  });
});
