import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText } from '@/components/ui';
import { useTheme } from '@/theme';
import { useBrewStore } from '../brewStore';
import { gameDayKey } from '../calendar';
import { ORDER_BONUS_LEAVES } from '../economy';
import { orderForDay } from '../orders';
import { useArrivedGuests } from '../useArrivedGuests';

export function OrderCard() {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const seed = useBrewStore((s) => s.installSeed);
  const ordersDone = useBrewStore((s) => s.ordersDone);
  const guests = useArrivedGuests();
  const day = gameDayKey(new Date());
  const order = orderForDay(day, seed, guests);
  const done = ordersDone[day] === true;
  const guest = t(`guests.${order.guest}.name`);
  return (
    <View
      accessible
      style={{
        padding: spacing.lg,
        borderRadius: radius.lg,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: done ? colors.leaf : colors.border,
        gap: spacing.xs,
      }}
    >
      <AppText variant="caption" muted>
        {t('orders.title')}
      </AppText>
      {done ? (
        <AppText style={{ color: colors.leaf }}>{t('orders.done', { guest })}</AppText>
      ) : (
        <>
          <AppText>
            {t('orders.request', {
              guest,
              role: t(`guests.${order.guest}.role`),
              band: t(`orders.band.${order.band}`),
              when: t(`orders.when.${order.dayPart ?? 'any'}`),
            })}
          </AppText>
          <AppText variant="caption" muted>
            {t('orders.reward', { count: ORDER_BONUS_LEAVES })}
          </AppText>
        </>
      )}
    </View>
  );
}
