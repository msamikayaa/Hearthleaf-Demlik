import { elapsedBetween, readClock, type ClockReading } from '../clock';

const r = (monoMs: number, bootId = 7): ClockReading => ({ monoMs, bootId, trusted: true });

describe('elapsedBetween', () => {
  it('measures monotonic time within one boot', () => {
    expect(elapsedBetween(r(1_000), r(1_000 + 25 * 60_000))).toEqual({
      ok: true,
      elapsedMs: 25 * 60_000,
    });
  });

  it('refuses a session that spans a reboot', () => {
    expect(elapsedBetween(r(1_000, 7), r(999_999, 8))).toEqual({ ok: false, reason: 'rebooted' });
  });

  it('refuses a clock that went backwards', () => {
    expect(elapsedBetween(r(5_000), r(4_000))).toEqual({ ok: false, reason: 'clock_went_back' });
  });

  it('is not affected by changing the wall clock', () => {
    const start = r(10_000);
    const realNow = Date.now;
    Date.now = () => realNow() + 24 * 3_600_000; // user moves the date one day ahead
    try {
      expect(elapsedBetween(start, r(70_000))).toEqual({ ok: true, elapsedMs: 60_000 });
    } finally {
      Date.now = realNow;
    }
  });
});

describe('readClock without the native module', () => {
  it('falls back to an untrusted monotonic clock', () => {
    const reading = readClock();
    expect(reading.trusted).toBe(false);
    expect(reading.bootId).toBe(-1);
  });
});
