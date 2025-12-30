<script lang="ts">
  import '../app.css';
  import type { Snippet } from 'svelte';
  import Header from '$lib/components/layouts/Header.svelte';
  import Footer from '$lib/components/layouts/Footer.svelte';
  import ToastContainer from '$lib/components/ui/ToastContainer.svelte';

  let { children }: { children: Snippet } = $props();
</script>

<div class="min-h-screen flex flex-col bg-background text-foreground">
  <Header />

  <main class="flex-1 container mx-auto px-4 py-8">
    {@render children()}
  </main>

  <Footer />
  <ToastContainer />
</div>
