import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, Button, Screen } from '@/components/ui';
import { useBrewStore } from '@/features/brew/brewStore';
import { GUESTS, type GuestId } from '@/features/brew/orders';
import { useArrivedGuests } from '@/features/brew/useArrivedGuests';
import { CATALOG } from '@/features/town/catalog';
import { storyPages } from '@/features/stories/content';
import { activeGuest } from '@/features/stories/progress';
import { useTheme } from '@/theme';

function isGuest(v: unknown): v is GuestId {
  return typeof v === 'string' && (GUESTS as readonly string[]).includes(v);
}

export default function StoryReader() {
  const params = useLocalSearchParams<{ guest: string }>();
  const guest: GuestId = isGuest(params.guest) ? params.guest : 'mira';
  const { t, i18n } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const arrived = useArrivedGuests();
  const progress = useBrewStore((s) => s.storyProgress);
  const read = useBrewStore((s) => s.storyRead);
  const chosen = useBrewStore((s) => s.chosenGuest);
  const markRead = useBrewStore((s) => s.markRead);
  const chooseGuest = useBrewStore((s) => s.chooseGuest);

  const pages = storyPages(i18n.language, guest);
  const unlocked = Math.min(progress[guest] ?? 0, pages.length);
  // Open at the first unread page (or the last one when all are read).
  const [index, setIndex] = useState(() => Math.max(0, Math.min(unlocked - 1, read[guest] ?? 0)));
  const page = unlocked > 0 ? pages[index] : undefined;

  useEffect(() => {
    if (page) markRead(guest, index);
  }, [page, guest, index, markRead]);

  const name = t(`guests.${guest}.name`);
  const here = arrived.includes(guest);
  const following = chosen === guest;
  const isActive = activeGuest(arrived, chosen, progress) === guest;
  const building = CATALOG.find((d) => d.guest === guest)?.type ?? 'tea_stove';

  return (
    <Screen>
      <Stack.Screen options={{ title: name }} />
      <AppText muted>{t(`guests.${guest}.role`)}</AppText>

      {!here ? (
        <AppText>{t('stories.locked', { building: t(`buildings.${building}.name`) })}</AppText>
      ) : !page ? (
        <AppText>{t('stories.empty', { guest: name })}</AppText>
      ) : (
        <View
          style={{
            padding: spacing.lg,
            borderRadius: radius.lg,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
            gap: spacing.md,
          }}
        >
          <AppText variant="caption" muted>
            {t('stories.pageOf', { n: index + 1, total: pages.length })}
          </AppText>
          <AppText variant="title" accessibilityRole="header" testID="story-title">
            {page.title}
          </AppText>
          <AppText testID="story-body">{page.body}</AppText>
        </View>
      )}

      {page && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          <Button
            testID="story-prev"
            variant="secondary"
            label={t('stories.prev')}
            disabled={index === 0}
            onPress={() => setIndex((i) => Math.max(0, i - 1))}
          />
          <Button
            testID="story-next"
            label={t('stories.next')}
            disabled={index >= unlocked - 1}
            onPress={() => setIndex((i) => Math.min(unlocked - 1, i + 1))}
          />
        </View>
      )}
      {page && index >= unlocked - 1 && (
        <AppText muted>
          {unlocked >= pages.length ? t('stories.finished') : t('stories.waitNext')}
        </AppText>
      )}

      {here && unlocked < pages.length && (
        <View style={{ gap: spacing.sm }}>
          <Button
            testID="story-follow"
            variant="secondary"
            label={following ? t('stories.unfollow') : t('stories.follow')}
            onPress={() => chooseGuest(following ? null : guest)}
          />
          <AppText variant="caption" muted>
            {isActive ? `${t('stories.following')} · ` : ''}
            {t('stories.followHint')}
          </AppText>
        </View>
      )}
    </Screen>
  );
}
