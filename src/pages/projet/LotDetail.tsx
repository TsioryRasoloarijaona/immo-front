import { useState } from 'react';
import { ListTodo } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import MenuImpressionsAchat from '../../components/achat/MenuImpressionsAchat';
import BarreIcones from '../../components/BarreIcones';
import PageShell from '../../components/PageShell';
import PlanificationProjet from '../../components/projet/planification/PlanificationProjet';
import { Button } from '../../components/ui/button';
import BarreFicheLot from '../../components/projet/BarreFicheLot';
import ModaleCreationLot from '../../components/projet/ModaleCreationLot';
import ModaleTransitionLot from '../../components/projet/ModaleTransitionLot';
import BarreSousFenetresLot from '../../components/projet/sousfenetres/BarreSousFenetresLot';
import ModaleSousFenetreLot from '../../components/projet/sousfenetres/ModaleSousFenetreLot';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { ApiError } from '../../lib/api';
import { getImpressionsLot, getLot, impressionLotPdf, modifierLot } from '../../lib/apiProjet';
import { MESSAGE_SANS_DROIT } from '../../lib/genresLot';
import { useChampsLot } from '../../lib/saisieLot';
import type { SousFenetre } from '../../lib/sousFenetresLot';
import type { LotDetailDto } from '../../types/projet';
import { EtatFiche } from './commun';
import EnteteLot from './fiche-lot/EnteteLot';
import OngletAutres from './fiche-lot/OngletAutres';
import OngletDates from './fiche-lot/OngletDates';
import OngletDemandesAchat from './fiche-lot/OngletDemandesAchat';
import OngletGeneral from './fiche-lot/OngletGeneral';
import OngletOptions from './fiche-lot/OngletOptions';
import OngletReclamations from './fiche-lot/OngletReclamations';
import OngletResiliation from './fiche-lot/OngletResiliation';
import OngletRetenues from './fiche-lot/OngletRetenues';
import OngletSuivi from './fiche-lot/OngletSuivi';
import { useSuiviLot } from './fiche-lot/useSuiviLot';
import { useFiche, useReferentielsProjet } from './hooks';
import { OngletBordereau, OngletDecomptes, OngletFactures, OngletReglements } from './OngletsLot';

const MESSAGE_LECTURE_SEULE = 'Ce lot est en lecture seule dans son statut actuel.';
const REPLI_ENREGISTREMENT = "L'enregistrement a échoué.";
// Défilement propre aux grilles du bas : sans lui, une grille large élargit toute la page.
const CADRE_GRILLE = 'max-h-[60vh] min-w-0 overflow-auto rounded-xl border border-border bg-card';

function messageErreur(err: unknown, repli: string): string {
  return err instanceof Error ? err.message : repli;
}

