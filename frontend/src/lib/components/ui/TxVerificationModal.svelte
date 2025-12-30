<script lang="ts">
  import { cn } from '$lib/utils/cn';

  interface Props {
    isOpen: boolean;
    txHash: string;
    status?: 'pending' | 'submitted' | 'confirmed';
    electionTitle?: string;
    optionLabel?: string;
    timestamp?: string;
    weight?: number;
    isElectionTx?: boolean;
    onclose: () => void;
    class?: string;
  }

  let {
    isOpen,
    txHash,
    status = 'submitted',
    electionTitle,
    optionLabel,
    timestamp,
    weight,
    isElectionTx = false,
    onclose,
    class: className,
  }: Props = $props();

  let copied = $state(false);

  const explorerUrl = $derived(
    `https://preprod.cardanoscan.io/transaction/${txHash}`
  );

  const shortHash = $derived(
    txHash ? `${txHash.slice(0, 8)}...${txHash.slice(-8)}` : ''
  );

  const statusConfig = $derived({
    pending: { label: 'Pending', color: 'bg-warning text-warning-foreground' },
    submitted: { label: 'Submitted', color: 'bg-primary text-white' },
    confirmed: { label: 'Confirmed', color: 'bg-success text-white' },
  }[status]);

  const formattedTimestamp = $derived(
    timestamp
      ? new Date(timestamp).toLocaleString('sv-SE', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : null
  );

  async function copyToClipboard() {
    try {
      await navigator.clipboard.writeText(txHash);
      copied = true;
      setTimeout(() => {
        copied = false;
      }, 2000);
    } catch {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = txHash;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      copied = true;
      setTimeout(() => {
        copied = false;
      }, 2000);
    }
  }

  function handleBackdropClick(event: MouseEvent) {
    if (event.target === event.currentTarget) {
      onclose();
    }
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      onclose();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if isOpen}
  <!-- Backdrop -->
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
    onclick={handleBackdropClick}
    role="dialog"
    aria-modal="true"
    aria-labelledby="modal-title"
  >
    <!-- Modal -->
    <div
      class={cn(
        'bg-background rounded-lg shadow-xl max-w-lg w-full mx-4 overflow-hidden',
        'animate-in fade-in zoom-in-95 duration-200',
        className
      )}
    >
      <!-- Header -->
      <div class="flex items-center justify-between p-4 border-b border-border">
        <h2 id="modal-title" class="text-lg font-semibold text-foreground">
          Blockchain Verification
        </h2>
        <button
          onclick={onclose}
          class="p-1 rounded-default text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          aria-label="Close modal"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <!-- Content -->
      <div class="p-4 space-y-4">
        <!-- Status Badge -->
        <div class="flex items-center gap-2">
          <span class="text-sm text-muted-foreground">Status:</span>
          <span class={cn('px-2 py-0.5 text-xs font-medium rounded-full', statusConfig.color)}>
            {statusConfig.label}
          </span>
        </div>

        <!-- Transaction Hash -->
        <div class="space-y-1">
          <label class="text-sm text-muted-foreground">Transaction Hash</label>
          <div class="flex items-center gap-2 p-3 bg-muted rounded-default font-mono text-sm">
            <span class="flex-1 break-all text-foreground">{shortHash}</span>
            <button
              onclick={copyToClipboard}
              class="p-1.5 rounded-default text-muted-foreground hover:text-foreground hover:bg-surface transition-colors flex-shrink-0"
              title="Copy full hash"
            >
              {#if copied}
                <svg class="w-4 h-4 text-success" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                </svg>
              {:else}
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              {/if}
            </button>
          </div>
          {#if copied}
            <p class="text-xs text-success">Copied to clipboard!</p>
          {/if}
        </div>

        <!-- Transaction Details -->
        {#if electionTitle || optionLabel}
          <div class="space-y-2 p-3 bg-surface rounded-default">
            {#if isElectionTx}
              <div class="flex justify-between text-sm">
                <span class="text-muted-foreground">Type:</span>
                <span class="text-foreground font-medium">Election Creation</span>
              </div>
            {:else}
              <div class="flex justify-between text-sm">
                <span class="text-muted-foreground">Type:</span>
                <span class="text-foreground font-medium">Vote Submission</span>
              </div>
            {/if}
            {#if electionTitle}
              <div class="flex justify-between text-sm">
                <span class="text-muted-foreground">Election:</span>
                <span class="text-foreground font-medium">{electionTitle}</span>
              </div>
            {/if}
            {#if optionLabel && !isElectionTx}
              <div class="flex justify-between text-sm">
                <span class="text-muted-foreground">Voted for:</span>
                <span class="text-foreground font-medium">{optionLabel}</span>
              </div>
            {/if}
            {#if weight !== undefined && !isElectionTx}
              <div class="flex justify-between text-sm">
                <span class="text-muted-foreground">Vote Weight:</span>
                <span class="text-foreground font-medium">{weight}</span>
              </div>
            {/if}
            {#if formattedTimestamp}
              <div class="flex justify-between text-sm">
                <span class="text-muted-foreground">Timestamp:</span>
                <span class="text-foreground">{formattedTimestamp}</span>
              </div>
            {/if}
          </div>
        {/if}

        <!-- On-chain Datum Info -->
        {#if !isElectionTx}
          <div class="p-3 bg-muted/50 rounded-default border border-border">
            <p class="text-xs font-medium text-muted-foreground mb-2">On-chain Datum (VoteDatum)</p>
            <div class="space-y-1 text-xs font-mono">
              <div class="flex gap-2">
                <span class="text-muted-foreground">election_id:</span>
                <span class="text-foreground truncate">(hex-encoded)</span>
              </div>
              <div class="flex gap-2">
                <span class="text-muted-foreground">voter_hash:</span>
                <span class="text-foreground">(SHA-256 of personnummer)</span>
              </div>
              <div class="flex gap-2">
                <span class="text-muted-foreground">option_index:</span>
                <span class="text-foreground">(from vote selection)</span>
              </div>
              <div class="flex gap-2">
                <span class="text-muted-foreground">weight:</span>
                <span class="text-foreground">{weight ?? 1}</span>
              </div>
              <div class="flex gap-2">
                <span class="text-muted-foreground">timestamp:</span>
                <span class="text-foreground">(POSIX ms)</span>
              </div>
            </div>
          </div>
        {:else}
          <div class="p-3 bg-muted/50 rounded-default border border-border">
            <p class="text-xs font-medium text-muted-foreground mb-2">On-chain Datum (ElectionDatum)</p>
            <div class="space-y-1 text-xs font-mono">
              <div class="flex gap-2">
                <span class="text-muted-foreground">id:</span>
                <span class="text-foreground truncate">(hex-encoded)</span>
              </div>
              <div class="flex gap-2">
                <span class="text-muted-foreground">title:</span>
                <span class="text-foreground truncate">{electionTitle}</span>
              </div>
              <div class="flex gap-2">
                <span class="text-muted-foreground">options:</span>
                <span class="text-foreground">(array of labels)</span>
              </div>
              <div class="flex gap-2">
                <span class="text-muted-foreground">deadline:</span>
                <span class="text-foreground">(POSIX ms)</span>
              </div>
              <div class="flex gap-2">
                <span class="text-muted-foreground">admin_pkh:</span>
                <span class="text-foreground">(foundation key hash)</span>
              </div>
              <div class="flex gap-2">
                <span class="text-muted-foreground">is_closed:</span>
                <span class="text-foreground">false</span>
              </div>
            </div>
          </div>
        {/if}

        <!-- Cardano Info -->
        <div class="flex items-center gap-2 text-xs text-muted-foreground">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
          </svg>
          <span>Recorded on Cardano Preprod Testnet</span>
        </div>
      </div>

      <!-- Footer -->
      <div class="flex gap-3 p-4 border-t border-border bg-muted/50">
        <button
          onclick={onclose}
          class="flex-1 px-4 py-2 text-sm font-medium rounded-default border border-border text-foreground bg-background hover:bg-muted transition-colors"
        >
          Close
        </button>
        <a
          href={explorerUrl}
          target="_blank"
          rel="noopener noreferrer"
          class="flex-1 px-4 py-2 text-sm font-medium rounded-default bg-primary text-white hover:bg-primary-dark transition-colors text-center inline-flex items-center justify-center gap-2"
        >
          View on CardanoScan
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
        </a>
      </div>
    </div>
  </div>
{/if}
