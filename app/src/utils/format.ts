export function formatNote(note: number): string {
  return note.toFixed(1);
}

export function formatDate(iso: string): string {
  if (!iso) return 'Date inconnue';
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? 'Date inconnue'
    : date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function formatDuree(minutes: number | null): string {
  if (minutes === null || minutes <= 0) return 'Durée inconnue';
  const heures = Math.floor(minutes / 60);
  const reste = minutes % 60;
  return heures > 0 ? `${heures} h ${reste}` : `${reste} min`;
}