function FicheLot({ lotInitial }: Readonly<{ lotInitial: LotDetailDto }>) {
  const navigate = useNavigate();
  const referentiels = useReferentielsProjet();
  const [lot, setLot] = useState(lotInitial);
  const { champs, maj, corps, modifie, reinitialiser } = useChampsLot(lot);
  const [enCours, setEnCours] = useState(false);
  const [lectureSeule, setLectureSeule] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [transition, setTransition] = useState(false);
  const [copie, setCopie] = useState(false);
  const [sousFenetre, setSousFenetre] = useState<SousFenetre | null>(null);
  const [suiviDemande, setSuiviDemande] = useState(false);
  const [tachesOuvertes, setTachesOuvertes] = useState(false);
  const suivi = useSuiviLot(lot.id, suiviDemande);

  function adopter(nouveau: LotDetailDto) {
    setLot(nouveau);
    reinitialiser(nouveau);
    setEnCours(false);
    setLectureSeule(false);
  }

  function echec(err: unknown, repli: string) {
    setEnCours(false);
    if (err instanceof ApiError && err.status === 404) void navigate('/projet/lots');
    else if (err instanceof ApiError && err.status === 403) setMessage(MESSAGE_SANS_DROIT);
    else if (err instanceof ApiError && err.status === 409 && repli === REPLI_ENREGISTREMENT) {
      setLectureSeule(true);
      setMessage(MESSAGE_LECTURE_SEULE);
    } else setMessage(messageErreur(err, repli));
  }

  function lancer(action: Promise<LotDetailDto>, repli: string, apres: (l: LotDetailDto) => void) {
    setEnCours(true);
    setMessage(null);
    action.then(apres).catch((err: unknown) => echec(err, repli));
  }

  const recharger = () => lancer(getLot(lot.id), 'Le rechargement a échoué.', adopter);
  const enregistrer = () => lancer(modifierLot(lot.id, corps), REPLI_ENREGISTREMENT, adopter);
  const onglet = { champs, maj, lectureSeule };

  return (
    <PageShell
      title={`Lot ${lot.code ?? ''}`}
      crumbs={[{ label: 'Lots', to: '/projet/lots' }, { label: lot.code ?? '…' }]}
    >
      <BarreFicheLot
        modifie={modifie && champs.description !== null}
        enCours={enCours}
        lectureSeule={lectureSeule}
        onEnregistrer={enregistrer}
        onAnnuler={recharger}
        onCopier={() => setCopie(true)}
        onRafraichir={recharger}
        onTransition={() => setTransition(true)}
      />
      {message && <p role="alert" className="px-4 pt-2 text-body text-destructive md:px-7">{message}</p>}
      <div className="flex flex-col gap-3 p-4 md:px-7">
        <div className="flex items-center gap-1">
          <BarreSousFenetresLot onOuvrir={setSousFenetre} />
          <MenuImpressionsAchat pieceId={lot.id} charger={getImpressionsLot} imprimerPdf={impressionLotPdf} />
          {lot.projetId && (
            <BarreIcones className="flex items-center gap-1">
              <Button type="button" variant="ghost" size="sm" onClick={() => setTachesOuvertes(true)}><ListTodo /> Tâches</Button>
            </BarreIcones>
          )}
        </div>
        {tachesOuvertes && lot.projetId && <PlanificationProjet projetId={lot.projetId} lotId={lot.id} onClose={() => setTachesOuvertes(false)} />}
        <EnteteLot lot={lot} referentiels={referentiels.data} {...onglet} />
        <Tabs defaultValue="general" onValueChange={(v) => v === 'suivi' || v === 'retenues' ? setSuiviDemande(true) : undefined}>
          <TabsList>
            <TabsTrigger value="general">Général</TabsTrigger>
            <TabsTrigger value="demandes">Demande interne d'achat</TabsTrigger>
            <TabsTrigger value="suivi">Suivi</TabsTrigger>
            <TabsTrigger value="retenues">Retenues</TabsTrigger>
            <TabsTrigger value="dates">Dates</TabsTrigger>
            <TabsTrigger value="options">Options</TabsTrigger>
            <TabsTrigger value="resiliation">Résiliation</TabsTrigger>
            <TabsTrigger value="reclamations">Réclamations</TabsTrigger>
            <TabsTrigger value="autres">Autres</TabsTrigger>
          </TabsList>
          <TabsContent value="general"><OngletGeneral lot={lot} {...onglet} /></TabsContent>
          <TabsContent value="demandes"><OngletDemandesAchat lotId={lot.id} peutAjouter={lot.peutAjouterDia} /></TabsContent>
          <TabsContent value="suivi"><EtatFiche etat={suivi}>{(s) => <OngletSuivi suivi={s} />}</EtatFiche></TabsContent>
          <TabsContent value="retenues"><EtatFiche etat={suivi}>{(s) => <OngletRetenues suivi={s} />}</EtatFiche></TabsContent>
          <TabsContent value="dates"><OngletDates {...onglet} /></TabsContent>
          <TabsContent value="options"><OngletOptions lot={lot} {...onglet} /></TabsContent>
          <TabsContent value="resiliation"><OngletResiliation {...onglet} /></TabsContent>
          <TabsContent value="reclamations"><OngletReclamations /></TabsContent>
          <TabsContent value="autres"><OngletAutres {...onglet} /></TabsContent>
        </Tabs>
        <Tabs defaultValue="decomptes">
          <TabsList>
            <TabsTrigger value="decomptes">Décomptes</TabsTrigger>
            <TabsTrigger value="factures">Factures</TabsTrigger>
            <TabsTrigger value="reglements">Règlements</TabsTrigger>
            <TabsTrigger value="bordereau">Bordereau</TabsTrigger>
          </TabsList>
          <TabsContent value="decomptes" className={CADRE_GRILLE}><OngletDecomptes lotId={lot.id} /></TabsContent>
          <TabsContent value="factures" className={CADRE_GRILLE}><OngletFactures lotId={lot.id} /></TabsContent>
          <TabsContent value="reglements" className={CADRE_GRILLE}><OngletReglements lotId={lot.id} /></TabsContent>
          <TabsContent value="bordereau" className={CADRE_GRILLE}><OngletBordereau lotId={lot.id} /></TabsContent>
        </Tabs>
      </div>
      {sousFenetre && <ModaleSousFenetreLot sousFenetre={sousFenetre} lotId={lot.id} description={lot.description} onFermer={() => setSousFenetre(null)} />}
      {copie && (
        <ModaleCreationLot
          source={lot}
          referentiels={referentiels.data ?? null}
          projetsVisibles={[]}
          onAnnuler={() => setCopie(false)}
          onCree={(nouveau) => void navigate(`/projet/lots/${nouveau.id}`)}
          onSansDroit={() => {
            setCopie(false);
            setMessage(MESSAGE_SANS_DROIT);
          }}
        />
      )}
      {transition && (
        <ModaleTransitionLot
          lot={lot}
          onAnnuler={() => setTransition(false)}
          onFait={() => {
            setTransition(false);
            recharger();
          }}
          onSansDroit={() => {
            setTransition(false);
            setMessage(MESSAGE_SANS_DROIT);
          }}
          onIntrouvable={() => void navigate('/projet/lots')}
        />
      )}
    </PageShell>
  );
}

export default function LotDetail() {
  const { id = '' } = useParams();
  const etat = useFiche(() => getLot(id), id);
  return <EtatFiche key={id} etat={etat}>{(l) => <FicheLot key={l.id} lotInitial={l} />}</EtatFiche>;
}
