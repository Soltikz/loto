import { LegalPage } from "@/components/LegalPage";
import { SITE } from "@/lib/site";

export const metadata = { title: "Politique de confidentialité" };

export default function ConfidentialitePage() {
  return (
    <LegalPage title="Politique de confidentialité" updated="22 décembre 2026">
      <section>
        <h2>Responsable du traitement</h2>
        <p>
          {SITE.publisher}, {SITE.publisherAddress} — contact : {SITE.contactEmail}.
        </p>
      </section>
      <section>
        <h2>Données collectées et finalités</h2>
        <ul>
          <li>
            <strong>Compte</strong> (pseudo, email, mot de passe chiffré) : permettre de publier des avis et des annonces.
            Votre email n&apos;est jamais affiché publiquement.
          </li>
          <li>
            <strong>Connexion avec Google</strong> (facultative) : nous recevons de Google uniquement votre nom, votre
            adresse email (vérifiée) et un identifiant de compte. Votre pseudo public est « Prénom + initiale du nom ».
            Nous n&apos;avons jamais accès à votre mot de passe Google.
          </li>
          <li>
            <strong>Avis et annonces</strong> : publiés avec votre pseudo, pour informer les autres joueurs.
          </li>
          <li>
            <strong>Position géographique</strong> : uniquement si vous l&apos;autorisez dans votre navigateur. Elle est
            arrondie à environ 1 km, conservée <em>sur votre appareil</em> dans le cookie <code>lotoavis_zone</code>{" "}
            (30 jours) et sert seulement à afficher les lotos proches. Elle n&apos;est pas enregistrée dans notre base de
            données. Pour afficher le nom de votre commune, cette position arrondie est transmise à l&apos;API Adresse de
            l&apos;État (data.gouv.fr).
          </li>
          <li>
            <strong>Signalements</strong> (avis ou annonces) : motif et compte de la personne qui signale, pour traiter
            les abus.
          </li>
        </ul>
      </section>
      <section>
        <h2>Cookies</h2>
        <p>
          Le site n&apos;utilise ni publicité ni mesure d&apos;audience. Il dépose uniquement des cookies nécessaires au
          service : session de connexion et zone géographique (<code>lotoavis_zone</code>). Le bouton « Toute la
          France » remplace votre position par la valeur « all ».
        </p>
      </section>
      <section>
        <h2>Durées de conservation</h2>
        <ul>
          <li>Compte et avis : tant que le compte existe. Vous pouvez modifier ou supprimer vos avis, et supprimer votre compte, depuis la page « Mon compte ».</li>
          <li>Liens de réinitialisation de mot de passe : 1 heure.</li>
          <li>Cookie de zone : 30 jours.</li>
        </ul>
      </section>
      <section>
        <h2>Vos droits</h2>
        <p>
          Vous disposez d&apos;un droit d&apos;accès, de rectification, d&apos;effacement, d&apos;opposition et de
          portabilité de vos données. Écrivez à {SITE.contactEmail}. Vous pouvez aussi saisir la CNIL (cnil.fr).
        </p>
      </section>
    </LegalPage>
  );
}
