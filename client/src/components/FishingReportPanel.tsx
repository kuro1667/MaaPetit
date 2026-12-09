import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  Fish,
  Flame,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { petitServerDayKey } from '@/stores/accountStateStore';
import {
  countFishMapByRarity,
  FISH_RARITY_META,
  formatFishSelectOption,
  getFishRarity,
  getFishRarityLabel,
  isJaLocale,
  raritySortRank,
  type FishRarity,
} from '@/utils/fishRarity';
import { ConfirmDialog } from './ConfirmDialog';
import { Card, Segmented, Stat } from './ui/FeaturePage';

export type FishingMode = 'spot' | 'coastal' | 'bazaar_bridge' | 'assist';

export interface FishingModeBucket {
  sessions: number;
  completed: number;
  casts: number;
  catches: number;
  gold_catches: number;
  purple_catches?: number;
  gold_rarity_catches?: number;
  radiant_catches?: number;
  new_catches: number;
  unidentified_catches: number;
  eats: number;
  escaped: number;
  timeouts: number;
  duration_secs: number;
  last_run_at?: string | null;
}

export interface FishingSessionEntry {
  id: string;
  session_id: string;
  mode: FishingMode | string;
  started_at: string;
  updated_at?: string | null;
  ended_at?: string | null;
  duration_secs: number;
  status: 'running' | 'completed' | 'stopped' | 'interrupted' | string;
  stop_reason?: string;
  casts: number;
  catches: number;
  gold_catches: number;
  purple_catches?: number;
  gold_rarity_catches?: number;
  radiant_catches?: number;
  new_catches: number;
  unidentified_catches?: number;
  eats: number;
  escaped: number;
  timeouts: number;
  red_pauses?: number;
  record_harvest?: boolean;
  fish?: Record<string, number>;
  fish_rarity?: Record<string, string>;
  radiant_fish?: Record<string, number>;
  meta?: Record<string, unknown>;
}

export interface FishingDaySummary {
  sessions?: number;
  completed_sessions?: number;
  casts?: number;
  catches?: number;
  gold_catches?: number;
  purple_catches?: number;
  gold_rarity_catches?: number;
  radiant_catches?: number;
  new_catches?: number;
  unidentified_catches?: number;
  eats?: number;
  escaped?: number;
  timeouts?: number;
  duration_secs?: number;
  by_mode?: Record<string, FishingModeBucket>;
}

export interface FishingDayDoc {
  summary?: FishingDaySummary;
  fish?: Record<string, number>;
  fish_rarity?: Record<string, string>;
  radiant_fish?: Record<string, number>;
  sessions?: FishingSessionEntry[];
}

export interface FishingTotals {
  first_recorded_at?: string | null;
  active_days: number;
  total_sessions: number;
  completed_sessions: number;
  total_casts: number;
  total_catches: number;
  total_gold_catches: number;
  total_purple_catches?: number;
  total_gold_rarity_catches?: number;
  total_radiant_catches?: number;
  total_new_catches: number;
  total_unidentified_catches: number;
  total_eats: number;
  total_escaped: number;
  total_timeouts: number;
  total_duration_secs: number;
  best_catches_per_hour: number;
  fish?: Record<
    string,
    {
      count: number;
      last_caught_at?: string | null;
      rarity?: string | null;
      radiant_count?: number;
    }
  >;
  by_mode?: Record<string, FishingModeBucket>;
}

export function RadiantBadge({ count }: { count?: number }) {
  const { i18n } = useTranslation();
  const isJa = isJaLocale(i18n.language);
  if (count !== undefined && count <= 0) return null;
  const label = isJa ? 'シャイニー' : '焕彩';
  const titleLabel = isJa ? 'シャイニー個体' : '焕彩个体';
  return (
    <span
      title={count && count > 1 ? `${titleLabel} ×${count}` : titleLabel}
      className="inline-flex shrink-0 items-center rounded border border-fuchsia-400/40 bg-gradient-to-r from-fuchsia-500/18 via-sky-500/18 to-amber-400/18 px-1 py-0.5 text-[10px] font-bold leading-none text-fuchsia-700 dark:text-fuchsia-300"
    >
      {count && count > 1 ? `${label} ×${count}` : label}
    </span>
  );
}

export function FishRarityBadge({
  rarity,
  verbose = false,
}: {
  rarity: FishRarity;
  verbose?: boolean;
}) {
  const { i18n } = useTranslation();
  if (rarity === 'normal') return null;
  const meta = FISH_RARITY_META[rarity];
  const label = getFishRarityLabel(rarity, i18n.language);
  return (
    <span
      title={label}
      className={clsx(
        'inline-flex shrink-0 items-center rounded px-1 py-0.5 text-[10px] font-bold leading-none',
        meta.badgeClass,
      )}
    >
      {verbose ? label : meta.short}
    </span>
  );
}

export interface FishingStatsAccount {
  key: string;
  uid?: string | null;
  label: string;
  days_count: number;
  updated_at?: string | null;
}

export interface FishingStatsResponse {
  selected_key: string;
  accounts: FishingStatsAccount[];
  stats: {
    schema_version: number;
    scope: string;
    account_key: string;
    updated_at?: string | null;
    totals?: FishingTotals;
    days: Record<string, FishingDayDoc>;
  };
}

export const MODE_META_JA: Record<
  FishingMode,
  { label: string; shortLabel: string; desc: string; tone: string }
> = {
  spot: {
    label: '定点自動釣り',
    shortLabel: '定点釣り',
    desc: 'その場でキャスティングし、魚影狙い・赤ライン回避で自動釣り上げ',
    tone: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  },
  coastal: {
    label: '海岸巡回自動釣り',
    shortLabel: '海岸巡回',
    desc: '海岸沿いを自動巡回して魚影を探し、狙い撃ちで連続釣り',
    tone: 'bg-accent/15 text-accent',
  },
  bazaar_bridge: {
    label: 'スターマーケット橋巡回釣り',
    shortLabel: '橋巡回釣り',
    desc: 'アーチ橋の4ポイントを自動巡回し、競合回避しながら連続釣り',
    tone: 'bg-purple-500/15 text-purple-700 dark:text-purple-300',
  },
  assist: {
    label: '常駐アシスト自動釣り上げ',
    shortLabel: '常駐釣り上げ',
    desc: '手動キャスティング中にアタリを自動検出・ライン制御して釣果を記録',
    tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  },
};

export function getModeMeta(mode: FishingMode, lang?: string) {
  return isJaLocale(lang) ? MODE_META_JA[mode] : MODE_META[mode];
}

