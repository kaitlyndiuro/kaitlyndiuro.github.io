import { afterEach } from '@jest/globals';
import { cleanup } from '@testing-library/react';

/*
 * jsdom has no layout engine, so it does not provide ResizeObserver. Like the real
 * one, this stand-in throws an error if it's given something that isn't an element.
 */
globalThis.ResizeObserver = class {
  observe(target: Element) {
    if (!(target instanceof Element)) throw new TypeError('Expected an element.');
  }
  unobserve() {}
  disconnect() {}
};

// Minimal modal behavior for jsdom versions that do not implement it.
HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
  this.open = true;
};
HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
  this.open = false;
  this.dispatchEvent(new Event('close'));
};

afterEach(() => {
  cleanup();
  localStorage.clear();
});
