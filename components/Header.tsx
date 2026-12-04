'use client';

import Link from 'next/link';
import { Moon, Sun, Languages, Wallet } from 'lucide-react';
import type { Lang } from '@/lib/useLang';

export default function Header({ lang, onLangChange, isDarkMode, onDarkModeChange }: { lang: Lang; onLangChange: (l: Lang) => void; isDarkMode: boolean; onDarkModeChange: (d: boolean) => void }) {
  const btn = 'inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-white/90 ring-1 ring-white/20 hover:bg-white/10 transition';
  return (
    <header className="absolute inset-x-0 top-0 z-30">
      <div className="max-w-7xl mx-auto flex h-16 items-center justify-between px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 text-lg font-black tracking-tight text-white">
          <Wallet size={20} className="text-cyan-300" />
          Lionel
        </Link>
        <div className="flex items-center gap-2">
          <button className={btn} onClick={() => onLangChange(lang === 'zh' ? 'en' : 'zh')} aria-label="Language">
            <Languages size={15} />
            {lang === 'zh' ? 'EN' : '中'}
          </button>
          <button className={btn + ' w-9 justify-center px-0'} onClick={() => onDarkModeChange(!isDarkMode)} aria-label={isDarkMode ? 'Light mode' : 'Dark mode'}>
            {isDarkMode ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </div>
    </header>
  );
}
