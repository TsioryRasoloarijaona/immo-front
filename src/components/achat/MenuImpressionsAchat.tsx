import { Printer } from 'lucide-react';
import { ouvrirBlobDansOnglet } from '../../lib/api';
import { getImpressionsAchat, impressionAchatPdf } from '../../lib/apiAchat';
import { useToast } from '../../lib/toastContext';
import { errorMessage, useApi } from '../../lib/useApi';
import type { UUID } from '../../types';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu';

/** Icône « Imprimer » : liste les états proposés par le serveur ; liste vide ou erreur de chargement, rien à afficher. */
export default function MenuImpressionsAchat({ pieceId }: Readonly<{ pieceId: UUID }>) {
  const showToast = useToast();
  const { data, loading, error } = useApi(() => getImpressionsAchat(pieceId), [pieceId]);

  async function imprimer(code: string) {
    try {
      await ouvrirBlobDansOnglet(() => impressionAchatPdf(pieceId, code));
    } catch (err) {
      showToast({ texte: errorMessage(err), variante: 'erreur' });
    }
  }

  if (!loading && (error || !data || data.length === 0)) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="inline-grid size-6 place-items-center rounded-md text-foreground outline-none hover:bg-muted disabled:opacity-45"
        aria-label="Imprimer"
        title="Imprimer"
        disabled={loading}
      >
        <Printer aria-hidden className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {data?.map((i) => (
          <DropdownMenuItem key={i.code} onClick={() => void imprimer(i.code)}>
            {i.libelle}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