export const MODE_META: Record<
  FishingMode,
  { label: string; shortLabel: string; desc: string; tone: string }
> = {
  spot: {
    label: '定点自动钓鱼',
    shortLabel: '定点钓鱼',
    desc: '原地抛竿、可选落点瞄准鱼影与红线控线',
    tone: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  },
  coastal: {
    label: '海岸巡逻自动钓鱼',
    shortLabel: '海岸巡逻',
    desc: '沿海岸线自动巡逻搜寻鱼影并闭环瞄准抛竿',
    tone: 'bg-accent/15 text-accent',
  },
  bazaar_bridge: {
    label: '星空街市绕桥钓鱼',
    shortLabel: '街市绕桥',
    desc: '拱桥四点位自动巡游、抢鱼回避与闭环垂钓',
    tone: 'bg-purple-500/15 text-purple-700 dark:text-purple-300',
  },
  assist: {
    label: '常驻辅助自动提竿',
    shortLabel: '常驻提竿',
    desc: '手动抛竿期间自动检测咬钩、控线收竿并记录渔获',
    tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  },
};

export function formatDuration(seconds: number, lang?: string): string {
  const isJa = isJaLocale(lang);
  const safe = Math.max(0, Math.round(seconds));
  if (safe < 60) return `${safe} ${isJa ? '秒' : '秒'}`;
  const hours = Math.floor(safe / 3600);
  const minutes = Math.max(1, Math.round((safe % 3600) / 60));
  if (hours === 0) return isJa ? `${minutes} 分` : `${minutes} 分钟`;
  return isJa ? `${hours} 時間 ${minutes} 分` : `${hours} 小时 ${minutes} 分钟`;
}

export function formatTimeOnly(iso?: string | null, lang?: string): string {
  if (!iso) return '--:--:--';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(11, 19) || iso;
  return date.toLocaleTimeString(isJaLocale(lang) ? 'ja-JP' : 'zh-CN', { hour12: false });
}

export function formatDateTime(iso?: string | null, lang?: string): string {
  const isJa = isJaLocale(lang);
  if (!iso) return isJa ? '記録なし' : '暂无记录';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(isJa ? 'ja-JP' : 'zh-CN', { hour12: false });
}

export function calcCatchesPerHour(catches: number, durationSecs: number): number {
  if (catches <= 0 || durationSecs < 30) return 0;
  return Number((catches / (durationSecs / 3600)).toFixed(1));
}

type ChartMetric = 'catches' | 'rare' | 'duration' | 'rate';
type ModeFilter = 'all' | FishingMode;

const WEEKDAYS_ZH = ['一', '二', '三', '四', '五', '六', '日'];
const WEEKDAYS_JA = ['月', '火', '水', '木', '金', '土', '日'];

function monthDaysList(monthKey: string): string[] {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return [];
  const total = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return Array.from({ length: total }, (_, idx) => `${monthKey}-${String(idx + 1).padStart(2, '0')}`);
}

