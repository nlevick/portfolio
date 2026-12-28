import { afterEach, beforeEach, expect, test } from 'vitest';
import { assembleHtml } from '../../../scripts/assemble-html';
import { initDashboardDialog } from './dashboard-dialog';

const page = new DOMParser().parseFromString(assembleHtml(), 'text/html');

beforeEach(() => {
  document.body.replaceChildren(
    page.getElementById('stock-dashboard')!.cloneNode(true)
  );
});

afterEach(() => document.body.replaceChildren());

test('keyboard activation opens the image and native Escape and Close return focus', () => {
  const opener = document.querySelector('button')!;
  const dialog = document.querySelector('dialog')!;
  const close = dialog.querySelector('button')!;
  dialog.showModal = () => {
    dialog.open = true;
    close.focus();
  };
  dialog.close = () => {
    dialog.open = false;
    dialog.dispatchEvent(new Event('close'));
  };
  initDashboardDialog();
  for (const action of ['Escape', 'Close']) {
    opener.focus();
    opener.dispatchEvent(new MouseEvent('click', { detail: 0 }));
    expect(dialog.open).toBe(true);
    expect(document.activeElement).toBe(close);
    if (action === 'Escape') {
      if (dialog.dispatchEvent(new Event('cancel', { cancelable: true })))
        dialog.close();
    } else {
      expect(close.getAttribute('aria-label')).toBe('Close');
      expect(close.form?.getAttribute('method')).toBe('dialog');
      close.form!.onsubmit = (event) => {
        event.preventDefault();
        dialog.close();
      };
      close.click();
    }
    expect(dialog.open).toBe(false);
    expect(document.activeElement).toBe(opener);
  }
});

test('without showModal the preview and description remain available', () => {
  Object.defineProperty(document.querySelector('dialog')!, 'showModal', {
    value: undefined,
  });
  initDashboardDialog();
  expect(document.querySelector('button')!.disabled).toBe(true);
  expect(
    document.querySelector<HTMLImageElement>('.screen img')!.alt
  ).toContain('SPY chart');
  expect(document.querySelector('p')!.textContent).toContain('React and D3');
});
