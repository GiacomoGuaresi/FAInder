/** Data di visita leggibile ("12 mag 2026"); `null` se assente o non valida. */
export const formatVisitDate = (iso: string | undefined): string | null => {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' });
};

/** Giorno leggibile ("12 mag 2026") da una data già nel fuso locale. */
export const formatDay = (date: Date): string =>
  date.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' });

/** Data come oggetto, o oggi se la visita non ha una data valida. */
export const visitDateOrToday = (iso: string | undefined, now: Date = new Date()): Date => {
  if (!iso) return now;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? now : date;
};