function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(Date.UTC(y, (m || 1) - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

function formatMonthLabel(monthKey: string, isJa = false): string {
  const [y, m] = monthKey.split('-').map(Number);
  return isJa ? `${y}年${m}月` : `${y} 年 ${m} 月`;
}

function formatCompactCount(val: number, isJa = false): string {
  if (val >= 10000) return isJa ? `${(val / 10000).toFixed(1)}万` : `${(val / 10000).toFixed(1)}w`;
  return val.toLocaleString(isJa ? 'ja-JP' : 'zh-CN');
}

function dayRarityCounts(
  day: FishingDayDoc | undefined,
  knownRarity: Record<string, string>,
): { gold: number; purple: number } {
  if (!day) return { gold: 0, purple: 0 };
  const mergedHint = day.fish_rarity ? { ...knownRarity, ...day.fish_rarity } : knownRarity;
  const fromNames = countFishMapByRarity(day.fish, mergedHint);
  return {
    gold: Math.max(fromNames.gold, day.summary?.gold_rarity_catches ?? 0),
    purple: Math.max(fromNames.purple, day.summary?.purple_catches ?? 0),
  };
}

function dayMetricValue(
  day: FishingDayDoc | undefined,
  metric: ChartMetric,
  fishFilter: string,
  knownRarity: Record<string, string>,
): number {
  if (!day) return 0;
  if (fishFilter !== 'all' && metric === 'catches') {
    return day.fish?.[fishFilter] ?? 0;
  }
  const s = day.summary;
  if (!s) return 0;
  if (metric === 'catches') return s.catches ?? 0;
  if (metric === 'rare') {
    const rc = dayRarityCounts(day, knownRarity);
    return rc.gold + rc.purple;
  }
  if (metric === 'duration') return Math.round((s.duration_secs ?? 0) / 60);
  return calcCatchesPerHour(s.catches ?? 0, s.duration_secs ?? 0);
}

export function FishingReportPanel({
  data,
  loading,
  error,
  onRefresh,
  onClear,
  clearing,
}: {
  data: FishingStatsResponse | null;
  loading: boolean;
  error: string;
  onRefresh: () => void;
  onClear: () => Promise<void>;
  clearing: boolean;
}) {
  const { i18n } = useTranslation();
  const isJa = isJaLocale(i18n.language);
  const numLocale = isJa ? 'ja-JP' : 'zh-CN';
  const weekdays = isJa ? WEEKDAYS_JA : WEEKDAYS_ZH;
  const todayKey = petitServerDayKey();
  const daysMap = data?.stats?.days ?? {};
  const availableDayKeys = useMemo(() => Object.keys(daysMap).sort(), [daysMap]);

  const [monthKey, setMonthKey] = useState<string>(() => todayKey.slice(0, 7));
  const [selectedDay, setSelectedDay] = useState<string>(todayKey);
  const [metric, setMetric] = useState<ChartMetric>('catches');
  const [fishFilter, setFishFilter] = useState<string>('all');
  const [modeFilter, setModeFilter] = useState<ModeFilter>('all');
  const [hoverDay, setHoverDay] = useState<string | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const monthDays = useMemo(() => monthDaysList(monthKey), [monthKey]);
  const leadingEmptyCells = useMemo(() => {
    if (!monthDays.length) return 0;
    const [y, m] = monthKey.split('-').map(Number);
    const weekday = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    return (weekday + 6) % 7;
  }, [monthDays.length, monthKey]);

  const knownFishRarity = useMemo(() => {
    const map: Record<string, string> = {};
    for (const [name, info] of Object.entries(data?.stats?.totals?.fish ?? {})) {
      if (info?.rarity === 'gold' || info?.rarity === 'purple') {
        map[name] = info.rarity;
      }
    }
    for (const dayDoc of Object.values(daysMap)) {
      for (const [name, r] of Object.entries(dayDoc.fish_rarity ?? {})) {
        if (r === 'gold' || (r === 'purple' && map[name] !== 'gold')) {
          map[name] = r;
        }
      }
    }
    return map;
  }, [data?.stats?.totals?.fish, daysMap]);

  const availableSpecies = useMemo(() => {
    const totals = new Map<string, number>();
    for (const dayDoc of Object.values(daysMap)) {
      for (const [name, qty] of Object.entries(dayDoc.fish ?? {})) {
        if (qty > 0) totals.set(name, (totals.get(name) ?? 0) + qty);
      }
    }
    return [...totals.entries()].sort((a, b) => {
      const ra = raritySortRank(getFishRarity(a[0], knownFishRarity[a[0]]));
      const rb = raritySortRank(getFishRarity(b[0], knownFishRarity[b[0]]));
      if (ra !== rb) return ra - rb;
      return b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN');
    });
  }, [daysMap, knownFishRarity]);

  const monthTotals = useMemo(() => {
    let casts = 0;
    let catches = 0;
    let gold = 0;
    let goldQuality = 0;
    let purpleQuality = 0;
    let radiant = 0;
    let newCatches = 0;
    let eats = 0;
    let escaped = 0;
    let timeouts = 0;
    let durationSecs = 0;
    let activeDays = 0;
    let filteredFishTotal = 0;
    const monthFish = new Map<string, number>();

    for (const day of monthDays) {
      const doc = daysMap[day];
      if (!doc) continue;
      const s = doc.summary ?? {};
      const rc = dayRarityCounts(doc, knownFishRarity);
      if ((s.sessions ?? doc.sessions?.length ?? 0) > 0) activeDays += 1;
      casts += s.casts ?? 0;
      catches += s.catches ?? 0;
      gold += s.gold_catches ?? 0;
      goldQuality += rc.gold;
      purpleQuality += rc.purple;
      radiant += s.radiant_catches ?? 0;
      newCatches += s.new_catches ?? 0;
      eats += s.eats ?? 0;
      escaped += s.escaped ?? 0;
      timeouts += s.timeouts ?? 0;
      durationSecs += s.duration_secs ?? 0;
      if (fishFilter !== 'all') {
        filteredFishTotal += doc.fish?.[fishFilter] ?? 0;
      }
      for (const [fname, qty] of Object.entries(doc.fish ?? {})) {
        if (qty > 0) monthFish.set(fname, (monthFish.get(fname) ?? 0) + qty);
      }
    }
    const topSpecies = [...monthFish.entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'),
    )[0];

    return {
      casts,
      catches,
      gold,
      goldQuality,
      purpleQuality,
      radiant,
      newCatches,
      eats,
      escaped,
      timeouts,
      durationSecs,
      activeDays,
      filteredFishTotal,
      topSpecies,
      catchRate: casts > 0 ? Math.round((catches / casts) * 100) : 0,
      goldRate: catches > 0 ? Math.round((gold / catches) * 100) : 0,
      cph: calcCatchesPerHour(catches, durationSecs),
    };
  }, [daysMap, fishFilter, knownFishRarity, monthDays]);

  const selectedDoc = daysMap[selectedDay];

  const chartPeak = useMemo(() => {
    let maxVal = 1;
    for (const day of monthDays) {
      const v = dayMetricValue(daysMap[day], metric, fishFilter, knownFishRarity);
      if (v > maxVal) maxVal = v;
    }
    return maxVal;
  }, [daysMap, fishFilter, knownFishRarity, metric, monthDays]);

  const calendarPeak = useMemo(() => {
    let maxVal = 1;
    for (const day of monthDays) {
      const doc = daysMap[day];
      const v =
        fishFilter !== 'all' ? (doc?.fish?.[fishFilter] ?? 0) : (doc?.summary?.catches ?? 0);
      if (v > maxVal) maxVal = v;
    }
    return maxVal;
  }, [daysMap, fishFilter, monthDays]);

  const selectedDayRarityMap = useMemo(
    () => (selectedDoc?.fish_rarity ? { ...knownFishRarity, ...selectedDoc.fish_rarity } : knownFishRarity),
    [knownFishRarity, selectedDoc?.fish_rarity],
  );

  const selectedDayRarityCounts = useMemo(
    () => dayRarityCounts(selectedDoc, knownFishRarity),
    [knownFishRarity, selectedDoc],
  );

  const selectedDayFish = useMemo(() => {
    const entries = Object.entries(selectedDoc?.fish ?? {}).filter(([, qty]) => qty > 0);
    return entries.sort((a, b) => {
      const ra = raritySortRank(getFishRarity(a[0], selectedDayRarityMap[a[0]]));
      const rb = raritySortRank(getFishRarity(b[0], selectedDayRarityMap[b[0]]));
      if (ra !== rb) return ra - rb;
      return b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN');
    });
  }, [selectedDoc?.fish, selectedDayRarityMap]);

  const filteredSessions = useMemo(() => {
    const raw = [...(selectedDoc?.sessions ?? [])].reverse();
    return raw.filter((session) => {
      if (modeFilter !== 'all' && session.mode !== modeFilter) return false;
      if (fishFilter !== 'all' && !(session.fish && (session.fish[fishFilter] ?? 0) > 0)) {
        return false;
      }
      return true;
    });
  }, [fishFilter, modeFilter, selectedDoc?.sessions]);

  const activeHoverDay = hoverDay ?? selectedDay;
  const activeHoverVal = dayMetricValue(daysMap[activeHoverDay], metric, fishFilter, knownFishRarity);
  const activeHoverRarity = dayRarityCounts(daysMap[activeHoverDay], knownFishRarity);

  const handleExportJson = () => {
    if (!data?.stats) return;
    const blob = new Blob([JSON.stringify(data.stats, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `maapetit-fishing-stats-${todayKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const latestRecordedDay = availableDayKeys[availableDayKeys.length - 1];

  return (
    <div className="space-y-4">
      {/* 顶部控制条：月份导航 + 导出/清空/刷新 */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-bg-secondary px-4 py-3">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-accent" />
          <span className="text-sm font-semibold text-text-primary">
            {isJa ? '釣果日報' : '渔获日报'}
          </span>
          <span className="hidden text-xs text-text-muted sm:inline">
            {isJa
              ? 'ゲーム内日付（06:00 リセット）ごとに釣り効率と魚種別釣果を集計'
              : '按游戏日（06:00 刷新）按天汇总钓鱼效率与鱼种产出'}
          </span>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-border bg-bg-primary">
            <button
              type="button"
              onClick={() => setMonthKey((prev) => shiftMonth(prev, -1))}
              aria-label={isJa ? '前の月' : '上个月'}
              className="rounded-l-lg p-1.5 text-text-secondary hover:bg-bg-hover"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-24 px-2 text-center text-xs font-medium tabular-nums text-text-primary">
              {formatMonthLabel(monthKey, isJa)}
            </span>
            <button
              type="button"
              onClick={() => setMonthKey((prev) => shiftMonth(prev, 1))}
              aria-label={isJa ? '次の月' : '下个月'}
              className="rounded-r-lg p-1.5 text-text-secondary hover:bg-bg-hover"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setMonthKey(todayKey.slice(0, 7));
              setSelectedDay(todayKey);
            }}
            className="rounded-lg border border-border bg-bg-primary px-2.5 py-1.5 text-xs text-text-secondary hover:bg-bg-hover"
          >
            {isJa ? '今日' : '今天'}
          </button>
          {latestRecordedDay && latestRecordedDay !== selectedDay && (
            <button
              type="button"
              onClick={() => {
                setMonthKey(latestRecordedDay.slice(0, 7));
                setSelectedDay(latestRecordedDay);
              }}
              className="rounded-lg border border-border bg-bg-primary px-2.5 py-1.5 text-xs text-text-secondary hover:bg-bg-hover"
            >
              {isJa ? '最新の記録' : '最近记录'}
            </button>
          )}
          <button
            type="button"
            onClick={handleExportJson}
            disabled={!availableDayKeys.length}
            title={isJa ? 'ローカル釣り統計を JSON で書き出し' : '导出本地钓鱼统计 JSON'}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-bg-primary px-2.5 py-1.5 text-xs text-text-secondary hover:bg-bg-hover disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{isJa ? '書き出し' : '导出'}</span>
          </button>
          <button
            type="button"
            onClick={() => setClearConfirmOpen(true)}
            disabled={clearing || !availableDayKeys.length}
            title={isJa ? 'ローカル釣り統計をクリア' : '清空本地钓鱼统计'}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-bg-primary px-2.5 py-1.5 text-xs text-text-secondary hover:border-error/40 hover:text-error disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{isJa ? 'クリア' : '清空'}</span>
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-bg-primary px-2.5 py-1.5 text-xs text-text-secondary hover:bg-bg-hover disabled:opacity-50"
          >
            <RefreshCw className={clsx('h-3.5 w-3.5', loading && 'animate-spin')} />
            <span>{isJa ? '更新' : '刷新'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-xs text-warning">
          {isJa ? `釣果統計の読み込みに失敗しました：${error}` : `渔获统计读取失败：${error}`}
        </div>
      )}

      {/* 本月核心指标卡片 */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label={isJa ? '今月の総釣果' : '本月钓获总数'}
          value={
            <>
              {monthTotals.catches.toLocaleString(numLocale)}{' '}
              <span className="text-xs font-normal text-text-secondary">
                {isJa ? '匹' : '条'}
              </span>
            </>
          }
          detail={
            <span className="inline-flex flex-wrap items-center gap-x-1.5">
              <span className={clsx('font-medium', FISH_RARITY_META.gold.textClass)}>
                {isJa ? '金' : '金色'} {monthTotals.goldQuality.toLocaleString(numLocale)}
              </span>
              <span>·</span>
              <span className={clsx('font-medium', FISH_RARITY_META.purple.textClass)}>
                {isJa ? '紫' : '紫色'} {monthTotals.purpleQuality.toLocaleString(numLocale)}
              </span>
              <span>·</span>
              <span className="font-medium text-fuchsia-700 dark:text-fuchsia-300">
                {isJa ? 'シャイニー' : '焕彩'} {monthTotals.radiant.toLocaleString(numLocale)}
              </span>
              {monthTotals.gold > 0 && (
                <>
                  <span>·</span>
                  <span>
                    {isJa ? '金枠' : '金边'} {monthTotals.gold}
                  </span>
                </>
              )}
              {monthTotals.newCatches > 0 && (
                <>
                  <span>·</span>
                  <span>
                    {isJa ? '新図鑑' : '新图鉴'} {monthTotals.newCatches}
                  </span>
                </>
              )}
            </span>
          }
        />
        <Stat
          label={isJa ? '今月のキャスティングと成功率' : '本月抛竿与成功率'}
          value={
            <>
              {monthTotals.casts.toLocaleString(numLocale)}{' '}
              <span className="text-xs font-normal text-text-secondary">
                {isJa ? '回' : '竿'}
              </span>
            </>
          }
          detail={
            monthTotals.casts > 0
              ? isJa
                ? `釣上率 ${monthTotals.catchRate}% · 逃げ ${monthTotals.escaped} · タイムアウト ${monthTotals.timeouts}`
                : `收竿率 ${monthTotals.catchRate}% · 跑鱼 ${monthTotals.escaped} · 超时 ${monthTotals.timeouts}`
              : isJa
                ? '今月のキャスティング記録なし'
                : '本月暂无抛竿记录'
          }
        />
        <Stat
          label={isJa ? '今月の釣り時間と効率' : '本月钓鱼时长与效率'}
          value={formatDuration(monthTotals.durationSecs, i18n.language)}
          detail={
            monthTotals.cph > 0
              ? isJa
                ? `平均 ${monthTotals.cph} 匹/時間 · 活動 ${monthTotals.activeDays} 日`
                : `平均 ${monthTotals.cph} 条/小时 · 活跃 ${monthTotals.activeDays} 天`
              : isJa
                ? `今月の活動 ${monthTotals.activeDays} 日 · 食事 ${monthTotals.eats} 回`
                : `本月活跃 ${monthTotals.activeDays} 天 · 进食 ${monthTotals.eats} 次`
          }
        />
        <Stat
          label={
            fishFilter === 'all'
              ? isJa
                ? '今月の最多魚種'
                : '本月高频鱼种'
              : isJa
                ? `今月の「${fishFilter}」`
                : `本月「${fishFilter}」`
          }
          value={
            fishFilter === 'all' ? (
              monthTotals.topSpecies ? (
                <span className="inline-flex items-center gap-1.5">
                  <FishRarityBadge
                    rarity={getFishRarity(
                      monthTotals.topSpecies[0],
                      knownFishRarity[monthTotals.topSpecies[0]],
                    )}
                  />
                  <span>{monthTotals.topSpecies[0]}</span>
                  <span className="text-xs font-normal text-accent">
                    ×{monthTotals.topSpecies[1]}
                  </span>
                </span>
              ) : (
                <span className="text-base font-normal text-text-muted">
                  {isJa ? '認識なし' : '暂无识别'}
                </span>
              )
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <FishRarityBadge rarity={getFishRarity(fishFilter, knownFishRarity[fishFilter])} />
                <span>{monthTotals.filteredFishTotal.toLocaleString(numLocale)}</span>
                <span className="text-xs font-normal text-text-secondary">
                  {isJa ? '匹' : '条'}
                </span>
              </span>
            )
          }
          detail={
            fishFilter === 'all'
              ? isJa
                ? `累計 ${availableSpecies.length} 種の魚を認識`
                : `已累计识别 ${availableSpecies.length} 种鱼类`
              : isJa
                ? '下の魚種タグをクリックして切替・解除できます'
                : '点击下方鱼种标签可随时切换或取消筛选'
          }
        />
      </div>

      {/* 日历热力图 + 每日趋势柱状图 */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1.15fr)]">
        <Card
          icon={CalendarDays}
          title={
            isJa
              ? `${formatMonthLabel(monthKey, true)} 日別釣果`
              : `${formatMonthLabel(monthKey)} 每日渔获`
          }
          aside={
            <span className="text-xs text-text-muted">
              {isJa ? '日付クリックで詳細表示' : '点击日期查看当日流水'}
            </span>
          }
        >
          <div className="p-3">
            <div className="mb-1.5 grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-text-muted">
              {weekdays.map((wd) => (
                <div key={wd} className="py-1">
                  {wd}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: leadingEmptyCells }).map((_, idx) => (
                <div key={`pad-${idx}`} className="h-14 rounded-lg bg-bg-primary/30" />
              ))}
              {monthDays.map((day) => {
                const dayNum = Number(day.slice(8, 10));
                const doc = daysMap[day];
                const s = doc?.summary;
                const filteredQty = fishFilter !== 'all' ? (doc?.fish?.[fishFilter] ?? 0) : 0;
                const intensityRaw = fishFilter !== 'all' ? filteredQty : (s?.catches ?? 0);
                const hasActivity =
                  fishFilter !== 'all'
                    ? filteredQty > 0
                    : (s?.sessions ?? doc?.sessions?.length ?? 0) > 0;
                const ratio = intensityRaw > 0 ? Math.min(1, intensityRaw / calendarPeak) : 0;
                const isSelected = day === selectedDay;
                const isToday = day === todayKey;
                const rc = dayRarityCounts(doc, knownFishRarity);
                const hasGoldFish = rc.gold > 0;
                const hasPurpleFish = rc.purple > 0;
                const hasRadiantFish = (s?.radiant_catches ?? 0) > 0;
                const hasGoldShadow = (s?.gold_catches ?? 0) > 0;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    className={clsx(
                      'relative flex h-14 flex-col justify-between rounded-lg border p-1.5 text-left transition-all',
                      isSelected
                        ? 'border-accent bg-accent/15 ring-1 ring-accent'
                        : hasActivity
                          ? 'border-border/80 bg-bg-primary hover:border-accent/50'
                          : 'border-border/40 bg-bg-primary/40 text-text-muted hover:bg-bg-hover/40',
                    )}
                    style={
                      !isSelected && ratio > 0
                        ? {
                            backgroundColor: `color-mix(in srgb, var(--color-accent) ${Math.round(8 + ratio * 20)}%, transparent)`,
                          }
                        : undefined
                    }
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={clsx(
                          'text-[11px] font-semibold tabular-nums',
                          isToday ? 'text-accent' : 'text-text-primary',
                        )}
                      >
                        {dayNum}
                      </span>
                      {(hasGoldFish || hasPurpleFish || hasRadiantFish || hasGoldShadow) && (
                        <span className="inline-flex items-center gap-0.5">
                          {hasRadiantFish && (
                            <span
                              className="h-1.5 w-1.5 rounded-full bg-fuchsia-400"
                              title={
                                isJa
                                  ? `当日のシャイニー個体 ${s!.radiant_catches} 匹`
                                  : `当日焕彩个体 ${s!.radiant_catches} 条`
                              }
                            />
                          )}
                          {(hasGoldFish || hasGoldShadow) && (
                            <span
                              className="h-1.5 w-1.5 rounded-full bg-amber-400"
                              title={
                                hasGoldFish
                                  ? isJa
                                    ? `当日の金レア ${rc.gold} 匹${hasGoldShadow ? ` · 金枠魚影 ${s!.gold_catches} 匹` : ''}`
                                    : `当日金色品质 ${rc.gold} 条${hasGoldShadow ? ` · 金边鱼影 ${s!.gold_catches} 条` : ''}`
                                  : isJa
                                    ? `当日の金枠魚影 ${s!.gold_catches} 匹`
                                    : `当日金边鱼影 ${s!.gold_catches} 条`
                              }
                            />
                          )}
                          {hasPurpleFish && (
                            <span
                              className="h-1.5 w-1.5 rounded-full bg-purple-400"
                              title={
                                isJa
                                  ? `当日の紫レア ${rc.purple} 匹`
                                  : `当日紫色品质 ${rc.purple} 条`
                              }
                            />
                          )}
                        </span>
                      )}
                    </div>
                    <div className="truncate text-[10px] font-medium tabular-nums text-text-secondary">
                      {fishFilter !== 'all'
                        ? filteredQty > 0
                          ? `×${formatCompactCount(filteredQty, isJa)}`
                          : ''
                        : (s?.catches ?? 0) > 0
                          ? `${formatCompactCount(s!.catches!, isJa)}${isJa ? '匹' : '条'}`
                          : hasActivity
                            ? '·'
                            : ''}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </Card>

        <Card
          icon={Flame}
          title={
            fishFilter !== 'all' && metric === 'catches'
              ? isJa
                ? `日別「${fishFilter}」釣果`
                : `每日「${fishFilter}」产出`
              : isJa
                ? '日別釣果と効率の推移'
                : '每日钓获与效率趋势'
          }
          aside={
            <Segmented
              label={isJa ? 'グラフ指標' : '图表指标'}
              value={metric}
              onChange={setMetric}
              options={
                isJa
                  ? ([
                      ['catches', '釣果'],
                      ['rare', '紫・金'],
                      ['duration', '時間'],
                      ['rate', '効率'],
                    ] as const)
                  : ([
                      ['catches', '钓获'],
                      ['rare', '紫金'],
                      ['duration', '时长'],
                      ['rate', '效率'],
                    ] as const)
              }
            />
          }
        >
          <div className="flex h-full flex-col justify-between p-4">
            <div className="mb-2 flex items-center justify-between text-xs text-text-secondary">
              <span className="tabular-nums">{activeHoverDay}</span>
              <span className="font-medium tabular-nums text-text-primary">
                {metric === 'catches' &&
                  `${activeHoverVal.toLocaleString(numLocale)} ${isJa ? '匹' : '条'}`}
                {metric === 'rare' && (
                  <span className="inline-flex items-center gap-1.5">
                    <span>
                      {activeHoverVal.toLocaleString(numLocale)} {isJa ? '匹' : '条'}
                    </span>
                    {activeHoverVal > 0 && (
                      <span className="text-[11px] font-normal">
                        （
                        <span className={FISH_RARITY_META.gold.textClass}>
                          金 {activeHoverRarity.gold}
                        </span>
                        {' · '}
                        <span className={FISH_RARITY_META.purple.textClass}>
                          紫 {activeHoverRarity.purple}
                        </span>
                        ）
                      </span>
                    )}
                  </span>
                )}
                {metric === 'duration' &&
                  `${activeHoverVal.toLocaleString(numLocale)} ${isJa ? '分' : '分钟'}`}
                {metric === 'rate' && `${activeHoverVal} ${isJa ? '匹/時間' : '条/小时'}`}
              </span>
            </div>
            <div
              className="flex h-44 items-end gap-1"
              onMouseLeave={() => setHoverDay(null)}
            >
              {monthDays.map((day) => {
                const val = dayMetricValue(daysMap[day], metric, fishFilter, knownFishRarity);
                const heightPct = val > 0 ? Math.max(4, Math.round((val / chartPeak) * 100)) : 0;
                const isSelected = day === selectedDay;
                const isHovered = day === hoverDay;
                return (
                  <button
                    key={day}
                    type="button"
                    onMouseEnter={() => setHoverDay(day)}
                    onClick={() => setSelectedDay(day)}
                    title={`${day}：${val.toLocaleString('zh-CN')}`}
                    className="group flex h-full min-w-0 flex-1 flex-col justify-end"
                  >
                    <div
                      className={clsx(
                        'w-full rounded-t transition-all',
                        metric === 'rare'
                          ? isSelected
                            ? 'bg-purple-500'
                            : isHovered
                              ? 'bg-purple-500/80'
                              : val > 0
                                ? 'bg-purple-500/50 group-hover:bg-purple-500/75'
                                : 'bg-border/35'
                          : isSelected
                            ? 'bg-accent'
                            : isHovered
                              ? 'bg-accent/80'
                              : val > 0
                                ? 'bg-accent/45 group-hover:bg-accent/70'
                                : 'bg-border/35',
                      )}
                      style={{ height: val > 0 ? `${heightPct}%` : '2px' }}
                    />
                  </button>
                );
              })}
            </div>
            <div className="mt-1.5 flex gap-1 border-t border-border pt-1.5 text-[10px] tabular-nums text-text-muted">
              {monthDays.map((day, idx) => {
                const dayNum = idx + 1;
                const show = dayNum === 1 || dayNum % 5 === 0 || dayNum === monthDays.length;
                return (
                  <span key={day} className="min-w-0 flex-1 text-center">
                    {show ? dayNum : ''}
                  </span>
                );
              })}
            </div>
          </div>
        </Card>
      </div>

      {/* 选中日渔获明细与流水 */}
      <Card
        icon={Fish}
        title={isJa ? `${selectedDay} 釣果詳細` : `${selectedDay} 渔获明细`}
        aside={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs text-text-secondary">
              <Filter className="h-3.5 w-3.5 text-text-muted" />
              <select
                aria-label={isJa ? '魚種で絞り込み' : '按鱼种筛选'}
                value={fishFilter}
                onChange={(event) => {
                  const val = event.target.value;
                  setFishFilter(val);
                  if (val !== 'all') setMetric('catches');
                }}
                className="max-w-44 rounded-lg border border-border bg-bg-primary px-2.5 py-1 text-xs text-text-primary outline-none focus:border-accent"
              >
                <option value="all">{isJa ? 'すべての魚種' : '全部鱼种'}</option>
                {availableSpecies.map(([name, total]) => (
                  <option key={name} value={name}>
                    {formatFishSelectOption(name, total, knownFishRarity[name], i18n.language)}
                  </option>
                ))}
              </select>
            </div>
            {fishFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setFishFilter('all')}
                className="rounded-lg border border-border bg-bg-primary px-2 py-1 text-xs text-text-secondary hover:bg-bg-hover"
              >
                {isJa ? '絞り込み解除' : '清除鱼种筛选'}
              </button>
            )}
          </div>
        }
      >
        <div className="space-y-4 p-4">
          {/* 模式筛选胶囊 */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(isJa
              ? ([
                  ['all', 'すべて'],
                  ['coastal', '海岸巡回'],
                  ['bazaar_bridge', '橋巡回釣り'],
                  ['spot', '定点釣り'],
                  ['assist', '常駐釣り上げ'],
                ] as const)
              : ([
                  ['all', '全部模式'],
                  ['coastal', '海岸巡逻'],
                  ['bazaar_bridge', '街市绕桥'],
                  ['spot', '定点钓鱼'],
                  ['assist', '常驻提竿'],
                ] as const)
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setModeFilter(key)}
                className={clsx(
                  'rounded-full px-2.5 py-1 text-xs transition-colors',
                  modeFilter === key
                    ? 'bg-accent font-medium text-on-accent'
                    : 'bg-bg-primary text-text-secondary hover:bg-bg-hover',
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {/* 当日鱼种标签墙 */}
          {(selectedDayFish.length > 0 || (selectedDoc?.summary?.unidentified_catches ?? 0) > 0) && (
            <div className="rounded-lg border border-border/80 bg-bg-primary/60 p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-text-secondary">
                <div className="flex items-center gap-1.5">
                  <Fish className="h-3.5 w-3.5 text-accent" />
                  <span>
                    {isJa
                      ? '当日の魚種別まとめ（クリックで推移を絞り込み）'
                      : '当日钓获鱼种汇总（点击可筛选趋势）'}
                  </span>
                </div>
                {(selectedDayRarityCounts.gold > 0 ||
                  selectedDayRarityCounts.purple > 0 ||
                  (selectedDoc?.summary?.radiant_catches ?? 0) > 0) && (
                  <div className="flex items-center gap-1.5 text-[11px] tabular-nums">
                    {(selectedDoc?.summary?.radiant_catches ?? 0) > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-fuchsia-400/40 bg-gradient-to-r from-fuchsia-500/18 via-sky-500/18 to-amber-400/18 px-1.5 py-0.5 font-semibold text-fuchsia-700 dark:text-fuchsia-300">
                        {isJa ? 'シャイニー' : '焕彩'}{' '}
                        {selectedDoc!.summary!.radiant_catches!.toLocaleString(numLocale)}{' '}
                        {isJa ? '匹' : '条'}
                      </span>
                    )}
                    {selectedDayRarityCounts.gold > 0 && (
                      <span
                        className={clsx(
                          'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold',
                          FISH_RARITY_META.gold.badgeClass,
                        )}
                      >
                        {isJa ? '金' : '金色'} {selectedDayRarityCounts.gold.toLocaleString(numLocale)}{' '}
                        {isJa ? '匹' : '条'}
                      </span>
                    )}
                    {selectedDayRarityCounts.purple > 0 && (
                      <span
                        className={clsx(
                          'inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold',
                          FISH_RARITY_META.purple.badgeClass,
                        )}
                      >
                        {isJa ? '紫' : '紫色'}{' '}
                        {selectedDayRarityCounts.purple.toLocaleString(numLocale)}{' '}
                        {isJa ? '匹' : '条'}
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectedDayFish.map(([name, qty]) => {
                  const active = fishFilter === name;
                  const rarity = getFishRarity(name, selectedDayRarityMap[name]);
                  const rareMeta = rarity !== 'normal' ? FISH_RARITY_META[rarity] : null;
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => {
                        const next = active ? 'all' : name;
                        setFishFilter(next);
                        if (next !== 'all') setMetric('catches');
                      }}
                      className={clsx(
                        'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs tabular-nums transition-colors',
                        rareMeta
                          ? active
                            ? rareMeta.chipActiveClass
                            : rareMeta.chipClass
                          : active
                            ? 'border-accent bg-accent/15 font-medium text-accent'
                            : 'border-border bg-bg-secondary text-text-primary hover:border-accent/50',
                      )}
                    >
                      <FishRarityBadge rarity={rarity} />
                      <span>{name}</span>
                      <RadiantBadge count={selectedDoc?.radiant_fish?.[name] ?? 0} />
                      <span className={rareMeta ? rareMeta.countClass : 'font-semibold text-accent'}>
                        ×{qty.toLocaleString(numLocale)}
                      </span>
                    </button>
                  );
                })}
                {(selectedDoc?.summary?.unidentified_catches ?? 0) > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-border bg-bg-secondary/60 px-2.5 py-1 text-xs tabular-nums text-text-muted">
                    <span>{isJa ? '名称未認識' : '未识别名称'}</span>
                    <span>×{selectedDoc!.summary!.unidentified_catches}</span>
                  </span>
                )}
              </div>
            </div>
          )}

          {/* 当日单次钓鱼会话流水 */}
          {loading && !data ? (
            <div className="py-10 text-center text-xs text-text-muted">
              {isJa ? '釣果統計を読み込み中…' : '正在加载渔获统计…'}
            </div>
          ) : filteredSessions.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-bg-primary/40 px-4 py-8 text-center text-xs text-text-muted">
              <Sparkles className="mx-auto mb-2 h-6 w-6 text-text-muted/60" />
              <p>
                {selectedDoc?.sessions?.length
                  ? isJa
                    ? '現在の絞り込み条件に一致する記録がありません。モードや魚種フィルターを切り替えてください。'
                    : '当前筛选条件下没有匹配的钓鱼会话，请切换模式或鱼种筛选。'
                  : isJa
                    ? `${selectedDay} の釣り記録はありません。定点釣り・海岸巡回・橋巡回釣り・常駐釣り上げを実行するとリアルタイムで記録されます。`
                    : `${selectedDay} 暂无钓鱼记录。运行定点钓鱼、海岸巡逻、街市绕桥或常驻自动提竿后将实时记入此处。`}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border rounded-lg border border-border bg-bg-primary">
              {filteredSessions.map((session) => {
                const modeInfo = getModeMeta(session.mode as FishingMode, i18n.language) ?? {
                  label: session.mode,
                  shortLabel: session.mode,
                  desc: '',
                  tone: 'bg-bg-tertiary text-text-secondary',
                };
                const sessionRarityMap = session.fish_rarity
                  ? { ...selectedDayRarityMap, ...session.fish_rarity }
                  : selectedDayRarityMap;
                const sessionRarityCounts = countFishMapByRarity(session.fish, sessionRarityMap);
                const sessionGoldQuality = Math.max(
                  sessionRarityCounts.gold,
                  session.gold_rarity_catches ?? 0,
                );
                const sessionPurpleQuality = Math.max(
                  sessionRarityCounts.purple,
                  session.purple_catches ?? 0,
                );
                const sessionFish = Object.entries(session.fish ?? {})
                  .filter(([, qty]) => qty > 0)
                  .sort((a, b) => {
                    const ra = raritySortRank(getFishRarity(a[0], sessionRarityMap[a[0]]));
                    const rb = raritySortRank(getFishRarity(b[0], sessionRarityMap[b[0]]));
                    if (ra !== rb) return ra - rb;
                    return b[1] - a[1] || a[0].localeCompare(b[0], numLocale);
                  });
                const cph = calcCatchesPerHour(session.catches, session.duration_secs);
                return (
                  <div key={session.id} className="space-y-2 px-4 py-3">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] tabular-nums text-text-muted">
                            {formatTimeOnly(session.started_at, i18n.language)}
                            {session.ended_at
                              ? ` – ${formatTimeOnly(session.ended_at, i18n.language)}`
                              : ''}
                          </span>
                          <span
                            className={clsx(
                              'rounded px-1.5 py-0.5 text-[11px] font-medium',
                              modeInfo.tone,
                            )}
                          >
                            {modeInfo.shortLabel}
                          </span>
                          <span className="text-sm font-medium text-text-primary tabular-nums">
                            {isJa ? `釣果 ${session.catches} 匹` : `钓获 ${session.catches} 条`}
                            {session.casts > 0 && session.mode !== 'assist'
                              ? isJa
                                ? ` / 投竿 ${session.casts} 回`
                                : ` / 抛竿 ${session.casts} 次`
                              : session.mode === 'assist' && session.casts > 0
                                ? isJa
                                  ? ` / 釣上 ${session.casts} 回`
                                  : ` / 提竿 ${session.casts} 次`
                                : ''}
                          </span>
                          {session.status === 'running' && (
                            <span className="inline-flex items-center gap-1 rounded bg-accent/15 px-1.5 py-0.5 text-[10px] font-medium text-accent">
                              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                              {isJa ? '実行中' : '进行中'}
                            </span>
                          )}
                          {session.status === 'stopped' && (
                            <span className="rounded bg-bg-tertiary px-1.5 py-0.5 text-[10px] text-text-secondary">
                              {session.stop_reason || (isJa ? '手動停止' : '手动停止')}
                            </span>
                          )}
                          {session.status === 'interrupted' && (
                            <span className="rounded bg-warning/15 px-1.5 py-0.5 text-[10px] text-warning">
                              {session.stop_reason || (isJa ? '異常中断' : '异常中断')}
                            </span>
                          )}
                          {session.status === 'completed' && session.stop_reason && (
                            <span className="rounded bg-bg-tertiary px-1.5 py-0.5 text-[10px] text-text-secondary">
                              {session.stop_reason}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums text-text-secondary">
                          <span>
                            {isJa ? '所要' : '耗时'}{' '}
                            {formatDuration(session.duration_secs, i18n.language)}
                          </span>
                          {cph > 0 && (
                            <span>
                              {isJa ? `効率 ${cph} 匹/時間` : `效率 ${cph} 条/小时`}
                            </span>
                          )}
                          {sessionGoldQuality > 0 && (
                            <span className={clsx('font-medium', FISH_RARITY_META.gold.textClass)}>
                              {isJa ? `金 ${sessionGoldQuality} 匹` : `金色 ${sessionGoldQuality} 条`}
                            </span>
                          )}
                          {sessionPurpleQuality > 0 && (
                            <span className={clsx('font-medium', FISH_RARITY_META.purple.textClass)}>
                              {isJa
                                ? `紫 ${sessionPurpleQuality} 匹`
                                : `紫色 ${sessionPurpleQuality} 条`}
                            </span>
                          )}
                          {(session.radiant_catches ?? 0) > 0 && (
                            <span className="font-medium text-fuchsia-700 dark:text-fuchsia-300">
                              {isJa
                                ? `シャイニー ${session.radiant_catches} 匹`
                                : `焕彩 ${session.radiant_catches} 条`}
                            </span>
                          )}
                          {session.gold_catches > 0 && (
                            <span className="font-medium text-amber-700 dark:text-amber-300">
                              {isJa
                                ? `金枠 ${session.gold_catches} 匹`
                                : `金边 ${session.gold_catches} 条`}
                            </span>
                          )}
                          {session.new_catches > 0 && (
                            <span className="text-accent">
                              {isJa
                                ? `新図鑑 ${session.new_catches} 回`
                                : `新图鉴 ${session.new_catches} 次`}
                            </span>
                          )}
                          {session.eats > 0 && (
                            <span>{isJa ? `食事 ${session.eats} 回` : `进食 ${session.eats} 次`}</span>
                          )}
                          {session.escaped > 0 && (
                            <span>
                              {isJa ? `逃げ ${session.escaped} 回` : `跑鱼 ${session.escaped} 次`}
                            </span>
                          )}
                          {session.timeouts > 0 && (
                            <span>
                              {isJa
                                ? `タイムアウト ${session.timeouts} 回`
                                : `超时 ${session.timeouts} 次`}
                            </span>
                          )}
                          {session.record_harvest === false && (
                            <span className="text-text-muted">
                              {isJa ? '（魚名認識オフ）' : '（未开启鱼名识别）'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    {(sessionFish.length > 0 || (session.unidentified_catches ?? 0) > 0) && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {sessionFish.map(([name, qty]) => {
                          const rarity = getFishRarity(name, sessionRarityMap[name]);
                          const rareMeta = rarity !== 'normal' ? FISH_RARITY_META[rarity] : null;
                          return (
                            <button
                              key={name}
                              type="button"
                              onClick={() => {
                                setFishFilter(name);
                                setMetric('catches');
                              }}
                              className={clsx(
                                'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium tabular-nums transition-colors',
                                rareMeta
                                  ? rareMeta.chipClass
                                  : 'border-border bg-bg-secondary text-text-secondary hover:border-accent/45 hover:text-text-primary',
                              )}
                            >
                              <FishRarityBadge rarity={rarity} />
                              <span>{name}</span>
                              <RadiantBadge count={session.radiant_fish?.[name] ?? 0} />
                              <span className={rareMeta ? rareMeta.countClass : 'text-accent'}>
                                ×{qty.toLocaleString(numLocale)}
                              </span>
                            </button>
                          );
                        })}
                        {(session.unidentified_catches ?? 0) > 0 && (
                          <span className="rounded-md border border-dashed border-border bg-bg-secondary px-2 py-0.5 text-xs tabular-nums text-text-muted">
                            {isJa ? '未認識' : '未识别'} ×{session.unidentified_catches}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <p className="text-[11px] leading-5 text-text-muted">
            {isJa
              ? '集計ルール：『プチプラネット』のゲーム内日付（毎日 06:00 リセット）で区切り、定点釣り・海岸巡回・橋巡回釣り・常駐自動釣り上げの釣果をリアルタイムに記録します。長時間セッションも逐次保存され、手動停止や異常終了時も釣果は保持されます。'
              : '口径说明：按《星布谷地》每日 06:00 游戏日切分，统一记录定点钓鱼、海岸巡逻、星空街市绕桥与常驻辅助自动提竿的实时渔获进度；长挂机会话随钓随存，中途手动停止或异常退出均保留已钓记录。'}
          </p>
        </div>
      </Card>

      <ConfirmDialog
        open={clearConfirmOpen}
        title={isJa ? 'ローカル釣り統計をクリア' : '清空本地钓鱼统计'}
        message={
          isJa
            ? 'ローカルに保存されたすべての釣り統計記録を削除しますか？この操作は取り消せないため、先に「書き出し」でバックアップすることをおすすめします。'
            : '确定要清空所有本地钓鱼统计记录吗？此操作无法撤销，建议先点击「导出」备份。'
        }
        confirmText={isJa ? 'クリアする' : '确认清空'}
        cancelText={isJa ? 'キャンセル' : '取消'}
        onConfirm={() => {
          setClearConfirmOpen(false);
          void onClear();
        }}
        onCancel={() => setClearConfirmOpen(false)}
      />
    </div>
  );
}
