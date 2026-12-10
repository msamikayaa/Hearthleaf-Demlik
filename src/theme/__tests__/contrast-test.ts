import { contrastRatio } from '../contrast';
import { nightPalette, palettes, type Palette } from '../tokens';

const AA_NORMAL = 4.5;
const AA_LARGE_OR_UI = 3;

const ALL: [string, Palette][] = [
  ['light', palettes.light],
  ['dark', palettes.dark],
  ['night', nightPalette],
];

describe.each(ALL)('%s palette meets WCAG AA', (_scheme, c) => {
  it.each([
    ['text on background', c.text, c.background],
    ['text on surface', c.text, c.surface],
    ['muted text on background', c.textMuted, c.background],
    ['muted text on surface', c.textMuted, c.surface],
    ['button label on primary', c.onPrimary, c.primary],
    ['danger on background', c.danger, c.background],
  ])('%s', (_label, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA_NORMAL);
  });

  it.each([
    ['leaf accent on background', c.leaf, c.background],
    ['accent on background', c.accent, c.background],
  ])('%s (large text / UI)', (_label, fg, bg) => {
    expect(contrastRatio(fg, bg)).toBeGreaterThanOrEqual(AA_LARGE_OR_UI);
  });
});

describe('contrastRatio', () => {
  it('is 21 for black on white and symmetric', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21);
    expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21);
  });

  it('rejects invalid colours', () => {
    expect(() => contrastRatio('red', '#FFFFFF')).toThrow();
  });
});
