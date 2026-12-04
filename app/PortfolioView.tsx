'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Wallet, TrendingUp, TrendingDown, Lock, Eye, EyeOff, Plus, Pencil, Save, X, Download, Upload,
  FileSpreadsheet, Trash2, Target, Lightbulb, ShieldCheck, Layers, CalendarDays, Smartphone, Check,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { useTheme } from '@/lib/useTheme';
import { useLang } from '@/lib/useLang';
import {
  type Portfolio, type Holding, type Group, type Snapshot, type Currency,
  emptyPortfolio, loadPortfolio, savePortfolio, parsePortfolio, nextSnapshot, sortSnapshots,
  valueRM, totalRM, groupTotals, cagr, daysBetween, toCSV, download, uid, today,
} from './model';
import { Donut, TrendLine, SERIES_LIGHT, SERIES_DARK, OTHER_LIGHT, OTHER_DARK, type Slice } from './Charts';

const NAVY = '#0b1f4d';

const t = {
  zh: {
    title: 'Portfolio Tracker',
    subtitle: '记录每个平台的资产与投资，每次更新只改有变动的数字，看净资产走势、配置比例与目标进度。',
    privacy: '数据只保存在这台设备的浏览器里，不会上传。换设备或备份请用「导出」。',
    netWorth: '净资产',
    sinceLast: '较上次更新',
    accessible: '可动用（不含锁定）',
    profit: '浮动盈亏',
    profitHint: '只计算填了「已投入」的项目',
    usdExposure: '美元资产占比',
    annual: '年化增长',
    holdings: '项目',
    update: '更新日期',
    newUpdate: '新增本次更新',
    editUpdate: '编辑这次更新',
    deleteUpdate: '删除这次更新',
    confirmDeleteUpdate: '确定删除这次更新的全部数字？',
    save: '保存',
    cancel: '取消',
    date: '日期',
    usdRate: 'USD → RM 汇率',
    editingHint: '已带入上次的数字，只需修改有变动的项目。改过的格子会标亮。',
    changed: (n: number, total: number) => `已修改 ${n} / ${total}`,
    hide: '隐藏金额',
    show: '显示金额',
    export: '导出',
    exportJson: '备份文件（JSON）',
    exportCsv: '表格（CSV，可用 Excel 打开）',
    import: '导入备份',
    importOk: '已导入',
    importBad: '这个文件不是 Portfolio Tracker 的备份。',
    importConfirm: '导入会取代目前这台设备上的数据，继续？',
    emptyTitle: '开始记录你的资产',
    emptyBody: '先建立分组（紧急备用金、投资、公积金…），再加入每个平台的项目，然后新增第一次更新填入金额。',
    startEmpty: '从空白开始',
    importFile: '导入备份文件',
    trend: '净资产走势',
    trendEmpty: '至少要有两次更新才能画出走势。',
    allocation: '资产配置',
    byGroup: '按分组',
    byPlatform: '按平台',
    goals: '目标进度',
    noGoals: '在「管理分组」里给分组设定目标金额（例如紧急备用金 RM 30,000）。',
    reached: '已达成',
    toGo: (s: string) => `还差 ${s}`,
    insights: '提示',
    topUp: '涨幅最大',
    topDown: '跌幅最大',
    concentration: (name: string, pct: string) => `${name} 占可动用资产的 ${pct}，比例偏高，留意集中风险。`,
    emergencyMonths: (m: string) => `紧急备用金约可支撑 ${m} 个月开销。`,
    stale: (n: number) => `${n} 个项目连续三次更新数字都没变，记得确认是否已更新。`,
    zero: (n: number) => `${n} 个项目目前为 0，可考虑归档。`,
    noInsights: '多做几次更新后，这里会出现涨跌与风险提示。',
    monthlyExpense: '每月开销（用于计算备用金月数）',
    table: '资产明细',
    groupBy: '分组方式',
    gGroup: '分组',
    gDevice: '设备',
    colPlatform: '平台',
    colDevice: '设备',
    colFund: '基金 / 项目',
    colValue: '金额',
    colRM: 'RM',
    colChange: '变动',
    colShare: '占比',
    colInvested: '已投入',
    subtotal: '小计',
    total: '合计',
    addHolding: '新增项目',
    manageGroups: '管理分组',
    history: '历史记录（每次更新一栏）',
    showHistory: '显示历史表格',
    hideHistory: '收起历史表格',
    noDevice: '未指定设备',
    archived: '已归档',
    showArchived: '显示已归档',
    noSnapshot: '还没有任何更新，按「新增本次更新」填入第一次的金额。',
    holdingForm: { title: '项目', group: '分组', platform: '平台', device: '设备（Phone / iPad / Web）', fund: '基金 / 项目名称', currency: '币种', invested: '已投入本金（RM，选填）', note: '备注', archived: '归档（不再显示，也不计入新的更新）', delete: '删除项目', confirmDelete: '删除这个项目和它的全部历史数字？' },
    groupForm: { title: '管理分组', name: '名称', color: '颜色', target: '目标（RM）', locked: '锁定（不可动用）', add: '新增分组', inUse: '此分组还有项目，不能删除。' },
  },
  en: {
    title: 'Portfolio Tracker',
    subtitle: 'Track every platform you save and invest with. Each update only asks for what moved; see your net worth trend, allocation and goals.',
    privacy: 'Your data stays in this browser on this device and is never uploaded. Use Export to back up or move devices.',
    netWorth: 'Net worth',
    sinceLast: 'Since last update',
    accessible: 'Accessible (excl. locked)',
    profit: 'Unrealised P/L',
    profitHint: 'Only holdings with "Invested" filled in',
    usdExposure: 'USD exposure',
    annual: 'Annualised growth',
    holdings: 'holdings',
    update: 'Update',
    newUpdate: 'New update',
    editUpdate: 'Edit this update',
    deleteUpdate: 'Delete this update',
    confirmDeleteUpdate: 'Delete every figure in this update?',
    save: 'Save',
    cancel: 'Cancel',
    date: 'Date',
    usdRate: 'USD → RM rate',
    editingHint: 'Last update’s figures are filled in: change only what moved. Changed cells are highlighted.',
    changed: (n: number, total: number) => `${n} of ${total} changed`,
    hide: 'Hide amounts',
    show: 'Show amounts',
    export: 'Export',
    exportJson: 'Backup file (JSON)',
    exportCsv: 'Spreadsheet (CSV, opens in Excel)',
    import: 'Import backup',
    importOk: 'Imported',
    importBad: 'This file is not a Portfolio Tracker backup.',
    importConfirm: 'Importing replaces the data on this device. Continue?',
    emptyTitle: 'Start tracking your money',
    emptyBody: 'Set up groups (emergency fund, investment, EPF…), add a row for each platform and fund, then add your first update with the amounts.',
    startEmpty: 'Start from scratch',
    importFile: 'Import a backup file',
    trend: 'Net worth over time',
    trendEmpty: 'Two updates or more are needed to draw a trend.',
    allocation: 'Allocation',
    byGroup: 'By group',
    byPlatform: 'By platform',
    goals: 'Goals',
    noGoals: 'Give a group a target in Manage groups (e.g. emergency fund RM 30,000).',
    reached: 'Reached',
    toGo: (s: string) => `${s} to go`,
    insights: 'Insights',
    topUp: 'Biggest gain',
    topDown: 'Biggest drop',
    concentration: (name: string, pct: string) => `${name} is ${pct} of your accessible money: a lot in one place.`,
    emergencyMonths: (m: string) => `Your emergency fund covers about ${m} months of expenses.`,
    stale: (n: number) => `${n} holdings have not changed in three updates: check they were updated.`,
    zero: (n: number) => `${n} holdings are at 0: consider archiving them.`,
    noInsights: 'After a few updates, gains, drops and risks show up here.',
    monthlyExpense: 'Monthly expenses (for emergency-fund months)',
    table: 'Holdings',
    groupBy: 'Group by',
    gGroup: 'Group',
    gDevice: 'Device',
    colPlatform: 'Platform',
    colDevice: 'Device',
    colFund: 'Fund / item',
    colValue: 'Amount',
    colRM: 'RM',
    colChange: 'Change',
    colShare: 'Share',
    colInvested: 'Invested',
    subtotal: 'Subtotal',
    total: 'Total',
    addHolding: 'Add holding',
    manageGroups: 'Manage groups',
    history: 'History (one column per update)',
    showHistory: 'Show history table',
    hideHistory: 'Hide history table',
    noDevice: 'No device',
    archived: 'Archived',
    showArchived: 'Show archived',
    noSnapshot: 'No updates yet. Press "New update" to enter your first amounts.',
    holdingForm: { title: 'Holding', group: 'Group', platform: 'Platform', device: 'Device (Phone / iPad / Web)', fund: 'Fund / item name', currency: 'Currency', invested: 'Amount invested (RM, optional)', note: 'Note', archived: 'Archived (hidden, and left out of new updates)', delete: 'Delete holding', confirmDelete: 'Delete this holding and all its history?' },
    groupForm: { title: 'Manage groups', name: 'Name', color: 'Colour', target: 'Target (RM)', locked: 'Locked (cannot touch)', add: 'Add group', inUse: 'This group still has holdings and cannot be deleted.' },
  },
};

