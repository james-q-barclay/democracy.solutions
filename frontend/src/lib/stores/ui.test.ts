// UI store tests
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { ui } from './ui.svelte';

describe('UIStore', () => {
  beforeEach(() => {
    // Clear all toasts before each test
    ui.toasts = [];
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts with empty toasts', () => {
    expect(ui.toasts).toEqual([]);
  });

  it('isNavigating starts as false', () => {
    expect(ui.isNavigating).toBe(false);
  });

  describe('addToast', () => {
    it('adds a toast with generated id', () => {
      const id = ui.addToast({ type: 'info', message: 'Test message' });

      expect(ui.toasts).toHaveLength(1);
      expect(ui.toasts[0].id).toBe(id);
      expect(ui.toasts[0].type).toBe('info');
      expect(ui.toasts[0].message).toBe('Test message');
    });

    it('auto-removes toast after default duration (5s)', () => {
      ui.addToast({ type: 'info', message: 'Test' });

      expect(ui.toasts).toHaveLength(1);

      vi.advanceTimersByTime(5000);

      expect(ui.toasts).toHaveLength(0);
    });

    it('respects custom duration', () => {
      ui.addToast({ type: 'info', message: 'Test', duration: 2000 });

      expect(ui.toasts).toHaveLength(1);

      vi.advanceTimersByTime(1999);
      expect(ui.toasts).toHaveLength(1);

      vi.advanceTimersByTime(1);
      expect(ui.toasts).toHaveLength(0);
    });
  });

  describe('removeToast', () => {
    it('removes toast by id', () => {
      const id1 = ui.addToast({ type: 'info', message: 'Toast 1' });
      const id2 = ui.addToast({ type: 'info', message: 'Toast 2' });

      expect(ui.toasts).toHaveLength(2);

      ui.removeToast(id1);

      expect(ui.toasts).toHaveLength(1);
      expect(ui.toasts[0].id).toBe(id2);
    });

    it('handles non-existent id gracefully', () => {
      ui.addToast({ type: 'info', message: 'Toast' });

      ui.removeToast('non-existent-id');

      expect(ui.toasts).toHaveLength(1);
    });
  });

  describe('convenience methods', () => {
    it('success creates success toast', () => {
      ui.success('Success message');

      expect(ui.toasts).toHaveLength(1);
      expect(ui.toasts[0].type).toBe('success');
      expect(ui.toasts[0].message).toBe('Success message');
    });

    it('error creates error toast with 8s duration', () => {
      ui.error('Error message');

      expect(ui.toasts).toHaveLength(1);
      expect(ui.toasts[0].type).toBe('error');
      expect(ui.toasts[0].message).toBe('Error message');

      // Should still be there at 5s
      vi.advanceTimersByTime(5000);
      expect(ui.toasts).toHaveLength(1);

      // Should be gone at 8s
      vi.advanceTimersByTime(3000);
      expect(ui.toasts).toHaveLength(0);
    });

    it('info creates info toast', () => {
      ui.info('Info message');

      expect(ui.toasts).toHaveLength(1);
      expect(ui.toasts[0].type).toBe('info');
    });

    it('warning creates warning toast', () => {
      ui.warning('Warning message');

      expect(ui.toasts).toHaveLength(1);
      expect(ui.toasts[0].type).toBe('warning');
    });
  });
});
