// Toast notifications: call `toast()` anywhere, render them with one <Toaster /> in the app.
import { nextTick, onMounted, onUnmounted, ref, type Ref } from '@usevibejs/ui';
import { warn } from './warn.ts';

export type ToastType = 'default' | 'success' | 'info' | 'warning' | 'error' | 'loading';

export interface ToastAction {
  label: string;
  onClick: (event: MouseEvent) => void;
}

export interface ToastOptions {
  /** Reusing an id replaces that toast, for example to turn a loading toast into a result. */
  id?: string;
  description?: string;
  /** Milliseconds before the toast closes; `Infinity` keeps it. The Toaster sets the default. */
  duration?: number;
  action?: ToastAction;
}

export interface Toast extends ToastOptions {
  id: string;
  type: ToastType;
  title: string;
}

/** The toasts of each mounted Toaster. */
const lists = new Set<Ref<Toast[]>>();
/** The toasts for the next Toaster that mounts. */
let waiting: Toast[] = [];

/** Returns the toasts that the calling Toaster shows, oldest first. */
export function useToaster(): Ref<Toast[]> {
  const toasts = ref<Toast[]>([]);
  onMounted(() => {
    toasts.value = waiting;
    waiting = [];
    lists.add(toasts);
  });
  onUnmounted(() => lists.delete(toasts));
  return toasts;
}

function change(update: (toasts: Toast[]) => Toast[]): void {
  // All visitors of a server share this module. The browser runs the same setup and shows the toast.
  if (typeof window !== 'undefined') {
    if (!lists.size) waiting = update(waiting);
    for (const list of lists) list.value = update(list.value);
  }
}

let count = 0;
function show(type: ToastType, title: string, options: ToastOptions = {}): string {
  const id = options.id ?? `toast-${++count}`;
  const next: Toast = { ...options, id, type, title };
  change((toasts) =>
    toasts.some((item) => item.id === id)
      ? toasts.map((item) => (item.id === id ? next : item))
      : [...toasts, next],
  );
  // The Toaster can mount in the same tick.
  void nextTick(() => {
    if (waiting.includes(next))
      warn(`The toast "${title}" is not shown: add one <Toaster /> to the app.`);
  });
  return id;
}

type Message<T> = string | ((value: T) => string);
const text = <T>(message: Message<T>, value: T): string =>
  typeof message === 'function' ? message(value) : message;

/** Shows a toast and returns its id. */
export const toast = Object.assign(
  (title: string, options?: ToastOptions): string => show('default', title, options),
  {
    success: (title: string, options?: ToastOptions): string => show('success', title, options),
    info: (title: string, options?: ToastOptions): string => show('info', title, options),
    warning: (title: string, options?: ToastOptions): string => show('warning', title, options),
    error: (title: string, options?: ToastOptions): string => show('error', title, options),
    loading: (title: string, options?: ToastOptions): string => show('loading', title, options),
    /** Closes one toast, or all of them without an id. */
    dismiss(id?: string): void {
      change((toasts) => (id === undefined ? [] : toasts.filter((item) => item.id !== id)));
    },
    /** Shows a loading toast that turns into a success or error toast when `promise` settles. */
    promise<T>(
      promise: Promise<T>,
      messages: { loading: string; success: Message<T>; error: Message<unknown> },
      options?: ToastOptions,
    ): string {
      const id = show('loading', messages.loading, options);
      promise.then(
        (value) => show('success', text(messages.success, value), { ...options, id }),
        (error: unknown) => show('error', text(messages.error, error), { ...options, id }),
      );
      return id;
    },
  },
);
