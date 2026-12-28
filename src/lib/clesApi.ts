import type { PorteeCleApi } from '../types';

export const PORTEES_CLE_API: { code: PorteeCleApi; libelle: string; description: string }[] = [
  {
    code: 'PRE_PROSPECTIONS_ECRIRE',
    libelle: 'Pré-prospections — écrire',
    description: 'Créer des pré-prospections (POST /api/pre-prospections). Ce que n8n fait pour chaque lead reçu.',
  },
  {
    code: 'PRE_PROSPECTIONS_LIRE',
    libelle: 'Pré-prospections — lire',
    description: 'Lister et consulter les pré-prospections.',
  },
  {
    code: 'REFERENTIELS_LIRE',
    libelle: 'Référentiels — lire',
    description: 'Lire les référentiels (tranches, origines, étapes…) pour trouver les ids à envoyer.',
  },
  {
    code: 'DECOMPTES_LIRE',
    libelle: 'Décomptes — lire',
    description: 'Lire et contrôler les décomptes et leurs lots, sur les projets habilités du compte.',
  },
  {
    code: 'DECOMPTES_ECRIRE',
    libelle: 'Décomptes — écrire',
    description: 'Créer, modifier et recalculer un décompte. Ne permet ni de supprimer, ni de facturer.',
  },
];

export const PORTEES_N8N: PorteeCleApi[] = ['PRE_PROSPECTIONS_ECRIRE', 'REFERENTIELS_LIRE'];

/** Un code inconnu du front (portée ajoutée côté serveur) s'affiche brut. */
export function libellePortee(code: string): string {
  return PORTEES_CLE_API.find((p) => p.code === code)?.libelle ?? code;
}
