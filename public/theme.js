// Theme before first paint (no white flash). Same file in every site.
// Plain (non-module) script in <head>: runs before page drawn like inline
try {
  const saved = document.cookie.match(/(?:^|; )theme=(dark|light)/)?.[1];
  const dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.classList.toggle('dark', dark);
} catch {}