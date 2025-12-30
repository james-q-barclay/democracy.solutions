<script lang="ts">
  const currentYear = new Date().getFullYear();
</script>

<footer class="border-t border-muted-foreground/10 bg-muted/50 py-6 mt-auto">
  <div class="container mx-auto px-4">
    <div
      class="flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground"
    >
      <p>&copy; {currentYear} Democracy Solutions. All rights reserved.</p>

      <div class="flex items-center gap-4">
        <span class="flex items-center gap-1">
          <span class="w-2 h-2 rounded-full bg-success"></span>
          Powered by Cardano
        </span>
        <span>|</span>
        <span>Secured with BankID</span>
      </div>
    </div>
  </div>
</footer>
