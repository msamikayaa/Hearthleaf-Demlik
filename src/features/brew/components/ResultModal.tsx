import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Modal, View } from 'react-native';

import { AppText, Button } from '@/components/ui';
import { storyPages } from '@/features/stories/content';
import { useTheme } from '@/theme';
import { blendColor } from '../blends';
import { gameDayKey } from '../calendar';
import { replanReadyNotifications } from '../replan';
import { canRescue } from '../rescue';
import type { BrewRecord } from '../settle';
import { orderForDay } from '../orders';
import { useBrewStore } from '../brewStore';
import { useArrivedGuests } from '../useArrivedGuests';

export function ResultModal({ record, onClose }: { record: BrewRecord; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const seed = useBrewStore((s) => s.installSeed);
  const lastRescueDay = useBrewStore((s) => s.lastRescueDay);
  const rescueCall = useBrewStore((s) => s.rescueCall);
  const rescuable = canRescue(record, lastRescueDay, gameDayKey(new Date()));
  const b = record.reward.breakdown;
  const guests = useArrivedGuests();
  const guest = t(`guests.${orderForDay(record.day, seed, guests).guest}.name`);
  const counts = record.materials.reduce<Record<string, number>>((acc, m) => {
    acc[m] = (acc[m] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.45)',
          justifyContent: 'center',
          padding: spacing.xl,
        }}
      >
        <View
          accessibilityViewIsModal
          style={{
            backgroundColor: colors.surfaceRaised,
            borderRadius: radius.lg,
            padding: spacing.xl,
            gap: spacing.md,
            maxWidth: 520,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          <AppText variant="headline" accessibilityRole="header">
            {record.night && record.result === 'completed'
              ? t('result.goodMorning')
              : t(`result.${record.result}`)}
          </AppText>
          {record.night && record.result === 'completed' && (
            <AppText>{t('result.nightBody')}</AppText>
          )}
          <AppText muted>{t('result.minutes', { count: record.minutes })}</AppText>
          {record.chain && record.result === 'completed' && !record.chainBonus && (
            <AppText testID="result-chain">
              {t('result.chainRound', {
                round: record.chain.round,
                rounds: record.chain.rounds,
              })}
            </AppText>
          )}
          {!!record.chainBonus && (
            <AppText style={{ color: colors.accent, fontWeight: '600' }} testID="result-chain">
              {t('result.chainDone', { count: record.chainBonus })}
            </AppText>
          )}
          {record.result === 'bitter' && record.away && (
            <AppText>
              {t('result.bitterBody', { seconds: Math.round(record.away.awayMs / 1000) })}
            </AppText>
          )}
          {rescuable && (
            <View style={{ gap: spacing.xs }}>
              <Button
                testID="result-rescue"
                variant="secondary"
                label={t('result.rescue')}
                onPress={() => {
                  if (rescueCall()) void replanReadyNotifications();
                }}
              />
              <AppText variant="caption" muted>
                {t('result.rescueHint')}
              </AppText>
            </View>
          )}
          {record.blend && (
            <View
              style={{
                flexDirection: 'row',
                gap: spacing.md,
                alignItems: 'center',
                padding: spacing.md,
                borderRadius: radius.md,
                backgroundColor: colors.surface,
              }}
            >
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  backgroundColor: blendColor(record.blend),
                }}
              />
              <View style={{ flex: 1 }}>
                {record.newBlend && (
                  <AppText variant="caption" style={{ color: colors.accent }}>
                    {t('result.newBlend')}
                  </AppText>
                )}
                <AppText variant="title">{t(`blends.${record.blend}.name`)}</AppText>
                <AppText variant="caption" muted>
                  {t(`blends.${record.blend}.note`)}
                </AppText>
              </View>
            </View>
          )}
          <AppText variant="title">{t('result.leaves', { count: record.reward.leaves })}</AppText>
          {b.daily > 0 && <AppText muted>{t('result.dailyBonus', { count: b.daily })}</AppText>}
          {b.blend > 0 && <AppText muted>{t('result.blendBonus', { count: b.blend })}</AppText>}
          {b.order > 0 && (
            <AppText muted>{t('result.orderBonus', { guest, count: b.order })}</AppText>
          )}
          {record.materials.length > 0 && (
            <AppText>
              {`${t('result.materials')}: ${Object.entries(counts)
                .map(([m, n]) => `${t(`materials.${m as 'brick'}`)} ×${n}`)
                .join(', ')}`}
            </AppText>
          )}
          {record.goal && (
            <AppText muted>{t('result.goal', { material: t(`materials.${record.goal}`) })}</AppText>
          )}
          {record.page && (
            <AppText style={{ color: colors.accent }}>
              {t('result.page', {
                guest: t(`guests.${record.page.guest}.name`),
                title: storyPages(i18n.language, record.page.guest)[record.page.index]?.title ?? '',
              })}
            </AppText>
          )}
          {record.storyBonus && <AppText muted>{t('result.storyBonus')}</AppText>}
          {record.night && record.result === 'completed' && (
            <AppText muted>{t('result.nightGift')}</AppText>
          )}
          {(record.badges ?? []).map((b) => (
            <AppText key={b} style={{ color: colors.accent, fontWeight: '600' }}>
              {`★ ${t('result.badge', { name: t(`badges.${b}.name`) })}`}
            </AppText>
          ))}
          {record.festival && (
            <AppText muted>
              {t('result.festival', { name: t(`festivals.${record.festival}.name`) })}
            </AppText>
          )}
          {record.page && (
            <Button
              testID="result-read"
              variant="secondary"
              label={t('result.read')}
              onPress={() => {
                const g = record.page?.guest;
                onClose();
                if (g) router.push(`/story/${g}`);
              }}
            />
          )}
          <Button testID="result-done" label={t('result.done')} onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}
