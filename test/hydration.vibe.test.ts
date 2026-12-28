import { createApp, hydrate, type Component } from '@usevibejs/ui';
import { renderToString } from '@usevibejs/ui/server';
import { flushPromises } from '@usevibejs/ui/testing';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Calendar from '../site/src/components/ui/Calendar.vibe';
import ServerOverlays from './ServerOverlays.vibe';
import Welcome from './Welcome.vibe';

let container: HTMLElement;
let stop: (() => void) | undefined;

beforeEach(() => {
  container = document.body.appendChild(document.createElement('div'));
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});
afterEach(() => {
  stop?.();
  stop = undefined;
  container.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function serve(component: Component, props?: Record<string, unknown>): void {
  const browser = window;
  vi.stubGlobal('window', undefined);
  const html = renderToString(createApp(component, props));
  vi.stubGlobal('window', browser);
  container.innerHTML = new DOMParser().parseFromString(html, 'text/html').body.innerHTML;
}
async function takeOver(component: Component, props?: Record<string, unknown>): Promise<void> {
  const app = createApp(component, props);
  hydrate(app, container);
  stop = () => app.unmount();
  await flushPromises();
}

it.each(
  Object.entries(import.meta.glob<Component>('../site/src/examples/*.vibe', { import: 'default' })),
)('takes over the server HTML of %s', async (_path, load) => {
  const component = await load();
  serve(component);
  const [first] = container.children;
  await takeOver(component);
  expect(container.children[0]).toBe(first);
});

it('opens overlays that are open at first', async () => {
  serve(ServerOverlays, { open: true });
  const closed = '[popover]:not([data-popover-open]), dialog:not([open])';
  expect(container.querySelectorAll(closed)).toHaveLength(11);
  await takeOver(ServerOverlays, { open: true });
  expect([...container.querySelectorAll<HTMLElement>(closed)].map((el) => el.dataset.slot)).toEqual(
    [],
  );
});

it('shows a toast that the setup of a page raises', async () => {
  serve(Welcome, { name: 'Ada' });
  expect(container.textContent).not.toContain('Welcome back');
  await takeOver(Welcome, { name: 'Ada' });
  expect(container.querySelector('ol')!.textContent).toBe('Welcome back, Ada');
});

it('shows the current month of the browser when the clock of the server is in another one', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 31, 23));
  serve(Calendar);
  vi.setSystemTime(new Date(2027, 0, 1, 1));
  await takeOver(Calendar);
  expect(container.textContent).toContain('January 2027');
  expect(container.querySelector('[data-slot="calendar"]')!.className).not.toContain('invisible');
  const today = [...container.querySelectorAll<HTMLElement>('[aria-current="date"]')];
  expect(today.map((day) => day.dataset.date)).toEqual(['2027-01-01']);
});
