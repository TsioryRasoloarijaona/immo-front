import type { PageDto, UUID } from '../types';
import type { AnomalieDto, CodeAnomalie, DecompteListItemDto, GraviteAnomalie } from '../types/projet';
import { DEFAULT_PAGE_SIZE } from './api';
import type { ApiState } from './useApi';
import { formatCurrency, formatNumber, formatPercent, pluriel, sansZerosFinaux } from './format';

/** `anomalies` vide ne veut dire « rien à signaler » que si `statut` vaut `connu`. */
export interface EtatAnomalies {
  statut: 'connu' | 'chargement' | 'indisponible';
  anomalies: AnomalieDto[];
}

/** `anomalies` : null tant que la réponse n'est pas là. */
export function etatAnomalies(anomalies: AnomalieDto[] | null, erreur: string | null): EtatAnomalies {
  if (erreur) return { statut: 'indisponible', anomalies: [] };
  if (!anomalies) return { statut: 'chargement', anomalies: [] };
  return { statut: 'connu', anomalies };
}

const QUANTITES: ReadonlySet<CodeAnomalie> = new Set(['QUANTITE_ANTERIEURE', 'QUANTITE_PERIODE', 'DEPASSEMENT_MARCHE', 'QUANTITE_NEGATIVE']);

export function nombreParGravite(anomalies: AnomalieDto[], gravite: GraviteAnomalie): number {
  return anomalies.filter((a) => a.gravite === gravite).length;
}

export function resumeAnomalies({ statut, anomalies }: EtatAnomalies): string {
  if (statut === 'chargement') return 'Contrôles en cours';
  if (statut === 'indisponible') return 'Contrôles indisponibles';
  const erreurs = nombreParGravite(anomalies, 'ERREUR');
  const aVerifier = nombreParGravite(anomalies, 'A_VERIFIER');
  const parties = [
    ...(erreurs > 0 ? [pluriel(erreurs, 'erreur')] : []),
    ...(aVerifier > 0 ? [`${pluriel(aVerifier, 'point')} à vérifier`] : []),
  ];
  return parties.join(', ') || 'Rien à signaler';
}

/** Assez pour tous les décomptes en une page (751 en base) ; plafond de taille de page du serveur. */
export const TOUS_LES_DECOMPTES = 2000;

/**
 * Lignes et pagination à afficher. Sans gravité cochée : la page du serveur. Avec : `liste` porte tous les décomptes,
 * filtrés et paginés ici. « Écart » s'applique aux lignes chargées.
 */
export function pageDecomptes(
  liste: ApiState<PageDto<DecompteListItemDto>>,
  filtre: Readonly<{
    ecartSeulement: boolean;
    gravites: string[];
    page: number;
    connues: Map<UUID, AnomalieDto[]> | null;
    erreurControles: string | null;
  }>,
): { etat: ApiState<PageDto<DecompteListItemDto>>; rows: DecompteListItemDto[] } {
  const parGravite = filtre.gravites.length > 0;
  // useApi garde l'ancienne réponse en cochant ou décochant : sa taille de page dit de quel mode elle vient.
  const taille = parGravite ? TOUS_LES_DECOMPTES : DEFAULT_PAGE_SIZE;
  const data = liste.data?.size === taille ? liste.data : null;
  const error = liste.error ?? (parGravite && filtre.erreurControles ? `Contrôles indisponibles : ${filtre.erreurControles}` : null);
  const incomplet = parGravite && (liste.loading || !filtre.connues);
  if (error || !data || incomplet) return { etat: { ...liste, data: null, error, loading: !error }, rows: [] };
  const chargees = data.content.filter((d) => !filtre.ecartSeulement || d.ecartSignificatif);
  if (!parGravite) return { etat: { ...liste, data }, rows: chargees };
  const gardees = chargees.filter((d) => filtre.connues?.get(d.id)?.some((a) => filtre.gravites.includes(a.gravite)));
  const debut = filtre.page * DEFAULT_PAGE_SIZE;
  const totalPages = Math.ceil(gardees.length / DEFAULT_PAGE_SIZE);
  return {
    etat: { ...liste, data: { ...data, page: filtre.page, totalElements: gardees.length, totalPages } },
    rows: gardees.slice(debut, debut + DEFAULT_PAGE_SIZE),
  };
}

/** Cases du filtre « Anomalies », avec le nombre de décomptes concernés dès qu'il est connu. */
export function itemsGravite(connues: Map<UUID, AnomalieDto[]> | null): { value: GraviteAnomalie; label: string; compte?: number }[] {
  const compte = (gravite: GraviteAnomalie) =>
    connues ? [...connues.values()].filter((as) => as.some((a) => a.gravite === gravite)).length : undefined;
  return [
    { value: 'ERREUR', label: 'Erreurs', compte: compte('ERREUR') },
    { value: 'A_VERIFIER', label: 'À vérifier', compte: compte('A_VERIFIER') },
  ];
}

/** L'API ne donne pas l'unité : quantité selon le code, taux (ratio) selon le libellé, montant sinon. */
export function formatValeurAnomalie(a: AnomalieDto, valeur: number): string {
  if (QUANTITES.has(a.code)) return sansZerosFinaux(formatNumber(valeur, 3));
  if (a.libelle.startsWith('Taux')) return formatPercent(valeur, 3);
  return formatCurrency(valeur);
}
