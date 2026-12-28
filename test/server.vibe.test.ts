import { createApp, nextTick, type Component } from '@usevibejs/ui';
import { renderToString } from '@usevibejs/ui/server';
import { expect, it, vi } from 'vitest';
import MessageScroller from '../site/src/examples/message-scroller-demo.vibe';
import ServerOverlays from './ServerOverlays.vibe';
import Welcome from './Welcome.vibe';

const examples = import.meta.glob<Component>('../site/src/examples/*.vibe', { import: 'default' });

it.each(Object.entries(examples))('renders %s', async (_path, load) => {
  const component = await load();
  expect(() => renderToString(createApp(component))).not.toThrow();
});

it.each([false, true])('renders overlays with open = %s', (open) => {
  const html = renderToString(createApp(ServerOverlays, { open }));
  for (const text of ['Select item', 'Dialog text', 'Popover text', 'Menu item', 'Tooltip text'])
    expect(html).toContain(text);
});

it('renders the messages of a conversation', () => {
  expect(renderToString(createApp(MessageScroller))).toContain('Question number 1?');
});

it('leaves a toast to the browser, so that no visitor sees the toast of another', async () => {
  const warn = vi.spyOn(console, 'warn');
  const first = renderToString(createApp(Welcome, { name: 'Ada' }));
  const second = renderToString(createApp(Welcome, { name: 'Grace' }));
  for (const html of [first, second]) {
    expect(html).toContain('data-slot="toaster"');
    expect(html).not.toContain('Welcome back');
  }
  await nextTick();
  expect(warn).not.toHaveBeenCalled();
});
