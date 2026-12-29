import type { KeyboardEvent, SyntheticEvent } from 'react';
import { Badge } from '../ui';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { formatValeurAnomalie, nombreParGravite, resumeAnomalies, type EtatAnomalies } from '../../lib/anomaliesDecompte';
import { formatCurrency, formatNumber } from '../../lib/format';
import type { AnomalieDto } from '../../types/projet';

function valeurs(a: AnomalieDto): string[] {
  return [
    ...(a.attendu === null ? [] : [`Attendu : ${formatValeurAnomalie(a, a.attendu)}`]),
    ...(a.enregistre === null ? [] : [`Enregistré : ${formatValeurAnomalie(a, a.enregistre)}`]),
    ...(a.ecart === null ? [] : [`Écart : ${formatValeurAnomalie(a, a.ecart)}`]),
    ...(a.impactHT === null ? [] : [`Impact HT : ${formatCurrency(a.impactHT)}`]),
  ];
}

export function ListeAnomalies({ anomalies }: Readonly<{ anomalies: AnomalieDto[] }>) {
  return (
    <ul className="divide-y divide-border text-body">
      {anomalies.map((a, i) => (
        <li key={`${a.code}-${a.ligneId ?? ''}-${i}`} className="flex flex-col gap-0.5 py-2 first:pt-0 last:pb-0">
          <span className="flex items-start gap-2">
            <Badge tone={a.gravite === 'ERREUR' ? 'warning' : 'amber'} className="shrink-0">
              {a.gravite === 'ERREUR' ? 'Erreur' : 'À vérifier'}
            </Badge>
            <span className="font-medium">{a.libelle}</span>
          </span>
          {a.ligneDesignation && <span className="line-clamp-2 text-muted-foreground" title={a.ligneDesignation}>Ligne : {a.ligneDesignation}</span>}
          <span className="flex flex-wrap gap-x-3 tabular-nums">
            {valeurs(a).map((v) => (
              <span key={v} className="whitespace-nowrap">{v}</span>
            ))}
          </span>
        </li>
      ))}
    </ul>
  );
}

// Dans une grille, clic et Entrée remonteraient à la ligne (même depuis le portail) et ouvriraient la fiche.
const retenirClic = (e: SyntheticEvent) => e.stopPropagation();
// Entrée seulement : arrêter Échap empêcherait la bulle de se fermer.
const retenirEntree = (e: KeyboardEvent) => {
  if (e.key === 'Enter') e.stopPropagation();
};

/** Compteurs par gravité ; un clic ouvre le détail. */
export default function PastilleAnomalies({ etat }: Readonly<{ etat: EtatAnomalies }>) {
  const resume = resumeAnomalies(etat);
  const { statut, anomalies } = etat;
  if (statut === 'chargement') return <span className="text-muted-foreground" title={resume}>…</span>;
  if (statut === 'indisponible') return <span className="text-muted-foreground" title={resume}>indisponible</span>;
  if (anomalies.length === 0) return <span className="text-muted-foreground" title={resume}>—</span>;
  const erreurs = nombreParGravite(anomalies, 'ERREUR');
  const aVerifier = nombreParGravite(anomalies, 'A_VERIFIER');
  return (
    <Popover>
      <PopoverTrigger className="inline-flex cursor-pointer items-center gap-1 align-middle" aria-label={`${resume} : voir le détail`} title={resume} onClick={retenirClic} onKeyDown={retenirEntree}>
        {erreurs > 0 && <Badge tone="warning">{formatNumber(erreurs)}</Badge>}
        {aVerifier > 0 && <Badge tone="amber">{formatNumber(aVerifier)}</Badge>}
      </PopoverTrigger>
      <PopoverContent align="start" className="max-h-96 w-104 overflow-auto whitespace-normal" onClick={retenirClic} onKeyDown={retenirEntree}>
        <div className="flex flex-col gap-2">
          <p className="text-body font-semibold">{resume}</p>
          <ListeAnomalies anomalies={anomalies} />
        </div>
      </PopoverContent>
    </Popover>
  );
}
