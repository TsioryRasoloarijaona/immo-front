import { useCallback } from 'react';
import { ApiError } from '../../lib/api';
import { etatAnomalies, TOUS_LES_DECOMPTES } from '../../lib/anomaliesDecompte';
import { getControlesDecomptes, getReferentielsProjet } from '../../lib/apiProjet';
import { useApi } from '../../lib/useApi';
import type { ItemFiltre } from '../../components/liste/BoiteFiltre';
import type { UUID } from '../../types';
import type { FiltresDecomptes, ReferentielsProjetDto } from '../../types/projet';

/** Une fiche inconnue ou hors périmètre répond 404 : `data` reste nul, sans erreur. */
export function useFiche<T>(charger: () => Promise<T>, id: string) {
  return useApi<T | null>(
    () =>
      charger().catch((e: unknown) => {
        if (e instanceof ApiError && e.status === 404) return null;
        throw e;
      }),
    [id],
  );
}

export function useReferentielsProjet() {
  return useApi<ReferentielsProjetDto>(getReferentielsProjet, [], 'projet-referentiels');
}

/** Contrôles de tous les décomptes du filtre, chargés à part de la liste (environ 2 s). */
export function useAnomaliesDecomptes(filtres: FiltresDecomptes, cle: string, listeEnCours: boolean) {
  const controles = useApi(
    async () => {
      const { page } = await getControlesDecomptes(filtres, 0, TOUS_LES_DECOMPTES);
      return { cle, parDecompte: new Map(page.content.map((c) => [c.decompteId, c.anomalies])) };
    },
    [cle],
    'projet-decomptes-controles',
  );
  const { data, error, loading } = controles;
  // useApi garde la réponse du filtre précédent : un décompte absent y passerait pour « rien à signaler ».
  const connues = !error && data?.cle === cle ? data.parDecompte : null;
  // Même raison pendant une relecture : lignes et contrôles peuvent dater de deux moments différents.
  const stable = !loading && !listeEnCours;
  const anomaliesDe = useCallback(
    (id: UUID) => etatAnomalies(connues?.get(id) ?? (connues && stable ? [] : null), error),
    [connues, error, stable],
  );
  return { connues, erreur: error, anomaliesDe };
}

export function fournisseursItems(ref: ReferentielsProjetDto | null | undefined): ItemFiltre[] {
  return (ref?.fournisseurs ?? []).map((f) => ({ value: f.id, label: libelleReferentiel(f) }));
}

export function libelleReferentiel(e: { code: string | null; description: string | null }): string {
  return e.description ?? e.code ?? '—';
}
