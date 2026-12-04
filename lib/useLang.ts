'use client';

import { useCallback, useSyncExternalStore } from 'react';

// English or Chinese. A choice made with the toggle is remembered; otherwise
// the browser's language decides. The server renders English, and the first
// client render agrees with it before switching.

export type Lang = 'zh' | 'en';

const KEY = 'lang';
const EVENT = 'lang-change';

function read(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'zh' || saved === 'en') return saved;
  } catch {
    // Storage blocked: fall through to the browser.
  }
  return navigator.languages?.some((l) => l.toLowerCase().startsWith('zh')) ? 'zh' : 'en';
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function useLang(): [Lang, (next: Lang) => void] {
  const lang = useSyncExternalStore(subscribe, read, () => 'en' as Lang);
  const set = useCallback((next: Lang) => {
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Storage blocked.
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return [lang, set];
}
