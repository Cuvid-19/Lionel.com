'use client';

import React, { useMemo, useRef, useState } from 'react';

// Hand-drawn SVG charts for the tracker: an allocation donut and a net-worth
// trend line. Colours are the validated categorical palette (fixed slot order,
// a separate step per theme); text always wears the text inks.

export const SERIES_LIGHT = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
export const SERIES_DARK = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'];
export const OTHER_LIGHT = '#9ca3af';
export const OTHER_DARK = '#6b7280';

export interface Slice {
  id: string;
  label: string;
  value: number;
  color: string;
}

// ── Donut ───────────────────────────────────────────────────────────────────

export function Donut({
  slices,
  format,
  centerLabel,
  centerValue,
  surface,
}: {
  slices: Slice[];
  format: (n: number) => string;
  centerLabel: string;
  centerValue: string;
  surface: string;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const total = slices.reduce((s, x) => s + Math.max(0, x.value), 0);
  const R = 80;
  const r = 54;
  const arcs = useMemo(() => {
    const shown = slices.filter((s) => s.value > 0);
    const out: (Slice & { start: number; end: number; frac: number })[] = [];
    for (const s of shown) {
      const frac = s.value / total;
      const start = out.length ? out[out.length - 1].end : -Math.PI / 2;
      out.push({ ...s, start, end: start + frac * Math.PI * 2, frac });
    }
    return out;
  }, [slices, total]);

  const path = (start: number, end: number, outer: number) => {
    // A full circle cannot be one arc: nudge it just short.
    const e = end - start >= Math.PI * 2 ? end - 0.0001 : end;
    const large = e - start > Math.PI ? 1 : 0;
    const p = (ang: number, rad: number) => `${100 + rad * Math.cos(ang)} ${100 + rad * Math.sin(ang)}`;
    return `M ${p(start, outer)} A ${outer} ${outer} 0 ${large} 1 ${p(e, outer)} L ${p(e, r)} A ${r} ${r} 0 ${large} 0 ${p(start, r)} Z`;
  };

  const hovered = arcs.find((a) => a.id === hover);

  return (
    <div className="flex flex-col items-center gap-5">
      <svg viewBox="0 0 200 200" className="w-52 h-52 shrink-0" role="img" aria-label={centerLabel}>
        {total <= 0 && <circle cx={100} cy={100} r={(R + r) / 2} fill="none" strokeWidth={R - r} className="stroke-slate-200 dark:stroke-slate-700" />}
        {arcs.map((a) => (
          <path
            key={a.id}
            d={path(a.start, a.end, hover === a.id ? R + 4 : R)}
            fill={a.color}
            stroke={surface}
            strokeWidth={2}
            onMouseEnter={() => setHover(a.id)}
            onMouseLeave={() => setHover(null)}
            className="cursor-default transition-[d] duration-150"
          >
            <title>{`${a.label}: ${format(a.value)} (${(a.frac * 100).toFixed(1)}%)`}</title>
          </path>
        ))}
        <text x={100} y={94} textAnchor="middle" className="fill-slate-500 dark:fill-slate-400" fontSize={10}>
          {hovered ? hovered.label.slice(0, 22) : centerLabel}
        </text>
        <text x={100} y={113} textAnchor="middle" className="fill-slate-900 dark:fill-slate-100" fontSize={15} fontWeight={800}>
          {hovered ? `${(hovered.frac * 100).toFixed(1)}%` : centerValue}
        </text>
      </svg>
      <ul className="w-full space-y-1.5 text-sm">
        {slices.map((s) => (
          <li
            key={s.id}
            onMouseEnter={() => setHover(s.id)}
            onMouseLeave={() => setHover(null)}
            className={`flex items-center gap-2 rounded-lg px-2 py-1 ${hover === s.id ? 'bg-slate-100 dark:bg-slate-800' : ''}`}
          >
            <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: s.color }} />
            <span className="min-w-0 flex-1 truncate text-slate-700 dark:text-slate-300" title={s.label}>{s.label}</span>
            <span className="w-12 shrink-0 text-right tabular-nums text-slate-500 dark:text-slate-400">{total > 0 ? `${((Math.max(0, s.value) / total) * 100).toFixed(1)}%` : '–'}</span>
            <span className="shrink-0 text-right font-semibold tabular-nums">{format(s.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Trend line ──────────────────────────────────────────────────────────────

export interface TrendPoint {
  date: string;
  total: number;
  /** Breakdown shown in the tooltip. */
  parts: { label: string; value: number; color: string }[];
}

export function TrendLine({
  points,
  format,
  formatAxis,
  formatDate,
  color,
  emptyText,
}: {
  points: TrendPoint[];
  format: (n: number) => string;
  formatAxis: (n: number) => string;
  formatDate: (d: string) => string;
  color: string;
  emptyText: string;
}) {
  const [idx, setIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const W = 640;
  const H = 240;
  const pad = { l: 56, r: 16, t: 16, b: 28 };

  if (points.length < 2) {
    return <div className="flex h-60 items-center justify-center rounded-xl border border-dashed border-slate-300 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">{emptyText}</div>;
  }

  const t0 = Date.parse(points[0].date);
  const t1 = Date.parse(points[points.length - 1].date);
  const span = Math.max(1, t1 - t0);
  const vals = points.map((p) => p.total);
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  // Start the axis near the data (net worth never sits near 0) but keep some room.
  const range = hi - lo || hi * 0.1 || 1;
  const yMin = Math.max(0, lo - range * 0.25);
  const yMax = hi + range * 0.15;
  const x = (d: string) => pad.l + ((Date.parse(d) - t0) / span) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (v - yMin) / (yMax - yMin)) * (H - pad.t - pad.b);
  const ticks = Array.from({ length: 4 }, (_, i) => yMin + ((yMax - yMin) * i) / 3);
  const line = points.map((p, i) => `${i ? 'L' : 'M'} ${x(p.date)} ${y(p.total)}`).join(' ');
  const area = `${line} L ${x(points[points.length - 1].date)} ${H - pad.b} L ${x(points[0].date)} ${H - pad.b} Z`;
  // At most ~6 date labels.
  const every = Math.ceil(points.length / 6);

  const onMove = (e: React.PointerEvent) => {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box) return;
    const px = ((e.clientX - box.left) / box.width) * W;
    let best = 0;
    for (let i = 1; i < points.length; i++) if (Math.abs(x(points[i].date) - px) < Math.abs(x(points[best].date) - px)) best = i;
    setIdx(best);
  };

  const p = idx !== null ? points[idx] : null;
  const prev = idx ? points[idx - 1] : null;

  return (
    <div className="relative">
      <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="w-full h-auto touch-none" onPointerMove={onMove} onPointerLeave={() => setIdx(null)} role="img">
        <defs>
          <linearGradient id="pt-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.18} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} className="stroke-slate-200 dark:stroke-slate-800" strokeWidth={1} />
            <text x={pad.l - 8} y={y(v) + 4} textAnchor="end" fontSize={11} className="fill-slate-500 dark:fill-slate-400">
              {formatAxis(v)}
            </text>
          </g>
        ))}
        {points.map((pt, i) =>
          i % every === 0 || i === points.length - 1 ? (
            <text key={pt.date} x={x(pt.date)} y={H - 8} textAnchor={i === points.length - 1 ? 'end' : i === 0 ? 'start' : 'middle'} fontSize={11} className="fill-slate-500 dark:fill-slate-400">
              {formatDate(pt.date)}
            </text>
          ) : null,
        )}
        <path d={area} fill="url(#pt-area)" />
        <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {p && <line x1={x(p.date)} x2={x(p.date)} y1={pad.t} y2={H - pad.b} className="stroke-slate-400 dark:stroke-slate-500" strokeDasharray="3 3" />}
        {points.map((pt, i) => (
          <circle key={pt.date} cx={x(pt.date)} cy={y(pt.total)} r={idx === i ? 5 : 3.5} fill={color} className="stroke-white dark:stroke-slate-900" strokeWidth={2} />
        ))}
      </svg>
      {p && (
        <div
          className="pointer-events-none absolute top-2 z-10 w-60 rounded-xl border border-slate-200 bg-white/95 p-3 text-xs shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95"
          style={{ left: `${Math.min(70, Math.max(0, (x(p.date) / W) * 100 - 20))}%` }}
        >
          <div className="font-bold text-slate-900 dark:text-slate-100">{formatDate(p.date)}</div>
          <div className="mt-1 flex justify-between">
            <span className="text-slate-500 dark:text-slate-400">Total</span>
            <span className="font-bold tabular-nums">{format(p.total)}</span>
          </div>
          {prev && (
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Δ</span>
              <span className="tabular-nums">
                {p.total - prev.total >= 0 ? '▲ ' : '▼ '}
                {format(Math.abs(p.total - prev.total))}
              </span>
            </div>
          )}
          <div className="mt-2 space-y-0.5 border-t border-slate-200 pt-2 dark:border-slate-700">
            {p.parts.map((part) => (
              <div key={part.label} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm" style={{ background: part.color }} />
                <span className="flex-1 truncate text-slate-600 dark:text-slate-300">{part.label}</span>
                <span className="tabular-nums">{format(part.value)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
