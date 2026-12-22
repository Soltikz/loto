import { LegalPage } from "@/components/LegalPage";
import { AUTO_HIDE_THRESHOLD } from "@/lib/moderation";
import { SITE } from "@/lib/site";

export const metadata = { title: "Charte des avis" };

/** Transparence sur la collecte, le contrôle et l'affichage des avis. */
export default function CharteDesAvisPage() {
  return (
    <LegalPage title="Charte des avis" updated="22 décembre 2026">
      <section>
        <h2>Qui peut publier un avis ?</h2>
        <p>
          Toute personne inscrite ayant participé au loto qu&apos;elle évalue. Un compte ne peut publier qu&apos;un seul
          avis par organisateur et par date de loto. Les avis ne sont ni rémunérés ni sollicités contre une contrepartie.
        </p>
      </section>
      <section>
        <h2>Les avis sont-ils contrôlés ?</h2>
        <p>
          Les avis sont publiés immédiatement, <strong>sans vérification préalable</strong> de la participation au loto.
          Ils sont modérés après publication : tout utilisateur connecté peut signaler un avis. Un avis signalé par{" "}
          {AUTO_HIDE_THRESHOLD} personnes différentes est masqué en attendant l&apos;examen d&apos;un modérateur.
        </p>
      </section>
      <section>
        <h2>Motifs de refus ou de suppression</h2>
        <ul>
          <li>propos injurieux, haineux, discriminatoires ou menaçants ;</li>
          <li>accusations graves non étayées visant des personnes nommément ;</li>
          <li>données personnelles (nom d&apos;un bénévole, téléphone…) ;</li>
          <li>avis sans rapport avec le loto, publicité, faux avis ou avis rédigé par l&apos;organisateur lui-même ;</li>
          <li>conflit d&apos;intérêts (avis sur sa propre association ou sur un concurrent direct).</li>
        </ul>
      </section>
      <section>
        <h2>Classement et note</h2>
        <p>
          Les avis sont affichés du plus récent au plus ancien, sans tri par note. La note d&apos;un organisateur est la
          moyenne de ses avis visibles (chacun étant la moyenne de 5 critères). Le badge « Organisateur Validé » est
          attribué automatiquement à partir de 4/5 de moyenne et 3 avis ; l&apos;alerte « Prudence » en dessous de
          2,5/5 (avec au moins 3 avis également).
        </p>
      </section>
      <section>
        <h2>Droit de réponse des organisateurs</h2>
        <p>
          Une association peut demander la correction d&apos;une information erronée, signaler un avis ou exercer un
          droit de réponse en écrivant à {SITE.contactEmail}, en précisant la fiche concernée.
        </p>
      </section>
      <section>
        <h2>Durée de publication</h2>
        <p>Les avis restent publiés tant que leur auteur ne les supprime pas et qu&apos;ils respectent cette charte.</p>
      </section>
    </LegalPage>
  );
}
