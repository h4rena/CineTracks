import { computed, ref, watch } from 'vue';
import type { ComputedRef, Ref } from 'vue';

import { ecrire, lire } from '@/services/stockage';
import type { Movie } from '@/types/movie';

export type StatutFilm = 'a_voir' | 'vu';

export interface EntreeBibliotheque {
  id: number;
  titre: string;
  affiche: string | null;
  note: number | null;
  favori: boolean;
  statut: StatutFilm;
  ajouteLe: string;
}

type FilmAjoutable = Pick<Movie, 'id' | 'title' | 'poster_path'>;

interface Bibliotheque {
  entrees: Ref<EntreeBibliotheque[]>;
  favoris: ComputedRef<EntreeBibliotheque[]>;
  aVoir: ComputedRef<EntreeBibliotheque[]>;
  vus: ComputedRef<EntreeBibliotheque[]>;
  estPresent: (id: number) => boolean;
  ajouter: (film: FilmAjoutable, statut?: StatutFilm) => void;
  retirer: (id: number) => void;
  definirStatut: (id: number, statut: StatutFilm) => void;
  noter: (id: number, note: number | null) => void;
  basculerFavori: (id: number) => void;
}

const CLE = 'cinetracks.bibliotheque';

const entrees = ref<EntreeBibliotheque[]>([]);

function estEntree(valeur: unknown): valeur is EntreeBibliotheque {
  if (typeof valeur !== 'object' || valeur === null) return false;
  const entree = valeur as Record<string, unknown>;
  return (
    typeof entree.id === 'number' &&
    typeof entree.titre === 'string' &&
    (entree.affiche === null || typeof entree.affiche === 'string') &&
    (entree.note === null || typeof entree.note === 'number') &&
    typeof entree.favori === 'boolean' &&
    (entree.statut === 'a_voir' || entree.statut === 'vu') &&
    typeof entree.ajouteLe === 'string'
  );
}

export async function restaurerBibliotheque(): Promise<void> {
  entrees.value = await lire<EntreeBibliotheque[]>(
    CLE,
    [],
    (valeur): valeur is EntreeBibliotheque[] => Array.isArray(valeur) && valeur.every(estEntree),
  );

  watch(
    entrees,
    (nouvellesEntrees) => {
      void ecrire(CLE, nouvellesEntrees);
    },
    { deep: true },
  );
}

export function useBibliotheque(): Bibliotheque {
  const favoris = computed(() => entrees.value.filter((entree) => entree.favori));
  const aVoir = computed(() => entrees.value.filter((entree) => entree.statut === 'a_voir'));
  const vus = computed(() => entrees.value.filter((entree) => entree.statut === 'vu'));

  function estPresent(id: number): boolean {
    return entrees.value.some((entree) => entree.id === id);
  }

  function ajouter(film: FilmAjoutable, statut: StatutFilm = 'a_voir'): void {
    if (estPresent(film.id)) return;

    entrees.value.push({
      id: film.id,
      titre: film.title,
      affiche: film.poster_path,
      note: null,
      favori: false,
      statut,
      ajouteLe: new Date().toISOString(),
    });
  }

  function retirer(id: number): void {
    entrees.value = entrees.value.filter((entree) => entree.id !== id);
  }

  function definirStatut(id: number, statut: StatutFilm): void {
    const entree = entrees.value.find((item) => item.id === id);
    if (entree) entree.statut = statut;
  }

  function noter(id: number, note: number | null): void {
    const entree = entrees.value.find((item) => item.id === id);
    if (entree) entree.note = note;
  }

  function basculerFavori(id: number): void {
    const entree = entrees.value.find((item) => item.id === id);
    if (entree) entree.favori = !entree.favori;
  }

  return {
    entrees,
    favoris,
    aVoir,
    vus,
    estPresent,
    ajouter,
    retirer,
    definirStatut,
    noter,
    basculerFavori,
  };
}
