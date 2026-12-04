import type { Lang } from '@/lib/useLang';

export default function Footer({ lang }: { lang: Lang }) {
  return (
    <footer className="border-t border-slate-200 py-8 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        © {new Date().getFullYear()} Lionel · {lang === 'zh' ? '数据只保存在你的浏览器里。' : 'Your data stays in your browser.'}
      </div>
    </footer>
  );
}
