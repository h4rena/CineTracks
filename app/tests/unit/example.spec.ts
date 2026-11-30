import { describe, expect, test } from 'vitest';

import { formatDuree, formatNote } from '@/utils/format';

describe('format', () => {
  test('formatNote affiche une note sur une décimale', () => {
    expect(formatNote(7.253)).toBe('7.3');
  });

  test('formatDuree gère les heures et les valeurs manquantes', () => {
    expect(formatDuree(125)).toBe('2 h 5');
    expect(formatDuree(null)).toBe('Durée inconnue');
  });
});
