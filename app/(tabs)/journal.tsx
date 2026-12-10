import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, View, useWindowDimensions } from 'react-native';

import { AppText, Screen } from '@/components/ui';
import {
  ALL_BLENDS,
  BASE_BLENDS,
  SEASONAL_BLENDS,
  blendColor,
  type BlendId,
} from '@/features/brew/blends';
import { useBrewStore } from '@/features/brew/brewStore';
import { BadgeGrid } from '@/features/insights/BadgeGrid';
import { FocusBreakdown } from '@/features/insights/FocusBreakdown';
import { MonthCalendar } from '@/features/insights/MonthCalendar';
import { GUESTS } from '@/features/brew/orders';
import { useArrivedGuests } from '@/features/brew/useArrivedGuests';
import { CATALOG } from '@/features/town/catalog';
import { activeGuest, PAGES_PER_GUEST, unreadCount } from '@/features/stories/progress';
import { minTouchTarget, tabletBreakpoint, useTheme } from '@/theme';

function hintFor(id: BlendId): 'short' | 'steady' | 'long' | 'special' {
  for (const part of Object.values(BASE_BLENDS)) {
    for (const [band, b] of Object.entries(part)) if (b === id) return band as 'short';
  }
  if (Object.values(SEASONAL_BLENDS).some((s) => s.day === id || s.night === id)) return 'long';
  return 'special';
}

export default function Journal() {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const { width } = useWindowDimensions();
  const journal = useBrewStore((s) => s.journal);
  const history = useBrewStore((s) => s.history);
  const found = ALL_BLENDS.filter((b) => journal[b]).length;
  const columns = width >= tabletBreakpoint ? 3 : 2;
  const arrived = useArrivedGuests();
  const progress = useBrewStore((s) => s.storyProgress);
  const read = useBrewStore((s) => s.storyRead);
  const chosen = useBrewStore((s) => s.chosenGuest);
  const active = activeGuest(arrived, chosen, progress);

  return (
    <Screen>
      <AppText variant="headline" accessibilityRole="header">
        {t('stories.title')}
      </AppText>
      <View style={{ gap: spacing.sm }}>
        {GUESTS.map((g) => {
          const here = arrived.includes(g);
          const unread = unreadCount(progress, read, g);
          const building = CATALOG.find((d) => d.guest === g)?.type ?? 'tea_stove';
          const status = here
            ? t('stories.pages', { count: progress[g] ?? 0, total: PAGES_PER_GUEST })
            : t('stories.locked', { building: t(`buildings.${building}.name`) });
          return (
            <Pressable
              key={g}
              testID={`guest-${g}`}
              accessibilityRole="button"
              accessibilityLabel={`${t(`guests.${g}.name`)}, ${t(`guests.${g}.role`)}. ${status}${
                unread > 0 ? `. ${t('stories.newPages', { count: unread })}` : ''
              }`}
              onPress={() => router.push(`/story/${g}`)}
              style={{
                minHeight: minTouchTarget,
                padding: spacing.md,
                borderRadius: radius.md,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: g === active ? colors.accent : colors.border,
                opacity: here ? 1 : 0.6,
                gap: spacing.xs,
              }}
            >
              <View
                style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm }}
              >
                <AppText style={{ fontWeight: '600' }}>
                  {`${t(`guests.${g}.name`)} · ${t(`guests.${g}.role`)}`}
                </AppText>
                {unread > 0 && (
                  <AppText style={{ color: colors.accent, fontWeight: '600' }}>
                    {t('stories.newPages', { count: unread })}
                  </AppText>
                )}
              </View>
              <AppText variant="caption" muted>
                {g === active && here ? `${t('stories.following')} · ${status}` : status}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <AppText variant="headline" accessibilityRole="header">
        {t('journal.calendar')}
      </AppText>
      <MonthCalendar />
      <FocusBreakdown />
      <AppText variant="headline" accessibilityRole="header">
        {t('journal.badges')}
      </AppText>
      <BadgeGrid />
      <AppText variant="headline" accessibilityRole="header">
        {t('journal.title')}
      </AppText>
      <AppText muted>{t('journal.progress', { found, total: ALL_BLENDS.length })}</AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {ALL_BLENDS.map((id) => {
          const entry = journal[id];
          return (
            <View
              key={id}
              accessible
              accessibilityLabel={entry ? t(`blends.${id}.name`) : t('journal.locked')}
              style={{
                width: `${100 / columns - 2}%`,
                flexGrow: 1,
                padding: spacing.md,
                borderRadius: radius.md,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                opacity: entry ? 1 : 0.6,
                gap: spacing.xs,
              }}
            >
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  backgroundColor: entry ? blendColor(id) : colors.border,
                }}
              />
              <AppText style={{ fontWeight: '500' }}>
                {entry ? t(`blends.${id}.name`) : t('journal.locked')}
              </AppText>
              <AppText variant="caption" muted>
                {entry
                  ? t('journal.brewedTimes', { count: entry.count })
                  : t(`journal.hint.${hintFor(id)}`)}
              </AppText>
            </View>
          );
        })}
      </View>
      <AppText variant="title" accessibilityRole="header">
        {t('journal.history')}
      </AppText>
      {history.length === 0 ? (
        <AppText muted>{t('journal.empty')}</AppText>
      ) : (
        history.slice(0, 10).map((h) => (
          <View
            key={h.id}
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              paddingVertical: spacing.sm,
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
            }}
          >
            <AppText>{h.blend ? t(`blends.${h.blend}.name`) : t('result.cancelled')}</AppText>
            <AppText muted>
              {`${new Date(h.startedAt).toLocaleDateString()} · ${t('stats.minutesShort', { count: h.minutes })}`}
            </AppText>
          </View>
        ))
      )}
    </Screen>
  );
}
