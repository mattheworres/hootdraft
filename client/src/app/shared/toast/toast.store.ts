import { patchState, signalStore, withMethods, withProps, withState } from '@ngrx/signals';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface Toast {
  id: number;
  type: ToastType;
  message: string;
  /** No title unless the caller gives one (W-28 in docs/flow-inventory.md) */
  title?: string;
}

// The timings and the limit of the AngularJS client's toastr settings
const SHOW_MS = 5000;
const SHOW_AFTER_HOVER_MS = 1000;
const MOST_TOASTS = 5;

/** The toast messages in the top right corner. The newest is first. */
export const ToastStore = signalStore(
  { providedIn: 'root' },
  withState({ toasts: [] as Toast[] }),
  withProps(() => ({
    _timers: new Map<number, ReturnType<typeof setTimeout>>(),
    _nextId: { value: 1 },
    // With five toasts open, toastr holds the next ones back until one closes
    _waiting: [] as Toast[],
  })),
  withMethods((store) => {
    const stopTimer = (id: number) => {
      clearTimeout(store._timers.get(id));
      store._timers.delete(id);
    };

    const startTimer = (id: number, ms: number) => {
      stopTimer(id);
      store._timers.set(
        id,
        setTimeout(() => dismiss(id), ms),
      );
    };

    const open = (toast: Toast) => {
      patchState(store, { toasts: [toast, ...store.toasts()] });
      startTimer(toast.id, SHOW_MS);
    };

    function dismiss(id: number) {
      stopTimer(id);
      patchState(store, { toasts: store.toasts().filter((toast) => toast.id !== id) });

      const next = store._waiting.shift();

      if (next) {
        open(next);
      }
    }

    const nextId = () => {
      const id = store._nextId.value;
      store._nextId.value += 1;

      return id;
    };

    const show = (type: ToastType, message: string, title?: string) => {
      const toast: Toast = {
        id: nextId(),
        type,
        message,
        ...(title === undefined ? {} : { title }),
      };

      if (store.toasts().length < MOST_TOASTS) {
        open(toast);
      } else {
        store._waiting.push(toast);
      }
    };

    return {
      success: (message: string, title?: string) => show('success', message, title),
      error: (message: string, title?: string) => show('error', message, title),
      info: (message: string, title?: string) => show('info', message, title),
      warning: (message: string, title?: string) => show('warning', message, title),
      dismiss,
      /** The pointer is on the toast: it stays until the pointer leaves. */
      hold: (id: number) => stopTimer(id),
      release: (id: number) => startTimer(id, SHOW_AFTER_HOVER_MS),
      clear: () => {
        store._waiting.length = 0;
        store.toasts().forEach((toast) => dismiss(toast.id));
      },
    };
  }),
);
