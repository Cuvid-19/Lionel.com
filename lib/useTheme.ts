'use client';

import { useCallback, useSyncExternalStore } from 'react';

// The class on <html> is the source of truth: app/layout.tsx sets it before
// React runs, and the toggle updates it and localStorage together.

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => observer.disconnect();
}

const isDark = () => document.documentElement.classList.contains('dark');

export function useTheme(): [boolean, (next: boolean) => void] {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  const set = useCallback((next: boolean) => {
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch {
      // Storage blocked: the choice lasts for this visit.
    }
  }, []);
  return [dark, set];
}
