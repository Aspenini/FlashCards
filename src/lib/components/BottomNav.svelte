<script lang="ts">
  import { page } from '$app/state';

  const path = $derived(page.url.pathname);

  function isActive(href: string): boolean {
    if (href === '/') return path === '/';
    return path === href || path.startsWith(href + '/');
  }
</script>

<nav class="pwa-bottom-nav" id="pwaBottomNav" aria-label="Main navigation">
  <a href="/" class="pwa-nav-btn" class:active={isActive('/')} aria-current={isActive('/') ? 'page' : undefined} aria-label="Home" id="pwaNavHome">
    <svg class="pwa-nav-icon" viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M3 10l9-8 9 8v11h-6v-7H9v7H3z"/></svg>
    <span class="pwa-nav-label">Home</span>
  </a>
  <a href="/study" class="pwa-nav-btn" class:active={path.startsWith('/study')} aria-current={path.startsWith('/study') ? 'page' : undefined} aria-label="Study" id="pwaNavStudy">
    <svg class="pwa-nav-icon" viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15"/></svg>
    <span class="pwa-nav-label">Study</span>
  </a>
  <a href="/create" class="pwa-nav-btn" class:active={path.startsWith('/create') || path.startsWith('/edit')} aria-current={path.startsWith('/create') || path.startsWith('/edit') ? 'page' : undefined} aria-label="Create set" id="pwaNavCreate">
    <svg class="pwa-nav-icon" viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v12M6 12h12"/></svg>
    <span class="pwa-nav-label">Create</span>
  </a>
  <a href="/settings" class="pwa-nav-btn" class:active={isActive('/settings')} aria-current={isActive('/settings') ? 'page' : undefined} aria-label="Settings" id="pwaNavSettings">
    <svg class="pwa-nav-icon" viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M7 4h4v4H7zM13 10h4v4h-4zM7 16h4v4H7z"/></svg>
    <span class="pwa-nav-label">Settings</span>
  </a>
</nav>
