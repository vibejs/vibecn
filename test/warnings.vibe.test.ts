import { flushPromises, mount } from '@usevibejs/ui/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from '../registry/lib/toast.ts';
import DataTable from '../site/src/components/ui/DataTable.vibe';
import Toaster from '../site/src/components/ui/Toaster.vibe';
import Values from './Values.vibe';
import Windows from './Windows.vibe';

const warn = vi.spyOn(console, 'warn');
beforeEach(() => void warn.mockReset());
afterEach(() => {
  vi.unstubAllEnvs();
  document.body.innerHTML = '';
});

describe.each(['dialog', 'alert-dialog', 'sheet', 'drawer', 'popover'])(
  'the name of a %s',
  (name) => {
    const open = async (props: Record<string, string>) => {
      const wrapper = mount(Windows, { props, attachTo: document.body });
      const content = wrapper.get(`[data-slot="${name}-content"]`);
      // The browser opens a popover from its trigger; jsdom does not.
      if (name === 'popover') (content.element as HTMLElement).showPopover();
      else await wrapper.get(`[data-slot="${name}-trigger"]`).trigger('click');
      await flushPromises();
      const text = (attribute: string): string | undefined => {
        const id = content.attributes(attribute);
        return id === undefined ? undefined : wrapper.get(`#${id}`).text();
      };
      return {
        wrapper,
        content,
        name: () => text('aria-labelledby'),
        describe: () => text('aria-describedby'),
      };
    };

    it('comes from its title, also when the title changes or has its own id', async () => {
      const window = await open({ title: 'Size' });
      expect(window.name()).toBe('Size');
      expect(window.describe()).toBeUndefined();
      await window.wrapper.setProps({ title: 'Weight', description: 'In grams' });
      await flushPromises();
      expect(window.name()).toBe('Weight');
      expect(window.describe()).toBe('In grams');
      await window.wrapper.setProps({ title: 'Own id', id: 'own' });
      await flushPromises();
      expect(window.content.attributes('aria-labelledby')).toBe('own');
      expect(warn).not.toHaveBeenCalled();
    });
    it('can be a label, and is reported when it is missing', async () => {
      const labelled = await open({ label: 'Size' });
      expect(labelled.content.attributes('aria-labelledby')).toBeUndefined();
      expect(warn).not.toHaveBeenCalled();
      const nameless = await open({});
      expect(warn).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining('no name'),
        nameless.content.element,
      );
    });
  },
);

it('keeps the name of a title that replaces another one', async () => {
  const wrapper = mount(Windows, { props: { title: 'Size' }, attachTo: document.body });
  await wrapper.setProps({ step: 'Weight', title: '' });
  await flushPromises();
  const id = wrapper.get('[data-slot="dialog-content"]').attributes('aria-labelledby');
  expect(wrapper.get(`#${id}`).text()).toBe('Weight');
});

describe('values that match nothing', () => {
  it('gives every tab its own id', () => {
    const wrapper = mount(Values);
    const ids = wrapper.findAll('[role="tab"]').map((tab) => tab.attributes('id'));
    expect(new Set(ids).size).toBe(4);
    expect(
      wrapper.findAll('[role="tabpanel"]').map((panel) => panel.attributes('aria-labelledby')),
    ).toEqual(ids);
    expect(warn).not.toHaveBeenCalled();
  });
  it('reports a tab that does not exist', async () => {
    const wrapper = mount(Values);
    await wrapper.setProps({ tab: 'Other' });
    await flushPromises();
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('"Other"'));
    warn.mockClear();
    mount(Values, { props: { tab: '' } });
    await flushPromises();
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('""'));
  });
  it('reports a table column whose key no row has, once the rows are there', async () => {
    const columns = [
      { accessorKey: 'email', header: 'Email' },
      { accessorKey: 'owner.name', header: 'Owner' },
      { header: 'Totals', columns: [{ accessorKey: 'amuont', header: 'Amount' }] },
      { id: 'actions', header: 'Actions' },
    ];
    const wrapper = mount(DataTable, { props: { columns } });
    await flushPromises();
    expect(warn).not.toHaveBeenCalled();
    const row = { email: 'ada@example.com', amount: 1, owner: { name: 'Ada' } };
    await wrapper.setProps({ data: [row] });
    await flushPromises();
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('"amuont"'));
    await wrapper.setProps({ data: [row, { ...row, email: 'blair@example.com' }] });
    await flushPromises();
    expect(warn).toHaveBeenCalledOnce();
  });
  it('reports a selected value that no item has, once the items are there', async () => {
    const wrapper = mount(Values, { props: { fruit: 'pear', fruits: [] } });
    await flushPromises();
    expect(warn).not.toHaveBeenCalled();
    await wrapper.setProps({ fruits: ['apple'] });
    await flushPromises();
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('"pear"'));
    await wrapper.setProps({ fruit: 'apple' });
    await flushPromises();
    expect(warn).toHaveBeenCalledOnce();
  });
});

describe('a toast without a Toaster', () => {
  afterEach(() => toast.dismiss());

  it('is reported, but not when the Toaster mounts in the same tick', async () => {
    toast('Saved');
    await flushPromises();
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('<Toaster />'));
    warn.mockClear();
    toast('Saved');
    const toaster = mount(Toaster);
    await flushPromises();
    expect(warn).not.toHaveBeenCalled();
    toaster.unmount();
    toast('Saved');
    await flushPromises();
    expect(warn).toHaveBeenCalledOnce();
  });
  it('is silent in production', async () => {
    vi.stubEnv('DEV', false);
    toast('Saved');
    await flushPromises();
    expect(warn).not.toHaveBeenCalled();
  });
});