type Strings = (typeof t)['zh'];

const EXPENSE_KEY = 'portfolio_tracker_expense';

export default function PortfolioView() {
  const [lang, setLang] = useLang();
  const [isDarkMode, setIsDarkMode] = useTheme();
  const c: Strings = t[lang];
  const palette = isDarkMode ? SERIES_DARK : SERIES_LIGHT;
  const otherColor = isDarkMode ? OTHER_DARK : OTHER_LIGHT;
  const surface = isDarkMode ? '#0f172a' : '#ffffff';

  // null until read from storage (the server has no idea), then the portfolio or 'none'.
  const [data, setData] = useState<Portfolio | null | 'none'>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Snapshot | null>(null);
  const [draftIsNew, setDraftIsNew] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [allocBy, setAllocBy] = useState<'group' | 'platform'>('group');
  const [tableBy, setTableBy] = useState<'group' | 'device'>('group');
  const [showArchived, setShowArchived] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [editHolding, setEditHolding] = useState<Holding | null>(null);
  const [editGroups, setEditGroups] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [expense, setExpense] = useState<number>(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Reading browser storage has to wait for the client; one render late is fine.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setData(loadPortfolio() ?? 'none');
    setHidden(localStorage.getItem(`${EXPENSE_KEY}_hide`) === '1');
    setExpense(Number(localStorage.getItem(EXPENSE_KEY)) || 0);
  }, []);

  const p = data && data !== 'none' ? data : null;

  const commit = (next: Portfolio) => {
    const sorted = { ...next, snapshots: sortSnapshots(next.snapshots) };
    setData(sorted);
    savePortfolio(sorted);
  };

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  // ── Which snapshot is on screen ─────────────────────────────────────────
  const snapshots = p?.snapshots ?? [];
  const selIndex = (() => {
    const i = snapshots.findIndex((s) => s.id === selectedId);
    return i >= 0 ? i : snapshots.length - 1;
  })();
  const current: Snapshot | undefined = draft ?? snapshots[selIndex];
  // While drafting a new update, compare against the latest; while editing, against the one before.
  const previous: Snapshot | undefined = draft
    ? draftIsNew ? snapshots[snapshots.length - 1] : snapshots[selIndex - 1]
    : snapshots[selIndex - 1];
  const first = snapshots[0];

  // ── Formatting ──────────────────────────────────────────────────────────
  const fmt = (n: number, cur: Currency = 'MYR') =>
    hidden ? '•••••' : `${cur === 'USD' ? 'US$' : 'RM'} ${n.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const fmtShort = (n: number) => (hidden ? '•••' : n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(0)}k` : n.toFixed(0));
  const fmtPct = (n: number) => `${n >= 0 ? '+' : ''}${(n * 100).toFixed(1)}%`;
  const fmtDate = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-GB', { day: 'numeric', month: 'short', year: '2-digit' });

  // ── Figures ─────────────────────────────────────────────────────────────
  const fig = useMemo(() => {
    if (!p) return null;
    const visible = (h: Holding) => !h.archived || (current?.values[h.id] ?? 0) !== 0;
    const total = totalRM(p, current);
    const prevTotal = previous ? totalRM(p, previous) : undefined;
    const lockedGroups = new Set(p.groups.filter((g) => g.locked).map((g) => g.id));
    const accessible = totalRM(p, current, (h) => !lockedGroups.has(h.groupId));
    const usd = totalRM(p, current, (h) => h.currency === 'USD');
    const withCost = p.holdings.filter((h) => h.invested !== undefined && h.invested > 0);
    const invested = withCost.reduce((s, h) => s + (h.invested ?? 0), 0);
    const investedValue = withCost.reduce((s, h) => s + valueRM(h, current), 0);
    const byGroup = groupTotals(p, current);
    const growth = first && current && current !== first ? cagr(totalRM(p, first), total, daysBetween(first.date, current.date)) : undefined;
    return { visible, total, prevTotal, accessible, usd, invested, investedValue, withCost: withCost.length, byGroup, growth };
  }, [p, current, previous, first]);

  // ── Actions ─────────────────────────────────────────────────────────────
  const startNew = () => {
    if (!p) return;
    const s = nextSnapshot(p);
    // Archived holdings do not carry forward.
    for (const h of p.holdings) if (h.archived) delete s.values[h.id];
    setDraft(s);
    setDraftIsNew(true);
  };
  const startEdit = () => {
    if (!current) return;
    setDraft({ ...current, values: { ...current.values } });
    setDraftIsNew(false);
  };
  const saveDraft = () => {
    if (!p || !draft) return;
    // One update per date: saving onto a date that exists replaces it.
    const others = p.snapshots.filter((s) => s.id !== draft.id && s.date !== draft.date);
    commit({ ...p, snapshots: [...others, draft] });
    setSelectedId(draft.id);
    setDraft(null);
  };
  const deleteSnapshot = () => {
    if (!p || !current || !confirm(c.confirmDeleteUpdate)) return;
    commit({ ...p, snapshots: p.snapshots.filter((s) => s.id !== current.id) });
    setSelectedId(null);
  };
  const setValue = (id: string, raw: string) => {
    if (!draft) return;
    const v = parseFloat(raw.replace(/,/g, ''));
    const values = { ...draft.values };
    if (raw.trim() === '' || !Number.isFinite(v)) delete values[id];
    else values[id] = v;
    setDraft({ ...draft, values });
  };

  const toggleHidden = () => {
    setHidden((h) => {
      localStorage.setItem(`${EXPENSE_KEY}_hide`, h ? '0' : '1');
      return !h;
    });
  };

  const onImport = async (file: File) => {
    try {
      const next = parsePortfolio(JSON.parse(await file.text()));
      if (p && (p.holdings.length || p.snapshots.length) && !confirm(c.importConfirm)) return;
      commit(next);
      setSelectedId(null);
      setDraft(null);
      flash(c.importOk);
    } catch {
      alert(c.importBad);
    }
  };

  const saveHolding = (h: Holding) => {
    if (!p) return;
    const exists = p.holdings.some((x) => x.id === h.id);
    commit({ ...p, holdings: exists ? p.holdings.map((x) => (x.id === h.id ? h : x)) : [...p.holdings, h] });
    setEditHolding(null);
  };
  const deleteHolding = (id: string) => {
    if (!p) return;
    commit({
      ...p,
      holdings: p.holdings.filter((x) => x.id !== id),
      snapshots: p.snapshots.map((s) => {
        const values = { ...s.values };
        delete values[id];
        return { ...s, values };
      }),
    });
    setEditHolding(null);
  };

  // ── Render ──────────────────────────────────────────────────────────────
  const change = fig && fig.prevTotal !== undefined ? fig.total - fig.prevTotal : undefined;

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-[#f3f5f9] dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans transition-colors duration-500">
      <Header lang={lang} onLangChange={setLang} isDarkMode={isDarkMode} onDarkModeChange={setIsDarkMode} />

      <section className="relative overflow-hidden pt-24 pb-24 text-white" style={{ background: `linear-gradient(135deg, ${NAVY} 0%, #0f3a5f 60%, #0e7490 130%)` }}>
        <Wallet aria-hidden="true" className="pointer-events-none absolute -right-16 -top-6 h-[26rem] w-[26rem] opacity-[0.06]" />
        <div className="relative max-w-7xl mx-auto px-6 lg:px-8">
          <h1 className=" text-4xl md:text-5xl font-black tracking-tight">{c.title}</h1>
          <p className="mt-3 max-w-2xl text-base md:text-lg font-light text-cyan-100/90">{c.subtitle}</p>
          {fig && current && (
            <div className="mt-8 flex flex-wrap items-end gap-x-10 gap-y-4">
              <div>
                <div className="text-sm text-cyan-100/80">{c.netWorth}</div>
                <div className="text-4xl md:text-5xl font-black tabular-nums">{fmt(fig.total)}</div>
              </div>
              {change !== undefined && (
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm ring-1 ring-white/15">
                  {change >= 0 ? <TrendingUp size={16} className="text-emerald-300" /> : <TrendingDown size={16} className="text-rose-300" />}
                  <span className="font-bold tabular-nums">
                    {change >= 0 ? '+' : '−'}
                    {fmt(Math.abs(change))}
                  </span>
                  {fig.prevTotal ? <span className="tabular-nums text-cyan-100/80">({fmtPct(change / fig.prevTotal)})</span> : null}
                  <span className="text-cyan-100/80">{c.sinceLast}</span>
                </div>
              )}
            </div>
          )}
          <p className="mt-6 inline-flex items-center gap-2 text-xs text-cyan-100/70">
            <ShieldCheck size={14} /> {c.privacy}
          </p>
        </div>
      </section>

      <main className="relative flex-1 w-full max-w-7xl mx-auto px-6 lg:px-8 -mt-14 pb-20 space-y-6">
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) onImport(f); e.target.value = ''; }} />

        {data === null && <div className="h-64 animate-pulse rounded-3xl bg-white dark:bg-slate-900" />}

        {data === 'none' && (
          <Card>
            <div className="py-10 text-center">
              <Wallet size={40} className="mx-auto text-cyan-600" />
              <h2 className="mt-4 text-2xl font-black">{c.emptyTitle}</h2>
              <p className="mx-auto mt-2 max-w-xl text-slate-600 dark:text-slate-400">{c.emptyBody}</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Btn primary onClick={() => commit(emptyPortfolio())}><Plus size={16} />{c.startEmpty}</Btn>
                <Btn onClick={() => fileRef.current?.click()}><Upload size={16} />{c.importFile}</Btn>
              </div>
            </div>
          </Card>
        )}

        {p && fig && (
          <>
            {/* Toolbar */}
            <Card className="!p-4">
              <div className="flex flex-wrap items-center gap-3">
                {draft ? (
                  <>
                    <label className="flex items-center gap-2 text-sm">
                      <CalendarDays size={16} className="text-slate-500" />
                      <span className="text-slate-500 dark:text-slate-400">{c.date}</span>
                      <input type="date" value={draft.date} max={today()} onChange={(e) => e.target.value && setDraft({ ...draft, date: e.target.value })} className={inputCls + ' w-40'} />
                    </label>
                    {p.holdings.some((h) => h.currency === 'USD') && (
                      <label className="flex items-center gap-2 text-sm">
                        <span className="text-slate-500 dark:text-slate-400">{c.usdRate}</span>
                        <input type="number" step="0.0001" value={draft.usdRate} onChange={(e) => setDraft({ ...draft, usdRate: parseFloat(e.target.value) || 0 })} className={inputCls + ' w-24'} />
                      </label>
                    )}
                    <div className="ml-auto flex gap-2">
                      <Btn onClick={() => setDraft(null)}><X size={16} />{c.cancel}</Btn>
                      <Btn primary onClick={saveDraft}><Save size={16} />{c.save}</Btn>
                    </div>
                    <p className="w-full text-xs text-slate-500 dark:text-slate-400">
                      {c.editingHint}{' '}
                      <span className="font-semibold text-cyan-700 dark:text-cyan-400">
                        {c.changed(p.holdings.filter((h) => !h.archived && (draft.values[h.id] ?? 0) !== (previous?.values[h.id] ?? 0)).length, p.holdings.filter((h) => !h.archived).length)}
                      </span>
                    </p>
                  </>
                ) : (
                  <>
                    {snapshots.length > 0 && (
                      <label className="flex items-center gap-2 text-sm">
                        <CalendarDays size={16} className="text-slate-500" />
                        <span className="text-slate-500 dark:text-slate-400">{c.update}</span>
                        <select value={current?.id ?? ''} onChange={(e) => setSelectedId(e.target.value)} className={inputCls + ' w-40'}>
                          {[...snapshots].reverse().map((s) => <option key={s.id} value={s.id}>{fmtDate(s.date)}</option>)}
                        </select>
                      </label>
                    )}
                    <Btn primary onClick={startNew} disabled={!p.holdings.length}><Plus size={16} />{c.newUpdate}</Btn>
                    {current && <Btn onClick={startEdit}><Pencil size={16} />{c.editUpdate}</Btn>}
                    {current && <IconBtn label={c.deleteUpdate} onClick={deleteSnapshot}><Trash2 size={16} /></IconBtn>}
                    <div className="ml-auto flex flex-wrap gap-2">
                      <IconBtn label={hidden ? c.show : c.hide} onClick={toggleHidden}>{hidden ? <EyeOff size={16} /> : <Eye size={16} />}</IconBtn>
                      <div className="relative">
                        <Btn onClick={() => setExportOpen((o) => !o)}><Download size={16} />{c.export}</Btn>
                        {exportOpen && (
                          <div className="absolute right-0 z-20 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-700 dark:bg-slate-900" onMouseLeave={() => setExportOpen(false)}>
                            <MenuItem onClick={() => { download(`portfolio-${today()}.json`, JSON.stringify(p, null, 2), 'application/json'); setExportOpen(false); }}><Download size={15} />{c.exportJson}</MenuItem>
                            <MenuItem onClick={() => { download(`portfolio-${today()}.csv`, '﻿' + toCSV(p), 'text/csv'); setExportOpen(false); }}><FileSpreadsheet size={15} />{c.exportCsv}</MenuItem>
                          </div>
                        )}
                      </div>
                      <Btn onClick={() => fileRef.current?.click()}><Upload size={16} />{c.import}</Btn>
                    </div>
                  </>
                )}
              </div>
            </Card>

            {/* KPI tiles */}
            {current && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Kpi icon={<Lock size={16} />} label={c.accessible} value={fmt(fig.accessible)} sub={fig.total ? `${((fig.accessible / fig.total) * 100).toFixed(0)}%` : undefined} />
                <Kpi
                  icon={fig.investedValue - fig.invested >= 0 ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
                  label={c.profit}
                  value={fig.withCost ? `${fig.investedValue - fig.invested >= 0 ? '+' : '−'}${fmt(Math.abs(fig.investedValue - fig.invested))}` : '–'}
                  sub={fig.withCost && fig.invested ? fmtPct((fig.investedValue - fig.invested) / fig.invested) : c.profitHint}
                  tone={fig.withCost ? (fig.investedValue >= fig.invested ? 'good' : 'bad') : undefined}
                />
                <Kpi icon={<span className="text-[11px] font-black">$</span>} label={c.usdExposure} value={fig.total ? `${((fig.usd / fig.total) * 100).toFixed(1)}%` : '–'} sub={fig.usd ? fmt(fig.usd) : undefined} />
                <Kpi icon={<TrendingUp size={16} />} label={c.annual} value={fig.growth !== undefined ? fmtPct(fig.growth) : '–'} sub={first && current ? `${fmtDate(first.date)} → ${fmtDate(current.date)}` : undefined} />
              </div>
            )}

            {/* Charts */}
            {current && (
              <div className="grid lg:grid-cols-5 gap-6">
                <Card className="lg:col-span-3">
                  <CardTitle>{c.trend}</CardTitle>
                  <TrendLine
                    points={snapshots.map((s) => {
                      const g = groupTotals(p, s);
                      return { date: s.date, total: totalRM(p, s), parts: p.groups.map((gr) => ({ label: gr.name, value: g[gr.id] ?? 0, color: palette[gr.color] })) };
                    })}
                    format={(n) => fmt(n)}
                    formatAxis={fmtShort}
                    formatDate={fmtDate}
                    color={palette[0]}
                    emptyText={c.trendEmpty}
                  />
                </Card>
                <Card className="lg:col-span-2">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <CardTitle className="!mb-0">{c.allocation}</CardTitle>
                    <Segmented value={allocBy} onChange={setAllocBy} options={[['group', c.byGroup], ['platform', c.byPlatform]]} />
                  </div>
                  <Donut
                    slices={allocBy === 'group' ? p.groups.map((g) => ({ id: g.id, label: g.name, value: fig.byGroup[g.id] ?? 0, color: palette[g.color] })) : platformSlices(p, current, palette, otherColor, lang === 'zh' ? '其他' : 'Other')}
                    format={(n) => fmt(n)}
                    centerLabel={c.netWorth}
                    centerValue={hidden ? '•••' : `RM ${fmtShort(fig.total)}`}
                    surface={surface}
                  />
                </Card>
              </div>
            )}

            {/* Goals + insights */}
            {current && (
              <div className="grid lg:grid-cols-2 gap-6">
                <Card>
                  <CardTitle icon={<Target size={18} />}>{c.goals}</CardTitle>
                  {p.groups.some((g) => g.target) ? (
                    <ul className="space-y-4">
                      {p.groups.filter((g) => g.target).map((g) => {
                        const v = fig.byGroup[g.id] ?? 0;
                        const pct = Math.min(1, v / (g.target as number));
                        return (
                          <li key={g.id}>
                            <div className="flex items-center justify-between text-sm">
                              <span className="flex items-center gap-2 font-semibold"><span className="h-3 w-3 rounded-sm" style={{ background: palette[g.color] }} />{g.name}</span>
                              <span className="tabular-nums text-slate-500 dark:text-slate-400">{fmt(v)} / {fmt(g.target as number)}</span>
                            </div>
                            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                              <div className="h-full rounded-full transition-all" style={{ width: `${pct * 100}%`, background: palette[g.color] }} />
                            </div>
                            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                              {v >= (g.target as number) ? <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400"><Check size={13} />{c.reached}</span> : c.toGo(fmt((g.target as number) - v))}
                              {' · '}{(pct * 100).toFixed(0)}%
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-sm text-slate-500 dark:text-slate-400">{c.noGoals}</p>
                  )}
                  <label className="mt-6 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 text-sm dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400">{c.monthlyExpense}</span>
                    <input type="number" min={0} value={expense || ''} placeholder="RM" onChange={(e) => { const v = parseFloat(e.target.value) || 0; setExpense(v); localStorage.setItem(EXPENSE_KEY, String(v)); }} className={inputCls + ' w-32'} />
                  </label>
                </Card>
                <Card>
                  <CardTitle icon={<Lightbulb size={18} />}>{c.insights}</CardTitle>
                  <Insights p={p} current={current} previous={previous} snapshots={snapshots} fig={fig} expense={expense} c={c} fmt={fmt} />
                </Card>
              </div>
            )}

            {/* Holdings table */}
            <Card className="!p-0 overflow-hidden">
              <div className="flex flex-wrap items-center gap-3 p-5">
                <CardTitle icon={<Layers size={18} />} className="!mb-0 mr-auto">{c.table}</CardTitle>
                <span className="text-sm text-slate-500 dark:text-slate-400">{c.groupBy}</span>
                <Segmented value={tableBy} onChange={setTableBy} options={[['group', c.gGroup], ['device', c.gDevice]]} />
                <label className="flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400">
                  <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />{c.showArchived}
                </label>
                <Btn onClick={() => setEditGroups(true)}><Layers size={16} />{c.manageGroups}</Btn>
                <Btn primary onClick={() => setEditHolding({ id: uid(), groupId: p.groups[0]?.id ?? '', platform: '', currency: 'MYR' })} disabled={!p.groups.length}><Plus size={16} />{c.addHolding}</Btn>
              </div>
              {!current && !draft && p.holdings.length > 0 && <p className="px-5 pb-4 text-sm text-amber-700 dark:text-amber-400">{c.noSnapshot}</p>}
              <HoldingsTable
                p={p}
                current={current}
                previous={previous}
                editing={!!draft}
                by={tableBy}
                showArchived={showArchived}
                palette={palette}
                c={c}
                fmt={fmt}
                total={fig.total}
                onValue={setValue}
                onEdit={setEditHolding}
              />
            </Card>

            {/* History matrix */}
            {snapshots.length > 0 && (
              <Card className="!p-0 overflow-hidden">
                <button onClick={() => setShowHistory((s) => !s)} className="flex w-full items-center justify-between p-5 text-left">
                  <CardTitle icon={<CalendarDays size={18} />} className="!mb-0">{c.history}</CardTitle>
                  <span className="text-sm font-semibold text-cyan-700 dark:text-cyan-400">{showHistory ? c.hideHistory : c.showHistory}</span>
                </button>
                {showHistory && <HistoryTable p={p} c={c} fmt={(n) => (hidden ? '•••' : n.toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))} fmtDate={fmtDate} />}
              </Card>
            )}
          </>
        )}
      </main>

      {editHolding && p && (
        <HoldingModal holding={editHolding} p={p} c={c} onSave={saveHolding} onDelete={deleteHolding} onClose={() => setEditHolding(null)} />
      )}
      {editGroups && p && <GroupsModal p={p} c={c} palette={palette} onSave={(groups) => { commit({ ...p, groups }); setEditGroups(false); }} onClose={() => setEditGroups(false)} />}
      {toast && <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-xl dark:bg-white dark:text-slate-900">{toast}</div>}

      <Footer lang={lang} />
    </div>
  );
}

// ── Pieces ──────────────────────────────────────────────────────────────────

const inputCls = 'rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 outline-none focus:border-cyan-600 focus:ring-2 focus:ring-cyan-600/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-3xl border border-slate-200/70 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 ${className}`}>{children}</section>;
}

function CardTitle({ children, icon, className = '' }: { children: React.ReactNode; icon?: React.ReactNode; className?: string }) {
  return <h2 className={`mb-4 flex items-center gap-2 text-lg font-black tracking-tight ${className}`}>{icon && <span className="text-cyan-700 dark:text-cyan-400">{icon}</span>}{children}</h2>;
}

function Btn({ children, onClick, primary, disabled }: { children: React.ReactNode; onClick?: () => void; primary?: boolean; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold transition disabled:opacity-40 ${
        primary ? 'bg-cyan-700 text-white hover:bg-cyan-800 dark:bg-cyan-600 dark:hover:bg-cyan-500' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
      }`}
    >
      {children}
    </button>
  );
}

function IconBtn({ children, onClick, label }: { children: React.ReactNode; onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} title={label} aria-label={label} className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
      {children}
    </button>
  );
}

function MenuItem({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return <button onClick={onClick} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800">{children}</button>;
}

function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
      {options.map(([v, label]) => (
        <button key={v} onClick={() => onChange(v)} className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${value === v ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>
          {label}
        </button>
      ))}
    </div>
  );
}

function Kpi({ icon, label, value, sub, tone }: { icon: React.ReactNode; label: string; value: string; sub?: string; tone?: 'good' | 'bad' }) {
  return (
    <div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-cyan-50 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-400">{icon}</span>
        {label}
      </div>
      <div className={`mt-2 text-xl font-black tabular-nums ${tone === 'good' ? 'text-emerald-700 dark:text-emerald-400' : tone === 'bad' ? 'text-rose-700 dark:text-rose-400' : ''}`}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{sub}</div>}
    </div>
  );
}

function platformSlices(p: Portfolio, s: Snapshot, palette: string[], other: string, otherLabel: string): Slice[] {
  const by = new Map<string, number>();
  for (const h of p.holdings) {
    const v = valueRM(h, s);
    if (v) by.set(h.platform || '—', (by.get(h.platform || '—') ?? 0) + v);
  }
  const sorted = [...by.entries()].sort((a, b) => b[1] - a[1]);
  // Seven named platforms at most; the rest fold into "Other" rather than inventing hues.
  // Colours follow the platform's name (alphabetical slot among those shown), not its rank,
  // so a platform keeps its colour when it overtakes another.
  const shown = sorted.slice(0, 7);
  const names = shown.map(([n]) => n).sort();
  const top = shown.map(([name, value]) => ({ id: name, label: name, value, color: palette[names.indexOf(name)] }));
  const rest = sorted.slice(7).reduce((s2, [, v]) => s2 + v, 0);
  return rest > 0 ? [...top, { id: '__other', label: otherLabel, value: rest, color: other }] : top;
}

function Delta({ now, before, fmt }: { now: number; before: number | undefined; fmt: (n: number) => string }) {
  if (before === undefined) return <span className="text-slate-400">–</span>;
  const d = now - before;
  if (Math.abs(d) < 0.005) return <span className="text-slate-400">–</span>;
  return (
    <span className={`inline-flex items-center gap-1 tabular-nums ${d > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
      {d > 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
      {fmt(Math.abs(d)).replace('RM ', '')}
    </span>
  );
}

function HoldingsTable({
  p, current, previous, editing, by, showArchived, palette, c, fmt, total, onValue, onEdit,
}: {
  p: Portfolio; current?: Snapshot; previous?: Snapshot; editing: boolean; by: 'group' | 'device'; showArchived: boolean;
  palette: string[]; c: Strings; fmt: (n: number, cur?: Currency) => string; total: number;
  onValue: (id: string, raw: string) => void; onEdit: (h: Holding) => void;
}) {
  const rows = p.holdings.filter((h) => showArchived || !h.archived);
  const sections: { key: string; title: string; color?: string; target?: number; items: Holding[] }[] =
    by === 'group'
      ? p.groups.map((g) => ({ key: g.id, title: g.name, color: palette[g.color], target: g.target, items: rows.filter((h) => h.groupId === g.id) }))
      : [...new Set(rows.map((h) => h.device || ''))].sort().map((d) => ({ key: d || '__none', title: d || c.noDevice, items: rows.filter((h) => (h.device || '') === d) }));

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-sm">
        <thead>
          <tr className="border-y border-slate-200 bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
            <th className="px-5 py-2.5">{c.colPlatform}</th>
            <th className="px-3 py-2.5">{by === 'group' ? c.colDevice : c.gGroup}</th>
            <th className="px-3 py-2.5">{c.colFund}</th>
            <th className="px-3 py-2.5 text-right">{c.colValue}</th>
            <th className="px-3 py-2.5 text-right">{c.colChange}</th>
            <th className="px-3 py-2.5 text-right">{c.colShare}</th>
            <th className="w-10 px-3 py-2.5" />
          </tr>
        </thead>
        <tbody>
          {sections.filter((s) => s.items.length || by === 'group').map((s) => {
            const sub = s.items.reduce((sum, h) => sum + valueRM(h, current), 0);
            const subPrev = previous ? s.items.reduce((sum, h) => sum + valueRM(h, previous), 0) : undefined;
            return (
              <React.Fragment key={s.key}>
                <tr className="bg-slate-50/60 dark:bg-slate-800/30">
                  <td colSpan={7} className="px-5 py-2 text-xs font-black uppercase tracking-wide text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-2">
                      {s.color ? <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} /> : <Smartphone size={13} />}
                      {s.title}
                      {p.groups.find((g) => g.id === s.key)?.locked && <Lock size={12} className="text-slate-400" />}
                    </span>
                  </td>
                </tr>
                {s.items.map((h) => {
                  const raw = current?.values[h.id];
                  const before = previous?.values[h.id];
                  const changed = editing && (raw ?? 0) !== (before ?? 0);
                  const rm = valueRM(h, current);
                  return (
                    <tr key={h.id} className={`border-b border-slate-100 dark:border-slate-800 ${h.archived ? 'opacity-50' : ''}`}>
                      <td className="px-5 py-2 font-semibold">{h.platform}</td>
                      <td className="px-3 py-2 text-slate-500 dark:text-slate-400">
                        {by === 'group' ? h.device && <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">{h.device}</span> : p.groups.find((g) => g.id === h.groupId)?.name}
                      </td>
                      <td className="px-3 py-2 text-slate-700 dark:text-slate-300">
                        {h.fund}
                        {h.currency === 'USD' && <span className="ml-1.5 rounded bg-blue-50 px-1 text-[10px] font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">USD</span>}
                        {h.note && <div className="text-xs text-slate-400">{h.note}</div>}
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        {editing && !h.archived ? (
                          <input
                            inputMode="decimal"
                            defaultValue={raw ?? ''}
                            key={current?.id + h.id}
                            onChange={(e) => onValue(h.id, e.target.value)}
                            onFocus={(e) => e.target.select()}
                            className={`${inputCls} w-36 text-right tabular-nums ${changed ? '!border-amber-400 !bg-amber-50 dark:!bg-amber-950/40' : ''}`}
                            placeholder="0.00"
                          />
                        ) : (
                          <div className="tabular-nums font-semibold">
                            {fmt(raw ?? 0, h.currency)}
                            {h.currency === 'USD' && <div className="text-xs font-normal text-slate-400">≈ {fmt(rm)}</div>}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right text-xs"><Delta now={rm} before={previous ? valueRM(h, previous) : undefined} fmt={fmt} /></td>
                      <td className="px-3 py-2 text-right tabular-nums text-slate-500 dark:text-slate-400">{total ? `${((rm / total) * 100).toFixed(1)}%` : '–'}</td>
                      <td className="px-3 py-2 text-right">
                        <button onClick={() => onEdit(h)} aria-label={c.holdingForm.title} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"><Pencil size={14} /></button>
                      </td>
                    </tr>
                  );
                })}
                <tr className="border-b border-slate-200 dark:border-slate-700">
                  <td colSpan={3} className="px-5 py-2 text-right text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {c.subtotal}
                    {s.target ? ` · ${Math.min(100, (sub / s.target) * 100).toFixed(0)}% / ${fmt(s.target)}` : ''}
                  </td>
                  <td className="px-3 py-2 text-right font-black tabular-nums">{fmt(sub)}</td>
                  <td className="px-3 py-2 text-right text-xs"><Delta now={sub} before={subPrev} fmt={fmt} /></td>
                  <td className="px-3 py-2 text-right tabular-nums font-semibold text-slate-500 dark:text-slate-400">{total ? `${((sub / total) * 100).toFixed(1)}%` : '–'}</td>
                  <td />
                </tr>
              </React.Fragment>
            );
          })}
          <tr className="bg-cyan-50/60 dark:bg-cyan-950/30">
            <td colSpan={3} className="px-5 py-3 text-right font-black">{c.total}</td>
            <td className="px-3 py-3 text-right text-base font-black tabular-nums">{fmt(total)}</td>
            <td className="px-3 py-3 text-right text-xs"><Delta now={total} before={previous ? totalRM(p, previous) : undefined} fmt={fmt} /></td>
            <td colSpan={2} />
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function HistoryTable({ p, c, fmt, fmtDate }: { p: Portfolio; c: Strings; fmt: (n: number) => string; fmtDate: (d: string) => string }) {
  const snaps = p.snapshots;
  return (
    <div className="overflow-x-auto border-t border-slate-200 dark:border-slate-800">
      <table className="w-full text-xs">
        <thead>
          <tr className="bg-slate-50 text-slate-500 dark:bg-slate-950/50 dark:text-slate-400">
            <th className="sticky left-0 bg-slate-50 px-4 py-2 text-left dark:bg-slate-950">{c.colPlatform} / {c.colFund}</th>
            {snaps.map((s) => <th key={s.id} className="whitespace-nowrap px-3 py-2 text-right">{fmtDate(s.date)}</th>)}
          </tr>
        </thead>
        <tbody>
          {p.groups.map((g) => {
            const items = p.holdings.filter((h) => h.groupId === g.id);
            if (!items.length) return null;
            return (
              <React.Fragment key={g.id}>
                <tr><td colSpan={snaps.length + 1} className="px-4 pt-3 pb-1 font-black uppercase tracking-wide text-slate-600 dark:text-slate-300">{g.name}</td></tr>
                {items.map((h) => (
                  <tr key={h.id} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="sticky left-0 whitespace-nowrap bg-white px-4 py-1.5 dark:bg-slate-900">{h.platform}{h.fund ? <span className="text-slate-400"> · {h.fund}</span> : null}</td>
                    {snaps.map((s, i) => {
                      const v = valueRM(h, s);
                      const prev = i ? valueRM(h, snaps[i - 1]) : v;
                      return <td key={s.id} className={`px-3 py-1.5 text-right tabular-nums ${v > prev ? 'text-emerald-700 dark:text-emerald-400' : v < prev ? 'text-rose-700 dark:text-rose-400' : ''}`}>{fmt(v)}</td>;
                    })}
                  </tr>
                ))}
              </React.Fragment>
            );
          })}
          <tr className="bg-cyan-50/60 font-black dark:bg-cyan-950/30">
            <td className="sticky left-0 bg-cyan-50 px-4 py-2 dark:bg-slate-900">{c.total}</td>
            {snaps.map((s) => <td key={s.id} className="px-3 py-2 text-right tabular-nums">{fmt(totalRM(p, s))}</td>)}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function Insights({
  p, current, previous, snapshots, fig, expense, c, fmt,
}: {
  p: Portfolio; current: Snapshot; previous?: Snapshot; snapshots: Snapshot[];
  fig: { total: number; byGroup: Record<string, number> }; expense: number; c: Strings; fmt: (n: number) => string;
}) {
  const items: { icon: React.ReactNode; text: React.ReactNode }[] = [];
  if (previous) {
    const moves = p.holdings.map((h) => ({ h, d: valueRM(h, current) - valueRM(h, previous) })).filter((m) => Math.abs(m.d) >= 0.01).sort((a, b) => b.d - a.d);
    const up = moves[0];
    const down = moves[moves.length - 1];
    const label = (h: Holding) => `${h.platform}${h.fund ? ` · ${h.fund}` : ''}`;
    if (up && up.d > 0) items.push({ icon: <TrendingUp size={15} className="text-emerald-600" />, text: <><b>{c.topUp}:</b> {label(up.h)} <span className="tabular-nums text-emerald-700 dark:text-emerald-400">+{fmt(up.d)}</span></> });
    if (down && down.d < 0) items.push({ icon: <TrendingDown size={15} className="text-rose-600" />, text: <><b>{c.topDown}:</b> {label(down.h)} <span className="tabular-nums text-rose-700 dark:text-rose-400">−{fmt(-down.d)}</span></> });
  }
  // Concentration: one holding over 25% of everything outside locked groups.
  const locked = new Set(p.groups.filter((g) => g.locked).map((g) => g.id));
  const free = p.holdings.filter((h) => !locked.has(h.groupId));
  const freeTotal = free.reduce((s, h) => s + valueRM(h, current), 0);
  const biggest = free.map((h) => ({ h, v: valueRM(h, current) })).sort((a, b) => b.v - a.v)[0];
  if (biggest && freeTotal > 0 && biggest.v / freeTotal > 0.25 && fig.total > 0) {
    items.push({ icon: <Target size={15} className="text-amber-600" />, text: c.concentration(`${biggest.h.platform}${biggest.h.fund ? ` · ${biggest.h.fund}` : ''}`, `${((biggest.v / freeTotal) * 100).toFixed(0)}%`) });
  }
  const emergency = p.groups.find((g) => /emergency|备用/i.test(g.name));
  if (emergency && expense > 0) items.push({ icon: <ShieldCheck size={15} className="text-cyan-600" />, text: c.emergencyMonths(((fig.byGroup[emergency.id] ?? 0) / expense).toFixed(1)) });
  // Unchanged across the last three updates (and not zero): probably forgotten.
  const idx = snapshots.findIndex((s) => s.id === current.id);
  if (idx >= 2) {
    const last3 = snapshots.slice(idx - 2, idx + 1);
    const stale = p.holdings.filter((h) => !h.archived && (last3[2].values[h.id] ?? 0) !== 0 && last3.every((s) => s.values[h.id] === last3[2].values[h.id]));
    if (stale.length) items.push({ icon: <CalendarDays size={15} className="text-slate-500" />, text: c.stale(stale.length) });
  }
  const zero = p.holdings.filter((h) => !h.archived && !(current.values[h.id] ?? 0)).length;
  if (zero) items.push({ icon: <Wallet size={15} className="text-slate-500" />, text: c.zero(zero) });

  if (!items.length) return <p className="text-sm text-slate-500 dark:text-slate-400">{c.noInsights}</p>;
  return (
    <ul className="space-y-3 text-sm">
      {items.map((it, i) => (
        <li key={i} className="flex items-start gap-2.5"><span className="mt-0.5 shrink-0">{it.icon}</span><span className="text-slate-700 dark:text-slate-300">{it.text}</span></li>
      ))}
    </ul>
  );
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-black">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Close"><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</span>{children}</label>;
}

function HoldingModal({ holding, p, c, onSave, onDelete, onClose }: { holding: Holding; p: Portfolio; c: Strings; onSave: (h: Holding) => void; onDelete: (id: string) => void; onClose: () => void }) {
  const [h, setH] = useState<Holding>(holding);
  const f = c.holdingForm;
  const isNew = !p.holdings.some((x) => x.id === holding.id);
  const platforms = [...new Set(p.holdings.map((x) => x.platform).filter(Boolean))];
  const devices = [...new Set(['Phone', 'iPad', 'Web', ...p.holdings.map((x) => x.device ?? '').filter(Boolean)])];
  return (
    <Modal title={f.title} onClose={onClose}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (h.platform.trim()) onSave({ ...h, platform: h.platform.trim(), fund: h.fund?.trim() || undefined, device: h.device?.trim() || undefined }); }}>
        <Field label={f.group}>
          <select value={h.groupId} onChange={(e) => setH({ ...h, groupId: e.target.value })} className={inputCls + ' w-full'}>
            {p.groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={f.platform}>
            <input required list="pt-platforms" value={h.platform} onChange={(e) => setH({ ...h, platform: e.target.value })} className={inputCls + ' w-full'} autoFocus />
            <datalist id="pt-platforms">{platforms.map((x) => <option key={x} value={x} />)}</datalist>
          </Field>
          <Field label={f.device}>
            <input list="pt-devices" value={h.device ?? ''} onChange={(e) => setH({ ...h, device: e.target.value })} className={inputCls + ' w-full'} />
            <datalist id="pt-devices">{devices.map((x) => <option key={x} value={x} />)}</datalist>
          </Field>
        </div>
        <Field label={f.fund}><input value={h.fund ?? ''} onChange={(e) => setH({ ...h, fund: e.target.value })} className={inputCls + ' w-full'} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={f.currency}>
            <select value={h.currency} onChange={(e) => setH({ ...h, currency: e.target.value as Currency })} className={inputCls + ' w-full'}>
              <option value="MYR">MYR (RM)</option>
              <option value="USD">USD (US$)</option>
            </select>
          </Field>
          <Field label={f.invested}>
            <input type="number" step="0.01" min={0} value={h.invested ?? ''} onChange={(e) => setH({ ...h, invested: e.target.value === '' ? undefined : parseFloat(e.target.value) })} className={inputCls + ' w-full'} />
          </Field>
        </div>
        <Field label={f.note}><input value={h.note ?? ''} onChange={(e) => setH({ ...h, note: e.target.value || undefined })} className={inputCls + ' w-full'} /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!h.archived} onChange={(e) => setH({ ...h, archived: e.target.checked })} />{f.archived}</label>
        <div className="flex items-center gap-2 pt-3">
          {!isNew && <button type="button" onClick={() => confirm(f.confirmDelete) && onDelete(h.id)} className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"><Trash2 size={15} />{f.delete}</button>}
          <div className="ml-auto flex gap-2">
            <Btn onClick={onClose}>{c.cancel}</Btn>
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-cyan-800 dark:bg-cyan-600"><Save size={15} />{c.save}</button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

function GroupsModal({ p, c, palette, onSave, onClose }: { p: Portfolio; c: Strings; palette: string[]; onSave: (g: Group[]) => void; onClose: () => void }) {
  const [groups, setGroups] = useState<Group[]>(p.groups);
  const f = c.groupForm;
  const set = (i: number, patch: Partial<Group>) => setGroups(groups.map((g, j) => (j === i ? { ...g, ...patch } : g)));
  return (
    <Modal title={f.title} onClose={onClose}>
      <ul className="space-y-3">
        {groups.map((g, i) => (
          <li key={g.id} className="rounded-2xl border border-slate-200 p-3 dark:border-slate-700">
            <div className="flex items-center gap-2">
              <input value={g.name} onChange={(e) => set(i, { name: e.target.value })} className={inputCls + ' flex-1'} aria-label={f.name} />
              <button
                type="button"
                onClick={() => (p.holdings.some((h) => h.groupId === g.id) ? alert(f.inUse) : setGroups(groups.filter((_, j) => j !== i)))}
                className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                aria-label="Delete"
              >
                <Trash2 size={15} />
              </button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
              <div className="flex gap-1" role="radiogroup" aria-label={f.color}>
                {palette.map((col, k) => (
                  <button key={col} type="button" onClick={() => set(i, { color: k })} aria-label={`${f.color} ${k + 1}`} className={`h-5 w-5 rounded-md ${g.color === k ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900' : ''}`} style={{ background: col }} />
                ))}
              </div>
              <label className="flex items-center gap-1.5">
                <span className="text-slate-500 dark:text-slate-400">{f.target}</span>
                <input type="number" min={0} value={g.target ?? ''} onChange={(e) => set(i, { target: e.target.value === '' ? undefined : parseFloat(e.target.value) })} className={inputCls + ' w-28 !py-1'} />
              </label>
              <label className="flex items-center gap-1.5"><input type="checkbox" checked={!!g.locked} onChange={(e) => set(i, { locked: e.target.checked })} />{f.locked}</label>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center gap-2">
        <Btn onClick={() => setGroups([...groups, { id: uid(), name: '', color: groups.length % 8 }])}><Plus size={15} />{f.add}</Btn>
        <div className="ml-auto flex gap-2">
          <Btn onClick={onClose}>{c.cancel}</Btn>
          <Btn primary onClick={() => onSave(groups.map((g) => ({ ...g, name: g.name.trim() || '—' })))}><Save size={15} />{c.save}</Btn>
        </div>
      </div>
    </Modal>
  );
}
