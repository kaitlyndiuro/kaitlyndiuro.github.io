import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const PREFERENCE_KEY = 'analytics-preference';

// The analytics module keeps page-level state, so each test loads a fresh copy.
async function renderPreferences() {
  const { PrivacyPreferences } = await import('./PrivacyPreferences');
  render(<PrivacyPreferences />);
  return screen.getByRole('button', { name: 'Privacy & Analytics' });
}

describe('PrivacyPreferences', () => {
  beforeEach(() => { vi.resetModules(); });

  test('stays closed until requested, then focuses the close button', async () => {
    const trigger = await renderPreferences();
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(trigger);
    expect(screen.getByRole('dialog', { name: 'Privacy & Analytics' })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /^Close privacy/ }));
  });

  test('closing returns focus to the button that opened it', async () => {
    const trigger = await renderPreferences();
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('button', { name: /^Close privacy/ }));
    await vi.waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(document.activeElement).toBe(trigger);
    });
  });

  test('turning analytics off saves the choice and updates the status', async () => {
    fireEvent.click(await renderPreferences());
    const toggle = screen.getByRole<HTMLInputElement>('switch', { name: 'Allow optional analytics' });
    expect(toggle.checked).toBe(true);
    fireEvent.click(toggle);
    expect(toggle.checked).toBe(false);
    expect(localStorage.getItem(PREFERENCE_KEY)).toBe('disabled');
    expect(screen.getByText('Optional analytics are off for this browser and device.')).toBeTruthy();
  });

  test('explains when the choice cannot be saved', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('storage unavailable'); });
    try {
      fireEvent.click(await renderPreferences());
      const toggle = screen.getByRole<HTMLInputElement>('switch', { name: 'Allow optional analytics' });
      fireEvent.click(toggle);
      expect(screen.getByRole('alert').textContent).toContain('could not save this preference');
      expect(toggle.checked).toBe(false);
      expect(toggle.disabled).toBe(true);
    } finally {
      setItem.mockRestore();
    }
  });
});
