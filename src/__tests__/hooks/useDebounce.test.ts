/**
 * T3.1 — useDebounce hook (TEST FIRST)
 * Scenarios: debounce collapses rapid updates; single settle after delay;
 * latest value wins when the input changes again before the delay elapses.
 */

import { renderHook, act } from '@testing-library/react';
import { useDebounce } from '@/hooks/useDebounce';

describe('useDebounce', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('returns the initial value immediately', () => {
    const { result } = renderHook(() => useDebounce('initial', 300));
    expect(result.current).toBe('initial');
  });

  it('does not update the debounced value before the delay elapses', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce(value, 300),
      { initialProps: { value: 'a' } },
    );

    rerender({ value: 'ab' });

    act(() => {
      jest.advanceTimersByTime(299);
    });

    expect(result.current).toBe('a');
  });

  it('settles to the final value exactly once after the delay elapses', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce(value, 300),
      { initialProps: { value: 'j' } },
    );

    // Simulate 4 keystrokes within the debounce window.
    rerender({ value: 'jo' });
    act(() => {
      jest.advanceTimersByTime(50);
    });
    rerender({ value: 'joh' });
    act(() => {
      jest.advanceTimersByTime(50);
    });
    rerender({ value: 'john' });

    // Not yet settled — only 100ms elapsed since the last keystroke.
    act(() => {
      jest.advanceTimersByTime(100);
    });
    expect(result.current).toBe('j');

    // Now cross the 300ms threshold since the LAST keystroke ("john").
    act(() => {
      jest.advanceTimersByTime(200);
    });
    expect(result.current).toBe('john');
  });

  it('discards a stale in-flight value when a newer value arrives before settling (latest wins)', () => {
    const { result, rerender } = renderHook(
      ({ value }) => useDebounce(value, 300),
      { initialProps: { value: 'jo' } },
    );

    act(() => {
      jest.advanceTimersByTime(250);
    });

    // A newer query arrives before "jo" would have settled.
    rerender({ value: 'john' });

    act(() => {
      jest.advanceTimersByTime(250);
    });
    // "jo" never settles — still showing the original initial value.
    expect(result.current).toBe('jo');

    act(() => {
      jest.advanceTimersByTime(50);
    });
    // Only "john" settles, 300ms after IT was set.
    expect(result.current).toBe('john');
  });
});
