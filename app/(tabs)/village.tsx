import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Pressable,
  ScrollView,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from 'react-native';

import { AppText, Button } from '@/components/ui';
import { useBrewStore } from '@/features/brew/brewStore';
import { MATERIALS, type Resources } from '@/features/brew/economy';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { TownScene, type Ghost } from '@/features/town/TownScene';
import {
  MAX_LEVEL,
  buildCost,
  canAfford,
  defOf,
  nextToBuild,
  upgradeCost,
  type Cost,
} from '@/features/town/catalog';
import {
  clampToGrid,
  findFreeSpot,
  nextRotation,
  placementProblem,
  tilesOf,
  type Placement,
} from '@/features/town/placement';
import { minTouchTarget, useTheme } from '@/theme';

type Placing = { placement: Placement; moveId: string | null };

const TABLET_MIN_WIDTH = 768;
const PANEL_WIDTH = 380;

export default function Village() {
  const { t } = useTranslation();
  const { colors, spacing, radius } = useTheme();
  const { width, height } = useWindowDimensions();
  const haptics = useSettingsStore((s) => s.haptics);
  const resources = useBrewStore((s) => s.resources);
  const buildings = useBrewStore((s) => s.buildings);
  const build = useBrewStore((s) => s.build);
  const moveBuilding = useBrewStore((s) => s.moveBuilding);
  const upgradeBuilding = useBrewStore((s) => s.upgradeBuilding);

  const [placing, setPlacing] = useState<Placing | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  // The action card sits at the top of the panel: bring it into view
  // whenever the selection or placement changes (e.g. picked from the list).
  const placingType = placing?.placement.type ?? null;
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [selectedId, placingType]);

  const tablet = width >= TABLET_MIN_WIDTH;
  const sceneW = tablet ? width - PANEL_WIDTH : width;
  const sceneH = tablet ? height : Math.round(height * 0.42);

  const name = (type: Placement['type']) => t(`buildings.${type}.name`);
  const costText = (c: Cost) =>
    c.leaves === 0 && c.materialCount === 0
      ? t('village.free')
      : t('village.cost', {
          leaves: c.leaves,
          count: c.materialCount,
          material: t(`materials.${c.material}`),
        });
  const missingText = (r: Resources, c: Cost) => {
    const parts: string[] = [];
    if (r.leaves < c.leaves) parts.push(`${c.leaves - r.leaves} ${t('materials.leaves')}`);
    if (r[c.material] < c.materialCount)
      parts.push(`${c.materialCount - r[c.material]} ${t(`materials.${c.material}`)}`);
    return parts.join(', ');
  };
  const success = () => {
    if (haptics) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const next = nextToBuild(buildings.map((b) => b.type));
  const selected = buildings.find((b) => b.id === selectedId) ?? null;
  const problem = placing
    ? placementProblem(buildings, placing.placement, placing.moveId ?? undefined)
    : null;
  const ghost: Ghost | null = useMemo(
    () => (placing ? { placement: placing.placement, valid: problem === null } : null),
    [placing, problem],
  );

  const onTapTile = useCallback(
    (x: number, y: number) => {
      if (placing) {
        setPlacing({ ...placing, placement: clampToGrid({ ...placing.placement, x, y }) });
        return;
      }
      const hit = buildings.find((b) => tilesOf(b).some((p) => p.x === x && p.y === y));
      setSelectedId(hit ? hit.id : null);
      setNotice(null);
    },
    [placing, buildings],
  );
  const onGhostDrag = useCallback((x: number, y: number) => {
    setPlacing((p) => (p ? { ...p, placement: clampToGrid({ ...p.placement, x, y }) } : p));
  }, []);

  const startBuild = () => {
    if (!next) return;
    const spot = findFreeSpot(buildings, next.type) ?? {
      type: next.type,
      x: 0,
      y: 0,
      rotation: 0 as const,
    };
    setSelectedId(null);
    setNotice(null);
    setPlacing({ placement: spot, moveId: null });
  };
  const confirm = () => {
    if (!placing) return;
    const p = placing.placement;
    const r = placing.moveId
      ? moveBuilding(placing.moveId, { x: p.x, y: p.y, rotation: p.rotation })
      : build(p);
    if (!r.ok) return;
    success();
    if (!placing.moveId) setNotice(t('village.built', { name: name(p.type) }));
    setPlacing(null);
  };

  const card = {
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  } as const;

  const panel = (
    <View style={{ padding: spacing.lg, gap: spacing.md }}>
      {notice && (
        <AppText accessibilityLiveRegion="polite" style={{ color: colors.leaf, fontWeight: '600' }}>
          {notice}
        </AppText>
      )}

      {placing ? (
        <View style={card}>
          <AppText variant="title">
            {t('village.placeTitle', { name: name(placing.placement.type) })}
          </AppText>
          <AppText muted>{t('village.placeHint')}</AppText>
          {problem && (
            <AppText accessibilityLiveRegion="polite" style={{ color: colors.danger }}>
              {problem === 'overlap' ? t('village.blocked') : t('village.outside')}
            </AppText>
          )}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            <Button
              testID="place-rotate"
              variant="secondary"
              label={t('village.rotate')}
              onPress={() =>
                setPlacing({
                  ...placing,
                  placement: clampToGrid({
                    ...placing.placement,
                    rotation: nextRotation(placing.placement.rotation),
                  }),
                })
              }
            />
            <Button
              testID="place-confirm"
              label={t('village.confirm')}
              disabled={problem !== null}
              onPress={confirm}
            />
            <Button
              testID="place-cancel"
              variant="secondary"
              label={t('village.cancel')}
              onPress={() => setPlacing(null)}
            />
          </View>
        </View>
      ) : selected ? (
        <View style={card}>
          <AppText variant="title">{name(selected.type)}</AppText>
          <AppText muted>{t(`buildings.${selected.type}.desc`)}</AppText>
          <AppText>{t('village.selectedLevel', { level: selected.level, max: MAX_LEVEL })}</AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {selected.level < MAX_LEVEL ? (
              (() => {
                const c = upgradeCost(selected.type, (selected.level + 1) as 2 | 3);
                return (
                  <Button
                    testID="building-upgrade"
                    label={t('village.upgrade', { cost: costText(c) })}
                    disabled={!canAfford(resources, c)}
                    onPress={() => {
                      if (upgradeBuilding(selected.id).ok) success();
                    }}
                  />
                );
              })()
            ) : (
              <AppText muted>{t('village.maxLevel')}</AppText>
            )}
            <Button
              testID="building-move"
              variant="secondary"
              label={t('village.move')}
              onPress={() =>
                setPlacing({
                  placement: {
                    type: selected.type,
                    x: selected.x,
                    y: selected.y,
                    rotation: selected.rotation,
                  },
                  moveId: selected.id,
                })
              }
            />
            <Button
              testID="building-close"
              variant="secondary"
              label={t('village.close')}
              onPress={() => setSelectedId(null)}
            />
          </View>
        </View>
      ) : next ? (
        <View style={card}>
          <AppText muted>{t('village.next')}</AppText>
          <AppText variant="title">{name(next.type)}</AppText>
          <AppText muted>{t(`buildings.${next.type}.desc`)}</AppText>
          <AppText>{costText(buildCost(next.type))}</AppText>
          {next.guest && (
            <AppText style={{ color: colors.accent }}>
              {t('village.guestArrives', {
                guest: t(`guests.${next.guest}.name`),
                role: t(`guests.${next.guest}.role`),
              })}
            </AppText>
          )}
          {canAfford(resources, buildCost(next.type)) ? (
            <Button testID="build-next" label={t('village.build')} onPress={startBuild} />
          ) : (
            <>
              <AppText muted>
                {t('village.needMore', { missing: missingText(resources, buildCost(next.type)) })}
              </AppText>
              <AppText muted>
                {t('village.goalHint', { material: t(`materials.${next.material}`) })}
              </AppText>
            </>
          )}
        </View>
      ) : (
        <View style={card}>
          <AppText>{t('village.allBuilt')}</AppText>
        </View>
      )}

      <AppText variant="title" accessibilityRole="header">
        {t('village.store')}
      </AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {[
          { key: 'leaves', label: t('materials.leaves'), value: resources.leaves },
          ...MATERIALS.map((m) => ({ key: m, label: t(`materials.${m}`), value: resources[m] })),
        ].map((i) => (
          <View
            key={i.key}
            accessible
            accessibilityLabel={`${i.label}: ${i.value}`}
            style={{
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              borderRadius: radius.pill,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <AppText>{`${i.label} · ${i.value}`}</AppText>
          </View>
        ))}
      </View>

      <AppText variant="title" accessibilityRole="header">
        {t('village.listTitle')}
      </AppText>
      {buildings.map((b) => (
        <Pressable
          key={b.id}
          testID={`building-${b.type}`}
          accessibilityRole="button"
          accessibilityState={{ selected: b.id === selectedId }}
          onPress={() => {
            setPlacing(null);
            setNotice(null);
            setSelectedId(b.id);
          }}
          style={{
            minHeight: minTouchTarget,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: spacing.md,
            borderRadius: radius.md,
            borderWidth: 1,
            borderColor: b.id === selectedId ? colors.accent : colors.border,
            backgroundColor: colors.surface,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <View
              style={{
                width: 14,
                height: 14,
                borderRadius: 4,
                backgroundColor: defOf(b.type).color,
              }}
            />
            <AppText>{name(b.type)}</AppText>
          </View>
          <AppText muted>{t('village.levelShort', { level: b.level })}</AppText>
        </Pressable>
      ))}
    </View>
  );

  return (
    <View
      style={{
        flex: 1,
        flexDirection: tablet ? 'row' : 'column',
        backgroundColor: colors.background,
      }}
    >
      <TownScene
        width={sceneW}
        height={sceneH}
        buildings={buildings}
        selectedId={selectedId}
        ghost={ghost}
        onTapTile={onTapTile}
        onGhostDrag={onGhostDrag}
        accessibilityLabel={t('village.a11yMap')}
      />
      <ScrollView ref={scrollRef} style={tablet ? { width: PANEL_WIDTH } : { flex: 1 }}>
        {panel}
      </ScrollView>
    </View>
  );
}
