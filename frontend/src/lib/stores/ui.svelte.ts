// UI store using Svelte 5 runes
import type { ToastMessage } from '$lib/types';
import { TOAST_DURATION_MS, ERROR_TOAST_DURATION_MS } from '$lib/constants';

class UIStore {
  toasts = $state<ToastMessage[]>([]);
  isNavigating = $state(false);

  addToast(toast: Omit<ToastMessage, 'id'>) {
    const id = crypto.randomUUID();
    const newToast: ToastMessage = { ...toast, id };
    this.toasts = [...this.toasts, newToast];

    // Auto-remove after duration
    const duration = toast.duration ?? TOAST_DURATION_MS;
    setTimeout(() => this.removeToast(id), duration);

    return id;
  }

  removeToast(id: string) {
    this.toasts = this.toasts.filter((t) => t.id !== id);
  }

  success(message: string, duration?: number) {
    return this.addToast({ type: 'success', message, duration });
  }

  error(message: string, duration?: number) {
    return this.addToast({ type: 'error', message, duration: duration ?? ERROR_TOAST_DURATION_MS });
  }

  info(message: string, duration?: number) {
    return this.addToast({ type: 'info', message, duration });
  }

  warning(message: string, duration?: number) {
    return this.addToast({ type: 'warning', message, duration });
  }
}

export const ui = new UIStore();
