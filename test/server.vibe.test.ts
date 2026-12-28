import { createApp } from '@usevibejs/ui';
import { afterEach, expect, it, vi } from 'vitest';
import ServerOverlays from './ServerOverlays.vibe';

const browser = window;
afterEach(() => {
  vi.stubGlobal('window', browser);
});

// The server renderer of vibe.js 0.2 has a document but no window.
it.each([false, true])('renders overlays without a window, with open = %s', (open) => {
  const container = document.createElement('div');
  const app = createApp(ServerOverlays, { open });
  const errors: unknown[] = [];
  app.config.errorHandler = (error) => errors.push(error);
  vi.stubGlobal('window', undefined);
  app.mount(container);
  expect(errors).toEqual([]);
  for (const text of ['Select item', 'Dialog text', 'Popover text', 'Menu item', 'Tooltip text'])
    expect(container.textContent).toContain(text);
});
