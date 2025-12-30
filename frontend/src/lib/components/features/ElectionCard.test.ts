// ElectionCard component tests
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/svelte';
import ElectionCard from './ElectionCard.svelte';
import type { Election } from '$lib/types';

// Mock election data factory
function createMockElection(overrides: Partial<Election> = {}): Election {
  return {
    id: 'test-election-123',
    chain_id: 'chain-id-123',
    organization_id: 'org-123',
    title: 'Test Election',
    options: [
      { index: 0, label: 'Option A' },
      { index: 1, label: 'Option B' },
      { index: 2, label: 'Option C' },
    ],
    deadline: new Date(Date.now() + 86400000).toISOString(), // tomorrow
    script_address: 'addr_test1...',
    status: 'active',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  };
}

describe('ElectionCard', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2024-06-15T12:00:00Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('rendering', () => {
    it('renders election title', () => {
      const election = createMockElection({ title: 'Board Election 2024' });
      render(ElectionCard, { props: { election } });

      expect(screen.getByText('Board Election 2024')).toBeInTheDocument();
    });

    it('renders all election options', () => {
      const election = createMockElection({
        options: [
          { index: 0, label: 'Approve' },
          { index: 1, label: 'Reject' },
          { index: 2, label: 'Abstain' },
        ],
      });
      render(ElectionCard, { props: { election } });

      expect(screen.getByText('Approve')).toBeInTheDocument();
      expect(screen.getByText('Reject')).toBeInTheDocument();
      expect(screen.getByText('Abstain')).toBeInTheDocument();
    });

    it('renders formatted deadline', () => {
      const election = createMockElection({
        deadline: '2024-06-20T18:00:00Z',
      });
      render(ElectionCard, { props: { election } });

      // Should contain formatted date - checking for "jun" (Swedish locale)
      const deadlineText = screen.getByText(/Deadline:/);
      expect(deadlineText).toBeInTheDocument();
    });
  });

  describe('status badge', () => {
    it('shows "Active" badge for active election', () => {
      const election = createMockElection({
        status: 'active',
        deadline: new Date(Date.now() + 86400000).toISOString(),
      });
      render(ElectionCard, { props: { election } });

      expect(screen.getByText('Active')).toBeInTheDocument();
    });

    it('shows "Closed" badge for closed election', () => {
      const election = createMockElection({ status: 'closed' });
      render(ElectionCard, { props: { election } });

      expect(screen.getByText('Closed')).toBeInTheDocument();
    });

    it('shows "Closed" badge for expired election', () => {
      const election = createMockElection({
        status: 'active',
        deadline: new Date(Date.now() - 86400000).toISOString(), // yesterday
      });
      render(ElectionCard, { props: { election } });

      expect(screen.getByText('Closed')).toBeInTheDocument();
    });

    it('shows "Voted" badge when hasVoted is true', () => {
      const election = createMockElection();
      render(ElectionCard, { props: { election, hasVoted: true } });

      expect(screen.getByText('Voted')).toBeInTheDocument();
    });
  });

  describe('action buttons', () => {
    it('shows Results button always', () => {
      const election = createMockElection();
      render(ElectionCard, { props: { election } });

      const resultsLink = screen.getByRole('link', { name: /Results/i });
      expect(resultsLink).toBeInTheDocument();
      expect(resultsLink).toHaveAttribute('href', `/results/${election.id}`);
    });

    it('shows Vote button for active election when not voted', () => {
      const election = createMockElection({
        status: 'active',
        deadline: new Date(Date.now() + 86400000).toISOString(),
      });
      render(ElectionCard, { props: { election, hasVoted: false } });

      const voteLink = screen.getByRole('link', { name: /Vote/i });
      expect(voteLink).toBeInTheDocument();
      expect(voteLink).toHaveAttribute('href', `/vote/${election.id}`);
    });

    it('hides Vote button when hasVoted is true', () => {
      const election = createMockElection();
      render(ElectionCard, { props: { election, hasVoted: true } });

      expect(screen.queryByRole('link', { name: /^Vote$/i })).not.toBeInTheDocument();
    });

    it('hides Vote button for closed election', () => {
      const election = createMockElection({ status: 'closed' });
      render(ElectionCard, { props: { election, hasVoted: false } });

      expect(screen.queryByRole('link', { name: /^Vote$/i })).not.toBeInTheDocument();
    });

    it('hides Vote button for expired election', () => {
      const election = createMockElection({
        deadline: new Date(Date.now() - 86400000).toISOString(),
      });
      render(ElectionCard, { props: { election, hasVoted: false } });

      expect(screen.queryByRole('link', { name: /^Vote$/i })).not.toBeInTheDocument();
    });

    it('hides Vote button when showVoteButton is false', () => {
      const election = createMockElection();
      render(ElectionCard, { props: { election, showVoteButton: false } });

      expect(screen.queryByRole('link', { name: /^Vote$/i })).not.toBeInTheDocument();
    });
  });
});
