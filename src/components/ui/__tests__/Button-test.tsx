import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '../Button';

jest.mock('expo-haptics', () => ({ selectionAsync: jest.fn(() => Promise.resolve()) }));

describe('Button', () => {
  it('is an accessible button with at least a 44pt target', async () => {
    const onPress = jest.fn();
    await render(<Button label="Brew" onPress={onPress} />);
    const button = screen.getByRole('button', { name: 'Brew' });
    const style = [button.props.style].flat(3).reduce((acc, s) => ({ ...acc, ...s }), {});
    expect(style.minHeight).toBeGreaterThanOrEqual(44);
    expect(style.minWidth).toBeGreaterThanOrEqual(44);
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
