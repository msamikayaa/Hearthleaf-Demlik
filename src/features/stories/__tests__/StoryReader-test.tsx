import { fireEvent, render, screen } from '@testing-library/react-native';

import StoryReader from '../../../../app/story/[guest]';
import { useBrewStore } from '@/features/brew/brewStore';
import i18n, { initI18n } from '@/lib/i18n';
import { starterBuildings } from '@/features/town/townOps';
import en from '../../../../content/stories/en.json';

jest.mock('expo-haptics', () => ({ selectionAsync: jest.fn(() => Promise.resolve()) }));
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ guest: 'mira' }),
  Stack: { Screen: () => null },
}));

beforeAll(async () => {
  initI18n();
  await i18n.changeLanguage('en');
});

beforeEach(() => {
  useBrewStore.setState({
    buildings: starterBuildings(),
    storyProgress: { mira: 2 },
    storyRead: { mira: 1 },
    chosenGuest: null,
  });
});

describe('Story reader', () => {
  it('opens at the first unread page, marks it read and stops at the last unlocked page', async () => {
    await render(<StoryReader />);
    expect(screen.getByTestId('story-title').props.children).toBe(en.guests.mira[1]!.title);
    expect(useBrewStore.getState().storyRead).toEqual({ mira: 2 });
    expect(screen.getByText('Finish another brew to open the next page.')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('story-prev'));
    expect(screen.getByTestId('story-title').props.children).toBe(en.guests.mira[0]!.title);
  });

  it('shows an empty state before the first page', async () => {
    useBrewStore.setState({ storyProgress: {}, storyRead: {} });
    await render(<StoryReader />);
    expect(screen.getByText("Finish a brew to open Mira's first page.")).toBeTruthy();
  });

  it('follows and unfollows the story', async () => {
    await render(<StoryReader />);
    await fireEvent.press(screen.getByTestId('story-follow'));
    expect(useBrewStore.getState().chosenGuest).toBe('mira');
    await fireEvent.press(screen.getByTestId('story-follow'));
    expect(useBrewStore.getState().chosenGuest).toBeNull();
  });
});
