import { Printer } from 'lucide-react';
import { ouvrirBlobDansOnglet } from '../../lib/api';
import { useToast } from '../../lib/toastContext';
import { errorMessage, useApi } from '../../lib/useApi';
import type { UUID } from '../../types';
import type { ImpressionDisponibleDto } from '../../types/achat';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu';

/** Icône « Imprimer » : liste les états proposés par le serveur ; liste vide ou erreur de chargement, rien à afficher. */
export default function MenuImpressionsAchat({ pieceId, charger, imprimerPdf }: Readonly<{
  pieceId: UUID;
  charger: (id: UUID) => Promise<ImpressionDisponibleDto[]>;
  imprimerPdf: (id: UUID, code: string) => Promise<Blob>;
}>) {
  const showToast = useToast();
  const { data, loading, error } = useApi(() => charger(pieceId), [pieceId]);

  async function imprimer(code: string) {
    try {
      await ouvrirBlobDansOnglet(() => imprimerPdf(pieceId, code));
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
      <DropdownMenuContent align="start" className="min-w-56">
        {data?.map((i) => (
          <DropdownMenuItem key={i.code} className="whitespace-nowrap" onClick={() => void imprimer(i.code)}>
            {i.libelle}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
