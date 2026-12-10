import { fireEvent, render, screen } from '@testing-library/react-native';

import Village from '../../../../app/(tabs)/village';
import { useBrewStore } from '@/features/brew/brewStore';
import i18n, { initI18n } from '@/lib/i18n';
import { starterBuildings } from '../townOps';
import type { Ghost } from '../TownScene';

jest.mock('expo-haptics', () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success' },
}));

// The Skia map is replaced by buttons that call the same callbacks.
jest.mock('../TownScene', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Pressable, Text } = require('react-native') as typeof import('react-native');
  return {
    TownScene: (props: {
      ghost: Ghost | null;
      onTapTile: (x: number, y: number) => void;
      onGhostDrag: (x: number, y: number) => void;
    }) => (
      <>
        <Pressable testID="tap-5-5" onPress={() => props.onTapTile(5, 5)} />
        <Pressable testID="drag-5-5" onPress={() => props.onGhostDrag(5, 5)} />
        <Text testID="ghost">
          {props.ghost
            ? `${props.ghost.placement.x},${props.ghost.placement.y},${props.ghost.valid}`
            : 'none'}
        </Text>
      </>
    ),
  };
});

beforeAll(async () => {
  initI18n();
  await i18n.changeLanguage('en');
});

beforeEach(() => {
  useBrewStore.setState({
    buildings: starterBuildings(),
    resources: { leaves: 20, brick: 0, wood: 0, seed: 1, fabric: 0 },
  });
});

describe('Village screen', () => {
  it('builds the next building through the placement flow', async () => {
    await render(<Village />);
    expect(screen.getByText('Flower bed')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('build-next'));
    expect(screen.getByText('Place the Flower bed')).toBeTruthy();
    expect(screen.getByTestId('ghost').props.children).toMatch(/true$/);

    // Dragging onto the tea stove makes the spot invalid.
    await fireEvent.press(screen.getByTestId('drag-5-5'));
    expect(screen.getByTestId('ghost').props.children).toBe('5,5,false');
    expect(screen.getByText('Something is already there.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('place-rotate'));
    await fireEvent.press(screen.getByTestId('place-cancel'));
    expect(useBrewStore.getState().buildings).toHaveLength(1);

    await fireEvent.press(screen.getByTestId('build-next'));
    await fireEvent.press(screen.getByTestId('place-confirm'));
    expect(screen.getByText('Flower bed built!')).toBeTruthy();
    expect(useBrewStore.getState().buildings.map((b) => b.type)).toEqual([
      'tea_stove',
      'flower_bed',
    ]);
    expect(useBrewStore.getState().resources).toMatchObject({ leaves: 5, seed: 0 });
  });

  it('shows what is missing when the next building is not affordable', async () => {
    useBrewStore.setState({ resources: { leaves: 3, brick: 0, wood: 0, seed: 0, fabric: 0 } });
    await render(<Village />);
    expect(screen.queryByTestId('build-next')).toBeNull();
    expect(
      screen.getByText('Brew a bit more: 12 Tea leaves, 1 Flower seed still missing.'),
    ).toBeTruthy();
  });

  it('selects a building from the map or the list and shows its level', async () => {
    await render(<Village />);
    await fireEvent.press(screen.getByTestId('tap-5-5'));
    expect(screen.getByText('Level 1 of 3')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('building-close'));
    await fireEvent.press(screen.getByTestId('building-tea_stove'));
    expect(screen.getByTestId('building-upgrade')).toBeTruthy();
  });
});
