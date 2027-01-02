import { beforeEach, expect, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react';
import { Menu } from './Menu';

const isOpen = () =>
  screen.getByRole('button', { name: 'Menu' }).getAttribute('aria-expanded') === 'true';

// Start each test with the menu open.
beforeEach(() => {
  render(
    <>
      <Menu>
        <a href="#skills">Skills</a>
      </Menu>
      <a href="#outside">Outside</a>
    </>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
  expect(isOpen()).toBe(true);
});

test('the button closes the menu again', () => {
  fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
  expect(isOpen()).toBe(false);
});

test('choosing a link closes the menu', () => {
  fireEvent.click(screen.getByRole('link', { name: 'Skills' }));
  expect(isOpen()).toBe(false);
});

test('Escape closes the menu and returns to the button', () => {
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(isOpen()).toBe(false);
  expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Menu' }));
});

test('other keys leave the menu open', () => {
  fireEvent.keyDown(document, { key: 'Tab' });
  expect(isOpen()).toBe(true);
});

test('moving around inside the menu leaves it open', () => {
  fireEvent.focusIn(screen.getByRole('link', { name: 'Skills' }));
  expect(isOpen()).toBe(true);
});

test.each([
  ['tapping', () => fireEvent.pointerDown(screen.getByRole('link', { name: 'Outside' }))],
  ['tabbing', () => fireEvent.focusIn(screen.getByRole('link', { name: 'Outside' }))],
])('%s outside the menu closes it', (_name, leave) => {
  leave();
  expect(isOpen()).toBe(false);
});
