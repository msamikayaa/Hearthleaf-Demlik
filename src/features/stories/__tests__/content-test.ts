import en from '../../../../content/stories/en.json';
import tr from '../../../../content/stories/tr.json';
import { GUESTS } from '@/features/brew/orders';
import { storyFileSchema, storyPages, wordCount } from '../content';
import { PAGES_PER_GUEST } from '../progress';

// EN pages are written to 80-120 words (PLAN M3). Turkish is agglutinative and
// needs about 30% fewer words for the same text, so its floor is lower.
const RANGE = { en: [80, 120], tr: [50, 120] } as const;

describe('story content', () => {
  it.each([
    ['en', en],
    ['tr', tr],
  ])('%s file passes the schema', (_l, file) => {
    expect(storyFileSchema.safeParse(file).success).toBe(true);
  });

  it.each(GUESTS)('%s has 12 pages in every language, none missing', (g) => {
    for (const lang of ['en', 'tr'] as const) {
      const pages = storyPages(lang, g);
      expect(pages).toHaveLength(PAGES_PER_GUEST);
      for (const p of pages) {
        expect(p.title.trim()).not.toBe('');
        expect(p.body.trim()).not.toBe('');
      }
    }
  });

  it('every page is within the word range', () => {
    const bad: string[] = [];
    for (const lang of ['en', 'tr'] as const) {
      const [min, max] = RANGE[lang];
      for (const g of GUESTS) {
        storyPages(lang, g).forEach((p, i) => {
          const n = wordCount(p.body);
          if (n < min || n > max) bad.push(`${lang}/${g}/${i + 1}: ${n}`);
        });
      }
    }
    expect(bad).toEqual([]);
  });

  it('a translation is not just a copy of the English page', () => {
    for (const g of GUESTS) {
      storyPages('tr', g).forEach((p, i) => {
        expect(p.body).not.toBe(storyPages('en', g)[i]!.body);
      });
    }
  });

  it('falls back to English for other languages', () => {
    expect(storyPages('de-DE', 'mira')[0]!.title).toBe(en.guests.mira[0]!.title);
    expect(storyPages('tr-TR', 'mira')[0]!.title).toBe(tr.guests.mira[0]!.title);
  });

  it('counts words', () => {
    expect(wordCount('  one two\nthree  ')).toBe(3);
  });
});
