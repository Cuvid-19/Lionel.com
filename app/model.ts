// Portfolio Tracker: the data model, storage and the sums.
//
// Everything lives in the visitor's own browser (localStorage). Nothing is
// sent to the server: these are personal finances, and the page works the
// same signed in or not. Export / import a JSON file to back up or move
// devices.
//
// The shape follows a monthly spreadsheet: groups (emergency fund, investment,
// EPF…), one row per holding (platform + fund), and one column per update
// date. An update ("snapshot") copies the previous values so only what moved
// needs typing.

export type Currency = 'MYR' | 'USD';

export interface Group {
  id: string;
  name: string;
  /** Categorical colour slot, 0–7. Follows the group, never its rank. */
  color: number;
  /** Goal for the group's total in RM (e.g. emergency fund 30k). */
  target?: number;
  /** Money that cannot be touched (EPF, emergency fund): left out of "accessible". */
  locked?: boolean;
}

export interface Holding {
  id: string;
  groupId: string;
  platform: string;
  /** Where it is checked from: Phone, iPad, Web… (the update checklist groups by it). */
  device?: string;
  fund?: string;
  currency: Currency;
  /** Total put in so far, in RM. Optional: gives profit / loss when set. */
  invested?: number;
  note?: string;
  archived?: boolean;
}

export interface Snapshot {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  /** RM per 1 USD on that date, for USD holdings. */
  usdRate: number;
  /** Value per holding, in the holding's own currency. */
  values: Record<string, number>;
  note?: string;
}

export interface Portfolio {
  version: 1;
  groups: Group[];
  holdings: Holding[];
  snapshots: Snapshot[];
}

export const STORAGE_KEY = 'portfolio_tracker_v1';

export const uid = () => Math.random().toString(36).slice(2, 10);

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** A starting layout: the groups only, no holdings or figures. */
export function emptyPortfolio(): Portfolio {
  return {
    version: 1,
    groups: [
      { id: 'emergency', name: 'Emergency fund', color: 0, target: 30000, locked: true },
      { id: 'using', name: 'Using (to buy or use)', color: 1 },
      { id: 'investment', name: 'Investment', color: 2 },
      { id: 'other', name: 'Other', color: 3 },
      { id: 'epf', name: 'KWSP / EPF', color: 4, locked: true },
    ],
    holdings: [],
    snapshots: [],
  };
}

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const str = (v: unknown) => (typeof v === 'string' ? v : undefined);

/** Reads an imported or stored file, dropping anything malformed. Throws if it is not a portfolio. */
export function parsePortfolio(raw: unknown): Portfolio {
  if (!raw || typeof raw !== 'object') throw new Error('not a portfolio');
  const o = raw as Record<string, unknown>;
  if (!Array.isArray(o.groups) || !Array.isArray(o.holdings) || !Array.isArray(o.snapshots)) throw new Error('not a portfolio');
  const groups: Group[] = o.groups.flatMap((g: Record<string, unknown>) =>
    str(g?.id) && str(g?.name) !== undefined
      ? [{ id: g.id as string, name: g.name as string, color: Math.max(0, Math.min(7, Math.round(num(g.color) ?? 0))), target: num(g.target), locked: g.locked === true }]
      : [],
  );
  const groupIds = new Set(groups.map((g) => g.id));
  const holdings: Holding[] = o.holdings.flatMap((h: Record<string, unknown>) =>
    str(h?.id) && groupIds.has(h.groupId as string)
      ? [{
          id: h.id as string,
          groupId: h.groupId as string,
          platform: str(h.platform) ?? '',
          device: str(h.device),
          fund: str(h.fund),
          currency: h.currency === 'USD' ? 'USD' : 'MYR',
          invested: num(h.invested),
          note: str(h.note),
          archived: h.archived === true,
        } satisfies Holding]
      : [],
  );
  const snapshots: Snapshot[] = o.snapshots.flatMap((s: Record<string, unknown>) => {
    if (!str(s?.id) || !/^\d{4}-\d{2}-\d{2}$/.test(str(s.date) ?? '')) return [];
    const values: Record<string, number> = {};
    if (s.values && typeof s.values === 'object') {
      for (const [k, v] of Object.entries(s.values as Record<string, unknown>)) {
        const n = num(v);
        if (n !== undefined) values[k] = n;
      }
    }
    return [{ id: s.id as string, date: s.date as string, usdRate: num(s.usdRate) ?? 4.4, values, note: str(s.note) }];
  });
  return { version: 1, groups, holdings, snapshots: sortSnapshots(snapshots) };
}

export const sortSnapshots = (s: Snapshot[]) => [...s].sort((a, b) => a.date.localeCompare(b.date));

export function loadPortfolio(): Portfolio | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? parsePortfolio(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function savePortfolio(p: Portfolio) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // Storage full or blocked: the page still works for this visit.
  }
}

// ── Sums ───────────────────────────────────────────────────────────────────

/** A holding's value in RM on a snapshot (0 when not entered). */
export function valueRM(h: Holding, s: Snapshot | undefined): number {
  if (!s) return 0;
  const v = s.values[h.id] ?? 0;
  return h.currency === 'USD' ? v * s.usdRate : v;
}

export function totalRM(p: Portfolio, s: Snapshot | undefined, filter?: (h: Holding) => boolean): number {
  if (!s) return 0;
  return p.holdings.reduce((sum, h) => (filter && !filter(h) ? sum : sum + valueRM(h, s)), 0);
}

export function groupTotals(p: Portfolio, s: Snapshot | undefined): Record<string, number> {
  const out: Record<string, number> = Object.fromEntries(p.groups.map((g) => [g.id, 0]));
  if (!s) return out;
  for (const h of p.holdings) out[h.groupId] = (out[h.groupId] ?? 0) + valueRM(h, s);
  return out;
}

/** "Next update" starting point: the last values, today's date, the last FX rate. */
export function nextSnapshot(p: Portfolio): Snapshot {
  const last = p.snapshots[p.snapshots.length - 1];
  return { id: uid(), date: today(), usdRate: last?.usdRate ?? 4.4, values: { ...(last?.values ?? {}) } };
}

/** Compound annual growth between two snapshots, or undefined when too short / not meaningful. */
export function cagr(first: number, last: number, days: number): number | undefined {
  if (first <= 0 || last <= 0 || days < 60) return undefined;
  return Math.pow(last / first, 365 / days) - 1;
}

export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

// ── CSV (one row per holding, one column per date, as in the spreadsheet) ───

const csvCell = (v: string | number) => {
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCSV(p: Portfolio): string {
  const dates = p.snapshots.map((s) => s.date);
  const rows: (string | number)[][] = [['Group', 'Platform', 'Device', 'Fund', 'Currency', ...dates.map((d) => `${d} (RM)`)]];
  for (const g of p.groups) {
    for (const h of p.holdings.filter((x) => x.groupId === g.id)) {
      rows.push([g.name, h.platform, h.device ?? '', h.fund ?? '', h.currency, ...p.snapshots.map((s) => valueRM(h, s).toFixed(2))]);
    }
  }
  rows.push(['Total', '', '', '', '', ...p.snapshots.map((s) => totalRM(p, s).toFixed(2))]);
  return rows.map((r) => r.map(csvCell).join(',')).join('\n');
}

export function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
