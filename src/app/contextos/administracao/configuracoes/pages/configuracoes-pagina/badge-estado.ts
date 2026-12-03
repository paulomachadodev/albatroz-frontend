export type TomBadge = 'verde' | 'amarelo' | 'azul' | 'vermelho' | 'cinza';

const BASE = 'inline-block px-2 py-0.5 rounded-full text-xs font-semibold ';

export const CLASSE_BADGE: Record<TomBadge, string> = {
  verde: BASE + 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
  amarelo: BASE + 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
  azul: BASE + 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-400',
  vermelho: BASE + 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400',
  cinza: BASE + 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
};
