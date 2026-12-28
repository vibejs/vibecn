import { mount } from '@usevibejs/ui/testing';
import { expect, it, vi } from 'vitest';
import Listeners from './Listeners.vibe';

it('calls the listeners of the app next to the ones of the component', async () => {
  const log = vi.fn<(name: string, value?: unknown) => void>();
  const wrapper = mount(Listeners, { props: { log } });
  const input = wrapper.get('input[role="combobox"]');
  await input.setValue('ap');
  await input.trigger('keydown', { key: 'Escape' });
  expect(log.mock.calls).toEqual([
    ['input', 'ap'],
    ['keydown', 'Escape'],
  ]);
  expect(input.attributes('aria-expanded')).toBe('false');

  log.mockClear();
  const viewport = wrapper.get('[data-slot="message-scroller-viewport"]').element as HTMLElement;
  viewport.scrollTo = vi.fn<(options?: ScrollToOptions | number, y?: number) => void>();
  await wrapper.get('[data-slot="message-scroller-button"]').trigger('click');
  expect(viewport.scrollTo).toHaveBeenCalledOnce();
  expect(log.mock.calls).toEqual([['click', 'click']]);

  log.mockClear();
  const item = wrapper.get('[data-slot="toggle-group-item"]');
  await item.trigger('click');
  expect(item.attributes('aria-pressed')).toBe('true');
  await item.trigger('click');
  expect(log.mock.calls).toEqual([
    ['pressed', true],
    ['pressed', false],
  ]);
});
