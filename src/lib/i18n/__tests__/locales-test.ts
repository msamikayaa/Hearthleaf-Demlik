import en from '../locales/en.json';
import tr from '../locales/tr.json';
import { resolveLocale } from '../resolveLocale';

function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null ? keys(v as object, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

function placeholders(obj: object): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  const walk = (o: object, prefix: string) => {
    for (const [k, v] of Object.entries(o)) {
      if (typeof v === 'string') out[`${prefix}${k}`] = (v.match(/{{\w+}}/g) ?? []).sort();
      else if (v && typeof v === 'object') walk(v as object, `${prefix}${k}.`);
    }
  };
  walk(obj, '');
  return out;
}

describe('translations', () => {
  it('Turkish has exactly the same keys as English', () => {
    expect(keys(tr).sort()).toEqual(keys(en).sort());
  });

  it('keeps interpolation placeholders identical', () => {
    expect(placeholders(tr)).toEqual(placeholders(en));
  });

  it('has no empty strings', () => {
    const empty = (o: object): boolean =>
      Object.values(o).some((v) => (typeof v === 'string' ? v.trim() === '' : empty(v as object)));
    expect(empty(en)).toBe(false);
    expect(empty(tr)).toBe(false);
  });
});

describe('resolveLocale', () => {
  it('prefers the explicit user choice', () => {
    expect(resolveLocale('tr', ['en'])).toBe('tr');
  });

  it('uses the first supported device language', () => {
    expect(resolveLocale(undefined, ['de', 'tr-TR', 'en'])).toBe('tr');
    expect(resolveLocale(undefined, ['TR_tr'])).toBe('tr');
  });

  it('falls back to English', () => {
    expect(resolveLocale(undefined, ['de', null, undefined])).toBe('en');
    expect(resolveLocale(undefined, [])).toBe('en');
  });
});
