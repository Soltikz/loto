import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { SITE } from "@/lib/site";

export const metadata = { title: "Mentions légales" };

export default function MentionsLegalesPage() {
  return (
    <LegalPage title="Mentions légales" updated="30 novembre 2026">
      <section>
        <h2>Éditeur du site</h2>
        <p>
          {SITE.name} est édité par {SITE.publisher}, {SITE.publisherAddress}.
          <br />
          Directeur ou directrice de la publication : {SITE.publicationDirector}.
          <br />
          Contact : {SITE.contactEmail}
        </p>
      </section>
      <section>
        <h2>Hébergement</h2>
        <p>{SITE.host}</p>
      </section>
      <section>
        <h2>Contenus publiés par les utilisateurs</h2>
        <p>
          Les avis et annonces sont rédigés par les joueurs, sous leur responsabilité. {SITE.name} n&apos;en vérifie pas
          l&apos;exactitude avant publication mais les modère après signalement, selon la{" "}
          <Link href="/charte-des-avis">charte des avis</Link>. Pour signaler un contenu illicite, utilisez le bouton
          « Signaler » sous l&apos;avis ou écrivez à {SITE.contactEmail}.
        </p>
      </section>
      <section>
        <h2>Sources des données</h2>
        <ul>
          <li>
            Annonces de lotos importées de <strong>DATAtourisme</strong> (Licence Ouverte Etalab) et d&apos;
            <strong>OpenAgenda</strong> (licence indiquée sur chaque annonce). La source de chaque loto importé est
            mentionnée sur sa fiche.
          </li>
          <li>Géocodage : API Adresse (Base Adresse Nationale, data.gouv.fr).</li>
          <li>Fonds de carte : © les contributeurs d&apos;OpenStreetMap (ODbL).</li>
        </ul>
      </section>
      <section>
        <h2>Données personnelles</h2>
        <p>
          Voir la <Link href="/confidentialite">politique de confidentialité</Link>.
        </p>
      </section>
    </LegalPage>
  );
}
