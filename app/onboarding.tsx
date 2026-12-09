import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppText, Button, Screen } from '@/components/ui';
import { SamovarArt } from '@/features/brew/components/SamovarArt';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useTheme } from '@/theme';

const STEPS = [1, 2, 3] as const;

export default function Onboarding() {
  const { t } = useTranslation();
  const { colors, spacing } = useTheme();
  const setOnboarded = useSettingsStore((s) => s.setOnboarded);
  const [step, setStep] = useState<(typeof STEPS)[number]>(1);

  const finish = () => {
    setOnboarded();
    router.replace('/');
  };

  return (
    <Screen contentStyle={{ flexGrow: 1, justifyContent: 'center' }}>
      <View style={{ alignItems: 'center', gap: spacing.lg }}>
        <SamovarArt progress={step / 3} teaColor={colors.tea} steaming={step > 1} size={180} />
        <AppText variant="caption" muted>
          {t('app.tagline')}
        </AppText>
        <AppText variant="headline" accessibilityRole="header" style={{ textAlign: 'center' }}>
          {t(`onboarding.step${step}Title`)}
        </AppText>
        <AppText muted style={{ textAlign: 'center' }}>
          {t(`onboarding.step${step}Body`)}
        </AppText>
        <View style={{ flexDirection: 'row', gap: spacing.xs }} accessibilityElementsHidden>
          {STEPS.map((s) => (
            <View
              key={s}
              style={{
                width: s === step ? 20 : 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: s === step ? colors.primary : colors.border,
              }}
            />
          ))}
        </View>
      </View>
      <View style={{ gap: spacing.sm, marginTop: spacing.xl }}>
        {step < 3 ? (
          <>
            <Button label={t('onboarding.next')} onPress={() => setStep((s) => (s + 1) as 2 | 3)} />
            <Button variant="secondary" label={t('onboarding.skip')} onPress={finish} />
          </>
        ) : (
          <Button label={t('onboarding.start')} onPress={finish} />
        )}
      </View>
    </Screen>
  );
}
