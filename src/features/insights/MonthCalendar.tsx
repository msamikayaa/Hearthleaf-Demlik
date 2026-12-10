import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { AppText } from '@/components/ui';
import { useBrewStore } from '@/features/brew/brewStore';
import { minTouchTarget, useTheme } from '@/theme';
import { intensity, monthGrid } from './calendarGrid';

const ALPHA = ['00', '40', '70', 'A8', 'FF'] as const;

/** Month heat map of phone-free minutes (Monday-first weeks). */
export function MonthCalendar() {
  const { t, i18n } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const history = useBrewStore((s) => s.history);
  const now = new Date();
  const [cursor, setCursor] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const weeks = useMemo(() => monthGrid(history, cursor.y, cursor.m), [history, cursor]);
  const title = new Intl.DateTimeFormat(i18n.language, { month: 'long', year: 'numeric' }).format(
    new Date(cursor.y, cursor.m, 1),
  );
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(i18n.language, { weekday: 'narrow' }).format(new Date(2026, 0, 5 + i)),
  );
  const dateFmt = new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'long' });
  const shift = (d: number) =>
    setCursor((c) => {
      const x = new Date(c.y, c.m + d, 1);
      return { y: x.getFullYear(), m: x.getMonth() };
    });
  const arrow = (label: string, glyph: string, d: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => shift(d)}
      style={{
        minWidth: minTouchTarget,
        minHeight: minTouchTarget,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <AppText variant="title">{glyph}</AppText>
    </Pressable>
  );

  return (
    <View
      style={{
        padding: spacing.md,
        borderRadius: radius.md,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        gap: spacing.xs,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {arrow(t('journal.prevMonth'), '‹', -1)}
        <AppText style={{ fontWeight: '600' }}>{title}</AppText>
        {arrow(t('journal.nextMonth'), '›', 1)}
      </View>
      <View style={{ flexDirection: 'row' }}>
        {weekdays.map((w, i) => (
          <AppText key={i} variant="caption" muted style={{ flex: 1, textAlign: 'center' }}>
            {w}
          </AppText>
        ))}
      </View>
      {weeks.map((week, wi) => (
        <View key={wi} style={{ flexDirection: 'row', gap: 4 }}>
          {week.map((c, ci) =>
            c ? (
              <View
                key={c.day}
                accessible
                accessibilityLabel={t('journal.dayCell', {
                  date: dateFmt.format(new Date(`${c.day}T12:00:00`)),
                  minutes: c.minutes,
                })}
                style={{
                  flex: 1,
                  aspectRatio: 1,
                  borderRadius: 6,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: `${colors.tea}${ALPHA[intensity(c.minutes)]}`,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AppText
                  variant="caption"
                  style={{ color: intensity(c.minutes) >= 3 ? '#FFF6E6' : colors.textMuted }}
                >
                  {c.date}
                </AppText>
              </View>
            ) : (
              <View key={`e${ci}`} style={{ flex: 1, aspectRatio: 1 }} />
            ),
          )}
        </View>
      ))}
    </View>
  );
}
