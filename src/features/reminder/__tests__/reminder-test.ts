import { nextReminderAt } from '../reminder';

const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m);

describe('daily reminder time', () => {
  it('fires later today when the hour is still ahead and nothing was brewed', () => {
    expect(nextReminderAt(at(10, 9), 17, false)).toEqual(at(10, 17));
  });

  it('moves to tomorrow when the hour has passed', () => {
    expect(nextReminderAt(at(10, 18), 17, false)).toEqual(at(11, 17));
  });

  it('skips today once a brew is done today', () => {
    expect(nextReminderAt(at(10, 9), 17, true)).toEqual(at(11, 17));
  });

  it('after midnight (still yesterday as a game day) the morning reminder is for the new day', () => {
    // 01:00 on the 11th belongs to the game day of the 10th; brewing on the
    // 10th must not skip the 11th's reminder.
    expect(nextReminderAt(at(11, 1), 8, true)).toEqual(at(11, 8));
  });
});
