import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Snake, Sudoku } from '../index';

describe('components', () => {
  it('renders Sudoku with the difficulty chips and number pad', () => {
    render(<Sudoku initialDifficulty="Medium" />);
    expect(screen.getByText('Medium')).toBeTruthy();
    expect(screen.getByText('Hint')).toBeTruthy();
  });

  it('renders Snake waiting on the Ready card', () => {
    const haptics = jest.fn();
    render(
      <GestureHandlerRootView>
        <Snake bestScore={12} haptics={haptics} />
      </GestureHandlerRootView>
    );
    expect(screen.getByText('Ready')).toBeTruthy();
    expect(screen.getByText('Best 12')).toBeTruthy();
    fireEvent.press(screen.getByText('↑'));
    expect(screen.queryByText('Ready')).toBeNull();
  });
});
