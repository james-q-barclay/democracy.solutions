// Card component tests
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import Card from './Card.svelte';

// Note: Svelte 5 snippets can't be easily mocked in unit tests
// We test the component behavior without children content
// Children rendering is tested via E2E tests

describe('Card', () => {
  describe('rendering', () => {
    it('renders as a div', () => {
      const { container } = render(Card, { props: {} });

      const card = container.querySelector('div');
      expect(card).toBeInTheDocument();
    });
  });

  describe('variants', () => {
    it('applies default variant styles by default', () => {
      const { container } = render(Card, { props: {} });

      const card = container.firstChild as HTMLElement;
      expect(card.className).toContain('bg-muted');
    });

    it('applies outlined variant styles', () => {
      const { container } = render(Card, { props: { variant: 'outlined' } });

      const card = container.firstChild as HTMLElement;
      expect(card.className).toContain('border');
      expect(card.className).toContain('bg-background');
    });

    it('applies elevated variant styles', () => {
      const { container } = render(Card, { props: { variant: 'elevated' } });

      const card = container.firstChild as HTMLElement;
      expect(card.className).toContain('shadow-lg');
      expect(card.className).toContain('bg-background');
    });
  });

  describe('padding', () => {
    it('applies medium padding by default', () => {
      const { container } = render(Card, { props: {} });

      const card = container.firstChild as HTMLElement;
      expect(card.className).toContain('p-5');
    });

    it('applies no padding when padding is none', () => {
      const { container } = render(Card, { props: { padding: 'none' } });

      const card = container.firstChild as HTMLElement;
      expect(card.className).not.toContain('p-3');
      expect(card.className).not.toContain('p-5');
      expect(card.className).not.toContain('p-8');
    });

    it('applies small padding', () => {
      const { container } = render(Card, { props: { padding: 'sm' } });

      const card = container.firstChild as HTMLElement;
      expect(card.className).toContain('p-3');
    });

    it('applies large padding', () => {
      const { container } = render(Card, { props: { padding: 'lg' } });

      const card = container.firstChild as HTMLElement;
      expect(card.className).toContain('p-8');
    });
  });

  describe('base styles', () => {
    it('always has rounded corners', () => {
      const { container } = render(Card, { props: {} });

      const card = container.firstChild as HTMLElement;
      expect(card.className).toContain('rounded-lg');
    });
  });

  describe('custom class', () => {
    it('merges custom class with base styles', () => {
      const { container } = render(Card, { props: { class: 'custom-class' } });

      const card = container.firstChild as HTMLElement;
      expect(card.className).toContain('custom-class');
      expect(card.className).toContain('rounded-lg'); // base style still present
    });
  });
});
