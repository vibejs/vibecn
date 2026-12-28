import { flushPromises, mount } from '@usevibejs/ui/testing';
import { afterEach, describe, expect, it } from 'vitest';
import FormErrorSummary from '../site/src/components/ui/FormErrorSummary.vibe';
import FormDemo from '../site/src/examples/form-demo.vibe';
import FormSummary from '../site/src/examples/form-summary.vibe';

const mounted: ReturnType<typeof mount>[] = [];
function render(component: Parameters<typeof mount>[0], props = {}): ReturnType<typeof mount> {
  const wrapper = mount(component, { props, attachTo: document.body });
  mounted.push(wrapper);
  return wrapper;
}
afterEach(() => {
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
});

async function submit(wrapper: ReturnType<typeof mount>): Promise<void> {
  wrapper.get('form').element.dispatchEvent(new Event('submit', { cancelable: true }));
  await flushPromises();
}
/** The control that a label names, and the texts that describe it. */
function control(wrapper: ReturnType<typeof mount>, label: string) {
  const { htmlFor } = wrapper
    .findAll<HTMLLabelElement>('label')
    .find((item) => item.text().startsWith(label))!.element;
  const element = document.getElementById(htmlFor)!;
  const ids = element.getAttribute('aria-describedby')?.split(' ') ?? [];
  return { element, description: ids.map((id) => document.getElementById(id)?.textContent) };
}

describe('Form', () => {
  it('links a control to its label, description and errors', async () => {
    const wrapper = render(FormDemo);
    expect(control(wrapper, 'Title').element.getAttribute('aria-required')).toBe('true');
    expect(control(wrapper, 'Title').description).toEqual(['One sentence is enough.']);
    expect(control(wrapper, 'Details').element.tagName).toBe('TEXTAREA');
    expect(control(wrapper, 'Details').element.hasAttribute('aria-required')).toBe(false);

    await submit(wrapper);
    const title = control(wrapper, 'Title');
    expect(title.description).toEqual(['One sentence is enough.', 'Enter a title.']);
    expect(title.element.getAttribute('aria-invalid')).toBe('true');
    expect(title.element.closest('[data-invalid]')).not.toBeNull();
    expect(document.activeElement).toBe(title.element);
    const area = control(wrapper, 'Area');
    expect(area.element.dataset.slot).toBe('select-trigger');
    expect(area.description).toEqual(['Choose an area.']);
  });
  it('submits the values after the errors are gone', async () => {
    const wrapper = render(FormDemo);
    await submit(wrapper);
    await wrapper.get<HTMLInputElement>('input[name="title"]').setValue('Totals are wrong');
    expect(control(wrapper, 'Title').description).toEqual(['One sentence is enough.']);
    wrapper
      .findAll<HTMLElement>('[data-slot="select-item"]')
      .find((item) => item.text() === 'Reports')!
      .element.click();
    await submit(wrapper);
    expect(wrapper.find('[data-invalid]').exists()).toBe(false);
    expect(wrapper.get('[role="status"]').text()).toBe('Sent “Totals are wrong” to reports.');
  });
  it('lists the messages of the fields and of the form in a summary with the focus', async () => {
    const wrapper = render(FormSummary);
    const summary = '[data-slot="form-error-summary"]';
    expect(wrapper.find(summary).exists()).toBe(false);
    await submit(wrapper);
    expect(wrapper.findAll(`${summary} li`).map((item) => item.text())).toEqual([
      'Use at least 12 characters.',
    ]);
    expect(document.activeElement).toBe(wrapper.get(summary).element);

    await wrapper.get<HTMLInputElement>('input[name="password"]').setValue('correct horse');
    await submit(wrapper);
    expect(wrapper.get(summary).text()).toContain('The two passwords are different.');
    await wrapper.get<HTMLInputElement>('input[name="repeat"]').setValue('correct horse');
    await submit(wrapper);
    expect(wrapper.find(summary).exists()).toBe(false);
    expect(wrapper.get('[role="status"]').text()).toBe('Password changed.');
  });
  it('shows a repeated message once', () => {
    const wrapper = render(FormErrorSummary, { messages: ['Required', 'Required'] });
    expect(wrapper.findAll('li')).toHaveLength(1);
  });
});
