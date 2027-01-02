import { beforeEach, describe, expect, jest, test } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import * as React from 'react';

const PREFERENCE_KEY = 'analytics-preference';

// The analytics module keeps page-level state, so each test loads a fresh copy.
async function renderPreferences() {
  const { PrivacyPreferences } = await import('./PrivacyPreferences');
  render(<PrivacyPreferences />);
  return screen.getByRole('button', { name: 'Privacy & Analytics' });
}

describe('PrivacyPreferences', () => {
  beforeEach(() => {
    jest.resetModules();
    // Keep the same React that Testing Library renders with.
    jest.doMock('react', () => React);
  });

  test('stays closed until requested, then focuses the dialog', async () => {
    const trigger = await renderPreferences();
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(trigger);
    expect(document.activeElement).toBe(
      screen.getByRole('dialog', { name: 'Privacy & Analytics' }),
    );
  });

  test('closing returns focus to the button that opened it', async () => {
    const trigger = await renderPreferences();
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('button', { name: /^Close privacy/ }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(document.activeElement).toBe(trigger);
    });
  });

  test('pressing Escape closes the dialog', async () => {
    fireEvent.click(await renderPreferences());
    // jsdom doesn't react to Escape. Browsers send the dialog a "cancel" event for it.
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  test('turning analytics off saves the choice and updates the status', async () => {
    fireEvent.click(await renderPreferences());
    const toggle = screen.getByRole<HTMLInputElement>('switch', {
      name: 'Allow optional analytics',
    });
    expect(toggle.checked).toBe(true);
    fireEvent.click(toggle);
    expect(toggle.checked).toBe(false);
    expect(localStorage.getItem(PREFERENCE_KEY)).toBe('disabled');
    expect(
      screen.getByText('Optional analytics are off for this browser and device.'),
    ).toBeTruthy();
  });

  test('turning analytics back on saves the choice', async () => {
    localStorage.setItem(PREFERENCE_KEY, 'disabled');
    fireEvent.click(await renderPreferences());
    const toggle = screen.getByRole('switch', { name: 'Allow optional analytics' });
    fireEvent.click(toggle);
    fireEvent.click(toggle);
    expect(localStorage.getItem(PREFERENCE_KEY)).toBe('enabled');
  });

  test.each([
    ['enabled', /allowed by your preference/, { checked: true, disabled: false }],
    ['gpc', /sends a Global Privacy Control signal/, { checked: false, disabled: true }],
    ['region-blocked', /unavailable in this region/, { checked: false, disabled: true }],
    ['error', /could not be checked/, { checked: true, disabled: false }],
  ] as const)('explains the "%s" status', async (status, message, expectedSwitch) => {
    const analytics = await import('./analytics');
    jest.spyOn(analytics, 'getAnalyticsStatus').mockReturnValue(status);
    jest.spyOn(analytics, 'subscribeAnalyticsStatus').mockReturnValue(() => {});

    fireEvent.click(await renderPreferences());
    expect(screen.getByText(message)).toBeTruthy();
    expect(screen.getByRole('switch')).toMatchObject(expectedSwitch);
  });

  test('the checkbox works while availability is still being checked', async () => {
    fireEvent.click(await renderPreferences());
    expect(screen.getByText('Checking whether optional analytics are available.')).toBeTruthy();

    const toggle = screen.getByRole<HTMLInputElement>('switch', {
      name: 'Allow optional analytics',
    });
    expect(toggle.disabled).toBe(false);
    fireEvent.click(toggle);
    expect(toggle.checked).toBe(false);
    expect(screen.queryByRole('button', { name: 'Turn analytics off' })).toBeNull();
  });

  test('opens by itself once after the page reloads for an opt-out', async () => {
    sessionStorage.setItem('reopen-privacy-dialog', 'true');
    const trigger = await renderPreferences();
    expect(document.activeElement).toBe(
      screen.getByRole('dialog', { name: 'Privacy & Analytics' }),
    );
    expect(sessionStorage.getItem('reopen-privacy-dialog')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /^Close privacy/ }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(document.activeElement).toBe(trigger);
    });
  });

  test('the privacy text can be scrolled by keyboard and shows a hint until the end', async () => {
    fireEvent.click(await renderPreferences());
    const copy = screen.getByRole('region', { name: 'Privacy details' });
    expect(copy.tabIndex).toBe(0);
    // jsdom has no layout, so give the text area a size: 300px of text in a 100px space.
    Object.defineProperties(copy, {
      scrollHeight: { value: 300 },
      clientHeight: { value: 100 },
    });

    fireEvent.scroll(copy, { target: { scrollTop: 50 } });
    expect(screen.getByText(/^Scroll for more/)).toBeTruthy();

    fireEvent.scroll(copy, { target: { scrollTop: 200 } });
    expect(screen.queryByText(/^Scroll for more/)).toBeNull();
  });

  test('leaves focus alone if the dialog is still open after a close event', async () => {
    const trigger = await renderPreferences();
    fireEvent.click(trigger);
    const dialog = screen.getByRole<HTMLDialogElement>('dialog');
    let focusedDuringEvent: Element | null = null;
    dialog.addEventListener('close', () => (focusedDuringEvent ??= document.activeElement));

    // Send the event without closing the dialog first, which a browser wouldn't do.
    dialog.dispatchEvent(new Event('close'));
    expect(focusedDuringEvent).toBe(dialog);
  });

  /*
   * The component finds its dialog and text area through useRef, and checks that each
   * one exists before using it. This makes useRef always come back empty, as if they
   * were missing from the page.
   */
  test('does not crash if the dialog and text area are missing', async () => {
    const emptyRef = Object.freeze({
      get current() {
        return null;
      },
      set current(_element) {},
    });
    jest.doMock('react', () => ({ ...React, useRef: () => emptyRef }));

    fireEvent.click(await renderPreferences());
    // The dialog never opened, so it has to be looked up as a hidden element.
    fireEvent.scroll(screen.getByRole('region', { name: 'Privacy details', hidden: true }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByText(/^Scroll for more/)).toBeNull();
  });

  test('explains when the choice cannot be saved', async () => {
    const setItem = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage unavailable');
    });
    try {
      fireEvent.click(await renderPreferences());
      const toggle = screen.getByRole<HTMLInputElement>('switch', {
        name: 'Allow optional analytics',
      });
      fireEvent.click(toggle);
      expect(screen.getByRole('alert').textContent).toContain('could not save this preference');
      expect(toggle.checked).toBe(false);
      expect(toggle.disabled).toBe(true);
    } finally {
      setItem.mockRestore();
    }
  });
});
