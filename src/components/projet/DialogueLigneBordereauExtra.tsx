import { useState } from 'react';
import { getBordereauLot } from '../../lib/apiProjet';
import { errorMessage, useApi } from '../../lib/useApi';
import type { UUID } from '../../types';
import type { LigneBordereauDto } from '../../types/projet';
import { ErrorState, LoadingState } from '../ui';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';

/** Choix d'une seule ligne du bordereau définitif du lot pour créer un travail supplémentaire. */
export default function DialogueLigneBordereauExtra({
  lotId,
  onChoisir,
  onFermer,
}: Readonly<{ lotId: UUID; onChoisir: (ligne: LigneBordereauDto) => void; onFermer: () => void }>) {
  const bordereau = useApi(() => getBordereauLot(lotId), [lotId]);
  const [choix, setChoix] = useState<string | null>(null);
  const lignes = bordereau.data?.lignes ?? [];
  const choisie = lignes.find((l) => l.id === choix);

  function valider(ligne: LigneBordereauDto) {
    onChoisir(ligne);
    onFermer();
  }

  return (
    <Dialog open onOpenChange={(ouvert) => !ouvert && onFermer()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ajouter basée sur le BDP</DialogTitle>
          <DialogDescription>Le serveur recopie le prix, le code, la désignation, la TVA, l’unité, les notes et la catégorie de la ligne choisie.</DialogDescription>
        </DialogHeader>
        {bordereau.error && <ErrorState message={errorMessage(bordereau.error)} />}
        {!bordereau.error && !bordereau.data && <LoadingState />}
        {!bordereau.error && bordereau.data && (
          <div className="flex flex-col gap-2 rounded-md border p-2">
            {lignes.length === 0 ? (
              <p className="text-body text-muted-foreground">Aucune ligne dans le bordereau définitif de ce lot.</p>
            ) : (
              <ul className="max-h-48 overflow-auto text-body">
                {lignes.map((l) => (
                  <li key={l.id}>
                    <label className="flex cursor-pointer items-center gap-2 px-1 py-0.5 hover:bg-muted" onDoubleClick={() => valider(l)}>
                      <input type="radio" name="ligne-bdp" checked={choix === l.id} onChange={() => setChoix(l.id)} />
                      <span className="w-24 shrink-0 text-muted-foreground">{l.code ?? ''}</span>
                      <span>{l.designation ?? ''}</span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex gap-2">
              <Button type="button" size="sm" disabled={!choisie} onClick={() => choisie && valider(choisie)}>
                Choisir
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={onFermer}>
                Fermer
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
