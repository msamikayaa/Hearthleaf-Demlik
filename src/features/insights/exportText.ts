import type { TFunction } from 'i18next';

import { ALL_BLENDS } from '@/features/brew/blends';
import { minutesByIntent } from '@/features/brew/intents';
import type { BrewState } from '@/features/brew/settle';
import { computeStats } from '@/features/brew/stats';
import { BADGES } from './badges';

/** Plain-text summary for the system share sheet. No personal data beyond the user's own stats. */
export function exportText(
  state: BrewState,
  t: TFunction,
  locale: string,
  now = new Date(),
): string {
  const date = (iso: string | Date) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(iso));
  const stats = computeStats(state.history, now);
  const totalMin = state.history.reduce((n, h) => n + h.minutes, 0);
  const lines = [
    t('export.header', { date: date(now) }),
    '',
    t('export.totals', { minutes: totalMin, brews: stats.completedCount }),
    t('export.streak', { days: stats.bestStreak }),
    t('export.blends', { found: Object.keys(state.journal).length, total: ALL_BLENDS.length }),
    t('export.village', { count: state.buildings.length }),
    t('export.badges', { count: Object.keys(state.badges ?? {}).length, total: BADGES.length }),
  ];
  const focus = minutesByIntent(state.history, now);
  if (focus.length > 0) {
    lines.push('', t('export.focus'));
    for (const f of focus) {
      lines.push(`- ${f.intent ? t(`intents.${f.intent}`) : t('intents.none')}: ${f.minutes}`);
    }
  }
  if (state.history.length > 0) {
    lines.push('', t('export.recent'));
    for (const h of state.history.slice(0, 10)) {
      lines.push(
        `- ${t('export.line', { date: date(h.startedAt), minutes: h.minutes, result: t(`result.${h.result}`) })}`,
      );
    }
  }
  return lines.join('\n');
}
