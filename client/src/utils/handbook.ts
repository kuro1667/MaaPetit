import { lookupHandbookExtraJa, lookupHandbookJa } from './handbookJa';

export interface HandbookNames {
  'zh-CN': string;
  'zh-TW': string;
  en: string;
}

export function handbookName(names: HandbookNames, language: string): string {
  if (language.toLowerCase().startsWith('ja')) {
    const ja = lookupHandbookJa(names['zh-CN']);
    if (ja) return ja;
  }
  const key = language === 'zh-TW' ? 'zh-TW' : language.startsWith('zh') ? 'zh-CN' : 'en';
  return names[key] || names['zh-CN'];
}

export function handbookText(text: string, language: string): string {
  if (language.toLowerCase().startsWith('ja')) {
    return lookupHandbookExtraJa(text) ?? text;
  }
  return text;
}

export function matchesHandbookQuery(query: string, ...values: (string | undefined)[]): boolean {
  const needle = query.normalize('NFKC').trim().toLowerCase();
  return values.some((value) => {
    if (!value) return false;
    if (value.normalize('NFKC').toLowerCase().includes(needle)) return true;
    const ja = lookupHandbookJa(value);
    return ja ? ja.normalize('NFKC').toLowerCase().includes(needle) : false;
  });
}

export function matchesProgress(mode: 'all' | 'missing' | 'owned', owned: boolean): boolean {
  return mode === 'all' || (mode === 'owned' ? owned : !owned);
}

export function readKnownProgress<T extends string | number>(key: string, ids: ReadonlySet<T>): Set<T> {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (Array.isArray(stored)) return new Set(stored.filter((id): id is T => ids.has(id)));
  } catch {
    // The in-memory catalog remains usable with unavailable or malformed storage.
  }
  return new Set();
}

export function daysUntilBirthday(month: number, day: number, today = new Date()): number {
  const year = today.getFullYear();
  const currentDay = Date.UTC(year, today.getMonth(), today.getDate());
  // Honor February 29 on the next leap year, using local calendar dates for the comparison.
  for (let offset = 0; offset <= 8; offset++) {
    const birthday = new Date(Date.UTC(year + offset, month - 1, day));
    if (birthday.getUTCMonth() === month - 1 && birthday.getTime() >= currentDay) {
      return (birthday.getTime() - currentDay) / 86_400_000;
    }
  }
  return 0;
}
