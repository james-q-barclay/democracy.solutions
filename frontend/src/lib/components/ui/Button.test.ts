// Button component tests
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import Button from './Button.svelte';

// Note: Svelte 5 snippets can't be easily mocked in unit tests
// We test the component behavior without children content
// Children rendering is tested via E2E tests

describe('Button', () => {
  describe('rendering', () => {
    it('renders as button by default', () => {
      render(Button, { props: {} });

      const button = screen.getByRole('button');
      expect(button).toBeInTheDocument();
    });

    it('renders as link when href provided', () => {
      render(Button, { props: { href: '/test' } });

      const link = screen.getByRole('link');
      expect(link).toBeInTheDocument();
      expect(link).toHaveAttribute('href', '/test');
    });
  });

  describe('variants', () => {
    it('applies primary variant styles by default', () => {
      render(Button, { props: {} });

      const button = screen.getByRole('button');
      expect(button.className).toContain('bg-primary');
    });

    it('applies secondary variant styles', () => {
      render(Button, { props: { variant: 'secondary' } });

      const button = screen.getByRole('button');
      expect(button.className).toContain('bg-secondary');
    });

    it('applies ghost variant styles', () => {
      render(Button, { props: { variant: 'ghost' } });

      const button = screen.getByRole('button');
      expect(button.className).toContain('bg-transparent');
    });

    it('applies danger variant styles', () => {
      render(Button, { props: { variant: 'danger' } });

      const button = screen.getByRole('button');
      expect(button.className).toContain('bg-error');
    });
  });

  describe('sizes', () => {
    it('applies medium size by default', () => {
      render(Button, { props: {} });

      const button = screen.getByRole('button');
      expect(button.className).toContain('px-4');
      expect(button.className).toContain('py-2');
    });

    it('applies small size', () => {
      render(Button, { props: { size: 'sm' } });

      const button = screen.getByRole('button');
      expect(button.className).toContain('px-3');
    });

    it('applies large size', () => {
      render(Button, { props: { size: 'lg' } });

      const button = screen.getByRole('button');
      expect(button.className).toContain('px-6');
    });
  });

  describe('states', () => {
    it('is disabled when disabled prop is true', () => {
      render(Button, { props: { disabled: true } });

      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
    });

    it('is disabled when loading', () => {
      render(Button, { props: { loading: true } });

      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
    });

    it('shows loading indicator when loading', () => {
      render(Button, { props: { loading: true } });

      // Loading indicator is a span with "..."
      const button = screen.getByRole('button');
      expect(button.textContent).toContain('...');
    });

    it('renders button when disabled with href', () => {
      // When disabled and href is provided, it should render as button, not link
      render(Button, { props: { href: '/test', disabled: true } });

      // Should be a button, not a link
      expect(screen.queryByRole('link')).not.toBeInTheDocument();
      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
    });
  });

  describe('interactions', () => {
    it('calls onclick handler when clicked', async () => {
      const handleClick = vi.fn();
      render(Button, { props: { onclick: handleClick } });

      const button = screen.getByRole('button');
      await fireEvent.click(button);

      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('button is disabled and has disabled attribute when disabled', () => {
      // Note: jsdom may still fire events on disabled buttons
      // We verify the button has the disabled attribute
      render(Button, { props: { disabled: true } });

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('disabled');
      expect(button).toBeDisabled();
    });
  });

  describe('type attribute', () => {
    it('has type="button" by default', () => {
      render(Button, { props: {} });

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('type', 'button');
    });

    it('accepts type="submit"', () => {
      render(Button, { props: { type: 'submit' } });

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('type', 'submit');
    });
  });

  describe('custom class', () => {
    it('merges custom class with base styles', () => {
      render(Button, { props: { class: 'custom-class' } });

      const button = screen.getByRole('button');
      expect(button.className).toContain('custom-class');
      expect(button.className).toContain('inline-flex'); // base style
    });
  });
});
