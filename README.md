# LotoAvis — Agenda des lotos & avis sur les organisateurs

Plateforme communautaire : repérer les prochains lotos près de chez soi, consulter la réputation des organisateurs, noter les lotos auxquels on a participé.

**Stack** : Next.js 15 (App Router, TypeScript) · Tailwind CSS v4 · lucide-react · Prisma 6 + PostgreSQL · Auth.js v5 (email + mot de passe) · Leaflet / react-leaflet + OpenStreetMap · géocodage [API Adresse](https://api-adresse.data.gouv.fr) (repli automatique sur la Géoplateforme IGN).

## Démarrage

```bash
npm install          # génère aussi le client Prisma
cp .env.example .env # puis : npx auth secret (clé des sessions)
npm run db:setup     # crée les tables (DATABASE_URL = votre base PostgreSQL)
npm run import       # récupère les vrais lotos (DATAtourisme + OpenAgenda)
npm run dev          # http://localhost:3000
npm test             # vérifie les règles principales
```

La base ne contient que des données réelles : les lotos importés et les contributions des joueurs inscrits.

| Script | Rôle |
| --- | --- |
| `npm run import` | Importe / met à jour les lotos depuis les sources ouvertes |
| `npm run db:studio` | Interface Prisma Studio pour explorer la base |
| `npm run db:demo` | Jeu de données **fictif** pour développer sur une base vide (refuse de s'exécuter s'il y a des données réelles) |
| `npm run typecheck` | Vérification TypeScript |
| `npm test` | Tests automatiques des règles principales |
| `powershell -ExecutionPolicy Bypass -File scripts\planifier-import.ps1` | Planifie l'import chaque jour à 6 h (Windows). `-Supprimer` pour l'annuler |
| `npx tsx --env-file=.env scripts/fix-organizer-names.ts [--dry-run]` | Réapplique les règles de nommage aux organisateurs déjà en base |

> En production, régénérez `AUTH_SECRET` (`npx auth secret`).

## Mise en ligne sur Vercel

1. **Base** : créer une base PostgreSQL sur [neon.tech](https://neon.tech) (offre gratuite, région Europe). Noter les deux adresses : « pooled » et directe.
2. **Données** : dans `.env`, renseigner `DATABASE_URL` (pooled) et `DATABASE_URL_UNPOOLED` (directe), puis :
   ```bash
   npm run db:setup
   npm run db:transfert -- prisma/dev.db   # copie l'ancienne base SQLite
   ```
3. **Vercel** : « Add New > Project », importer le dépôt GitHub. Variables d'environnement (cocher « Production » seulement) :
   `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `AUTH_SECRET` (`npx auth secret`), `AUTH_URL` (adresse du site), `ADMIN_EMAILS`,
   `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, et les mentions légales `NEXT_PUBLIC_*`.
   La commande `vercel-build` applique les migrations puis construit le site.
4. **Import quotidien** : dans GitHub, ajouter les secrets `DATABASE_URL`, `DATABASE_URL_UNPOOLED` et `OPENAGENDA_KEY`
   (Settings > Secrets and variables > Actions), puis lancer une fois « Import des lotos » dans l'onglet Actions.

## Réglages (.env)

Voir `.env.example`. Les principaux :

| Variable | Rôle |
| --- | --- |
| `ADMIN_EMAILS` | Emails des administrateurs (accès à `/admin/moderation`). Le rôle est appliqué à l'inscription ou à la prochaine connexion. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | Envoi des emails via Brevo (ou tout SMTP). Tester avec `npm run mail:test -- votre@adresse.fr`. Sans SMTP, le lien s’affiche dans la console du serveur. |
| `AUTH_URL` | Adresse publique du site (liens des emails, sitemap). |
| `NEXT_PUBLIC_EDITEUR_*`, `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_HEBERGEUR`… | Mentions légales. Tant qu'elles sont vides, les pages légales affichent « [À COMPLÉTER] ». |
| `NEXT_PUBLIC_MAP_TILES_URL` | Fournisseur de fonds de carte en production (les tuiles OpenStreetMap sont réservées à un usage modéré). |

## Modération et comptes

- **Confirmation de l'email par code** : dès l'inscription, un code à 6 chiffres est envoyé (valable 15 min, 5 essais max, stocké sous forme d'empreinte HMAC) et l'utilisateur arrive sur `/confirmer-email`. On peut naviguer sans confirmer, mais publier un avis, annoncer un loto, signaler ou rattacher un organisateur exige un email confirmé. Nouveau code : 3 envois / heure. Réinitialiser son mot de passe confirme aussi l'adresse.
- **Mot de passe** : 8 caractères minimum dont au moins un caractère spécial (règle vérifiée en direct dans le formulaire et côté serveur).
- **Connexion avec Google** (facultative, si `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` sont renseignés) : bouton « Continuer avec Google » sur la connexion et l'inscription. Premier passage = compte créé, email déjà confirmé (pas de code), pseudo « Prénom N. ». Si l'email existe déjà, le compte est relié à Google. Un compte créé via Google n'a pas de mot de passe (il peut en définir un via « mot de passe oublié »).
- **Un avis par joueur, par organisateur et par date de loto** (contrainte en base). Chacun peut supprimer ses propres avis.
- **Signalement** : bouton « Signaler » sous chaque avis (connexion requise). À 3 signalements de personnes différentes, l'avis est masqué automatiquement et ne compte plus dans la note, en attendant la décision d'un administrateur sur `/admin/moderation` (réafficher, masquer, supprimer).
- **Lotos importés sans organisateur** : tout joueur connecté peut indiquer l'organisateur depuis la fiche du loto (sans écraser une information existante).
- **Sécurité des comptes** : 8 essais de mot de passe par email toutes les 15 min, limites par adresse IP sur la connexion, l'inscription et la réinitialisation, limites de publication (10 avis / 10 annonces par heure). Mot de passe oublié : lien à usage unique valable 1 h (seule l'empreinte du jeton est stockée). Les compteurs sont stockés en base, donc communs à toutes les instances.
- **Pages légales** : `/mentions-legales`, `/confidentialite`, `/charte-des-avis` (transparence sur la collecte et le contrôle des avis), liées dans le pied de page. À faire relire avant une mise en ligne publique.
- **Référencement** : `robots.txt`, `sitemap.xml` (lotos à venir + organisateurs), descriptions par page, vrais codes 404.

- **Avis par loto** : la fiche d'un loto affiche les avis qui s'y rapportent ; `/lotos/passes` liste les lotos des 60 derniers jours à noter.
- **Mon compte** (`/compte`) : pseudo, modification des avis, suppression du compte.
- **Annonces** : l'auteur modifie ou supprime son loto ; tout joueur confirmé peut le signaler (masqué à 3 signalements). Un loto importé est masqué plutôt que supprimé.
- **Droit de réponse** : un administrateur publie sous un avis la réponse transmise par l'organisateur.

- **Application** : le site peut être ajouté à l'écran d'accueil d'un téléphone (`manifest.ts`, icône « 90 »).

## Import des lotos (sources ouvertes)

```bash
npm run import                          # OpenAgenda + DATAtourisme
npm run import -- datatourisme          # une seule source
npm run import -- openagenda --dry-run  # simulation : affiche ce qui serait importé, n'écrit rien
npm run import -- openagenda --rediscover  # force la redécouverte des agendas
```

| Source | Accès | Licence |
| --- | --- | --- |
| **DATAtourisme** | Aucun compte requis : export public quotidien de [data.gouv.fr](https://www.data.gouv.fr/datasets/donnees-touristiques-de-la-base-datatourisme). Facultatif : `DATATOURISME_FEED_URL` = URL de téléchargement d'un flux JSON-LD créé sur diffuseur.datatourisme.fr | Licence Ouverte Etalab |
| **OpenAgenda** | `OPENAGENDA_KEY` = clé **publique** (openagenda.com → Paramètres → API) | Propre à chaque événement (affichée sur la fiche) |

Fonctionnement :
- Seules les annonces dont le titre parle de **loto / quine** sont gardées (« Loto-Foot », visites de musée… exclus), dans les départements de `IMPORT_DEPARTMENTS` (défaut : `all` = toute la France ; ex. `17,83` pour restreindre).
- Ré-exécutable sans doublon : chaque loto est identifié par sa source + son identifiant d'origine. Les lotos annulés ou retirés à la source sont supprimés (sauf s'ils ont déjà des avis, ou si la lecture de la source a été incomplète).
- **Organisateur** : deviné depuis le titre (« Loto du Club Taurin Lou Rami ») ou le contact, et rapproché d'une fiche existante. Sinon le loto est affiché « Organisateur non renseigné » ; le premier joueur qui le note le rattache à un organisateur.
- **Horaires** : heure de la source, sinon extraite de la description (« début du tirage à 14h30 »), sinon affichée « Horaire à confirmer ».
- OpenAgenda n'a pas de recherche globale : le premier import parcourt les agendas candidats (plusieurs minutes), puis mémorise ceux qui publient des lotos dans `.cache/` ; la découverte complète est refaite tous les 7 jours.
- Pour un import quotidien, planifiez `npm run import` (Planificateur de tâches Windows, cron…).

## Arborescence

```
prisma/
  schema.prisma          # User, Organizer, Event, Review
  seed-demo.ts           # jeu FICTIF facultatif (npm run db:demo), jamais chargé par défaut
scripts/
  import.ts              # npm run import : DATAtourisme + OpenAgenda
src/
  lib/import/            # common (filtre, organisateurs, dédoublonnage), datatourisme, openagenda
  auth.ts                # Auth.js : Credentials + bcrypt, session JWT
  actions/               # Server actions : auth, avis, annonce de loto
  lib/
    geocode.ts           # Géocodage API Adresse (adresse → salle → ville)
    queries.ts           # Filtres (ville, CP, rayon, note min, tri) + stats organisateur
    organizers.ts        # Sélection ou création d'organisateur à la volée
    ratings.ts           # Critères, verdicts, couleurs, badges Validé / Prudence
    geo.ts, format.ts, session.ts, prisma.ts
  components/
    map/                 # LotoMap (Leaflet, client seul), légende
    forms/               # Avis, annonce, auth, étoiles, autocomplétion d'adresse
    EventCard, OrganizerCard, ReviewCard, FilterBar, ViewTabs, Header, BottomNav, ui
  app/
    (accueil)/page.tsx   # Accueil : recherche, prochains lotos, derniers avis
    lotos/(liste)/, organisateurs/(liste)/  # listes (groupes de routes : URL inchangées)
    admin/moderation/    # modération des avis signalés (administrateurs)
    mentions-legales/, confidentialite/, charte-des-avis/, mot-de-passe-oublie/
    lotos/               # Agenda, fiche loto, /nouveau
    organisateurs/       # Annuaire, fiche organisateur
    carte/               # Carte interactive (+ salles répertoriées)
    avis/nouveau/        # Noter un loto
    ajouter/, connexion/, inscription/
```

## Règles métier

- **Note d'un avis** = moyenne des 5 critères (Organisation & Rythme, Ambiance & Bruit, Qualité des lots vs Prix, Accueil & Buvette, Confort de la salle).
- **Note d'un organisateur** = moyenne de ses avis, mise en cache (`ratingAvg`, `reviewCount`, `lastReviewAt`) et recalculée à chaque nouvel avis.
- **Couleurs** : vert ≥ 4, orange entre les deux, rouge ≤ 2, gris sans avis.
- **Badges** : « Organisateur Validé » si moyenne ≥ 4 avec au moins 3 avis ; alerte « Prudence » si moyenne < 2,5 avec au moins 3 avis.
- **Recherche par rayon** : la ville ou le code postal saisi est géocodé, puis on filtre par distance (Haversine).
- **Localisation** : demandée dès l'arrivée sur le site (`GeoOnArrival`). La position, arrondie à ~1 km, est gardée sur l'appareil dans le cookie `lotoavis_zone` (30 jours) et filtre toutes les pages (30 km par défaut) ; jamais enregistrée en base. Refus ou « Toute la France » → cookie `all`, on ne redemande plus. Priorité : ville saisie > département > position d'un lien partagé (`?lat=&lng=`) > position de l'appareil. Nécessite HTTPS en production.
- Consultation libre ; un compte est requis pour publier un avis, créer un organisateur ou annoncer un loto.

## Limites connues (MVP)

- Les filtres sont appliqués en mémoire après la requête SQL : adapté à quelques milliers d'événements. Au-delà, passer à PostgreSQL + PostGIS (ou à une bounding box en SQL).
- Pas de preuve de participation au loto : les avis sont déclaratifs, modérés a posteriori.
- Le jeu `db:demo` est fictif et réservé au développement ; il ne se lance pas sur une base contenant des données réelles.
