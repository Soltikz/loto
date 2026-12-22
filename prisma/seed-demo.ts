/**
 * Données de démonstration — Var / PACA.
 * Tous les organisateurs, pseudos et avis sont FICTIFS (seules les communes sont réelles).
 * Les coordonnées GPS sont intégrées pour que le seed fonctionne même hors-ligne.
 *
 * ⚠ À n'utiliser que sur une base de développement VIDE : ce script efface toutes les tables.
 * Il refuse de s'exécuter si la base contient des lotos importés ou des contributions réelles.
 *
 *   npm run db:demo
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

/* ------------------------------------------------------------------ */
/* Utilitaires                                                         */
/* ------------------------------------------------------------------ */

// PRNG déterministe (mulberry32) : même jeu de données à chaque seed.
let s = 20261130;
function rand() {
  s |= 0;
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
const clamp = (n: number) => Math.max(1, Math.min(5, Math.round(n)));
const jitter = (n: number, amp = 0.004) => n + (rand() - 0.5) * amp;

function slugify(str: string) {
  return str
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Date à J+days (heure locale), à hh:mm. */
function dayAt(days: number, hh: number, mm = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hh, mm, 0, 0);
  return d;
}

/** Prochain jour de semaine donné (0 = dimanche … 6 = samedi), décalé de `weeks` semaines. */
function nextWeekday(weekday: number, weeks: number, hh: number, mm = 0) {
  const d = new Date();
  const delta = (weekday - d.getDay() + 7) % 7 || 7;
  return dayAt(delta + weeks * 7, hh, mm);
}

/* ------------------------------------------------------------------ */
/* Utilisateurs                                                        */
/* ------------------------------------------------------------------ */

const USERS = [
  { name: "Démo", email: "demo@lotoavis.fr" },
  { name: "MamieJo83", email: "mamiejo@example.com" },
  { name: "Gégé du Pradet", email: "gege@example.com" },
  { name: "Sylvie_Toulon", email: "sylvie@example.com" },
  { name: "Le Quineur Fou", email: "quineur@example.com" },
  { name: "Nanou", email: "nanou@example.com" },
  { name: "Robert & Josiane", email: "robjo@example.com" },
  { name: "Carton Plein 83", email: "cartonplein@example.com" },
  { name: "Mireille B.", email: "mireille@example.com" },
  { name: "Fanfan", email: "fanfan@example.com" },
  { name: "Patou la Seynoise", email: "patou@example.com" },
  { name: "Didier V.", email: "didier@example.com" },
];

/* ------------------------------------------------------------------ */
/* Organisateurs (fictifs) + profils de notes                          */
/* ------------------------------------------------------------------ */

type Profile = { organisation: number; ambiance: number; lotsValue: number; welcome: number; comfort: number };

type OrgSeed = {
  name: string;
  kind: string;
  city: string;
  postalCode: string;
  venue: string;
  address: string;
  lat: number;
  lng: number;
  description?: string;
  profile?: Profile; // moyennes visées par critère
  comments?: string[];
};

const ORGS: OrgSeed[] = [
  {
    name: "Amicale Laïque des Oliviers",
    kind: "ASSOCIATION",
    city: "Hyères",
    postalCode: "83400",
    venue: "Salle des Fêtes du Parc",
    address: "Avenue des Îles d'Or",
    lat: 43.1204,
    lng: 6.1286,
    description: "Lotos mensuels au profit des sorties scolaires. Réputé pour ses gros lots et son tirage carré.",
    profile: { organisation: 4.8, ambiance: 4.6, lotsValue: 4.7, welcome: 4.8, comfort: 4.2 },
    comments: [
      "Super après-midi ! Tirage fluide, l'animateur annonce bien les numéros et répète quand il faut. On reviendra.",
      "Lots magnifiques pour le prix (TV, bons d'achat, paniers garnis). Buvette pas chère avec des gâteaux maison.",
      "Organisation au top, entracte de 15 minutes pile. Salle un peu juste quand c'est complet, venez tôt.",
      "Bénévoles adorables, on se sent attendus. Sono claire même au fond de la salle.",
      "Un des meilleurs lotos du coin. Seul bémol : le parking se remplit vite.",
      "Ambiance familiale et calme pendant les parties, comme on aime. Les crêpes de la buvette sont top !",
      "Rien à redire, carton plein au 3e tirage pour moi 😄 Lots de qualité.",
    ],
  },
  {
    name: "Comité des Fêtes du Vieux Cuers",
    kind: "COMITE_DES_FETES",
    city: "Cuers",
    postalCode: "83390",
    venue: "Salle Polyvalente des Platanes",
    address: "Place de la Convention",
    lat: 43.2376,
    lng: 6.0717,
    description: "Le grand loto du village, deux fois par mois en hiver.",
    profile: { organisation: 4.3, ambiance: 4.0, lotsValue: 4.1, welcome: 4.6, comfort: 3.8 },
    comments: [
      "Très bon loto de village, ambiance conviviale. Les bénévoles connaissent tout le monde.",
      "Bon rapport lots/prix, quelques beaux lots (robot cuiseur, jambon entier). Sono correcte.",
      "Salle un peu froide en début d'après-midi mais ça se réchauffe vite. Organisation sérieuse.",
      "Buvette top et pas chère, accueil chaleureux. Tirage un peu lent sur les quines mais rien de grave.",
      "Je recommande, on passe un bon moment.",
    ],
  },
  {
    name: "Les Quines de la Rade",
    kind: "ASSOCIATION",
    city: "Toulon",
    postalCode: "83000",
    venue: "Salle Polyvalente du Pont-du-Las",
    address: "Rue de l'Escaillon",
    lat: 43.1302,
    lng: 5.9127,
    description: "Lotos du dimanche après-midi.",
    profile: { organisation: 1.6, ambiance: 1.3, lotsValue: 2.4, welcome: 2.5, comfort: 1.8 },
    comments: [
      "Catastrophique. On n'entend RIEN, le micro grésille et les gens parlent fort pendant les parties sans que personne ne dise rien.",
      "Tirage interminable : 2 h 30 pour 6 parties, une pause de 45 minutes au milieu. On est partis avant la fin.",
      "Numéros annoncés trop vite puis plus de son pendant 10 minutes… trois contestations de quine dans l'après-midi. À éviter.",
      "Salle bondée, on était serrés comme des sardines, impossible de se garer à moins de 15 minutes à pied.",
      "Les lots annoncés sur l'affiche n'y étaient pas tous (« remplacés »…). Brouhaha permanent.",
      "Bénévoles débordés et pas très aimables. Dommage, la salle pourrait être bien.",
      "Bruit infernal, enfants qui courent partout, animateur qui se trompe de numéros. Plus jamais.",
      "Un peu mieux que la dernière fois mais la sono reste horrible.",
    ],
  },
  {
    name: "Association Soleil d'Automne",
    kind: "ASSOCIATION",
    city: "La Seyne-sur-Mer",
    postalCode: "83500",
    venue: "Salle Guillaume Apollinaire",
    address: "Avenue Gambetta",
    lat: 43.1007,
    lng: 5.8788,
    description: "Club des aînés : lotos du jeudi et grands lotos le week-end.",
    profile: { organisation: 3.4, ambiance: 3.0, lotsValue: 2.8, welcome: 3.8, comfort: 3.0 },
    comments: [
      "Correct sans plus. Les lots sont un peu légers pour 4 € le carton.",
      "Accueil sympa, buvette correcte. Le tirage traîne un peu entre les parties.",
      "Moyen : ambiance OK au début puis ça devient bruyant. Parking facile.",
      "Bon après-midi dans l'ensemble, mais chauffage trop fort, on étouffait.",
    ],
  },
  {
    name: "Club Bouliste de la Pinède",
    kind: "CLUB_SPORTIF",
    city: "Six-Fours-les-Plages",
    postalCode: "83140",
    venue: "Espace Malraux",
    address: "Avenue du Maréchal Juin",
    lat: 43.0937,
    lng: 5.8396,
    description: "Le loto annuel du club, avec bingo et partie spéciale enfants.",
    profile: { organisation: 4.6, ambiance: 4.5, lotsValue: 4.3, welcome: 4.4, comfort: 4.7 },
    comments: [
      "Grande salle, tables espacées, clim, parking immense : le confort absolu !",
      "Animateur génial, très bonne sono, silence respecté pendant les parties.",
      "Lots variés et de qualité, cartons à prix raisonnable. Organisation impeccable.",
      "Excellent ! Partie enfants très sympa, et pâtisseries maison à la buvette.",
      "Toujours aussi bien organisé, on y va chaque année.",
    ],
  },
  {
    name: "APE Les Petits Mousses",
    kind: "ECOLE",
    city: "Sanary-sur-Mer",
    postalCode: "83110",
    venue: "Salle Jules Verne",
    address: "Avenue de l'Europe Unie",
    lat: 43.1192,
    lng: 5.8013,
    description: "Association des parents d'élèves : loto au profit de la classe verte.",
    profile: { organisation: 4.0, ambiance: 3.9, lotsValue: 4.0, welcome: 4.5, comfort: 3.6 },
    comments: [
      "Loto d'école très sympa, parents bénévoles adorables. Lots généreux grâce aux commerçants.",
      "Un peu de bruit avec les enfants, mais c'est le jeu. Très bonne organisation pour des bénévoles.",
      "Beaux lots, prix des cartons doux. On soutient l'école avec plaisir !",
    ],
  },
  {
    name: "Loto Club Estérel",
    kind: "ASSOCIATION",
    city: "Fréjus",
    postalCode: "83600",
    venue: "Salle Sainte-Croix",
    address: "Rue Sainte-Croix",
    lat: 43.4331,
    lng: 6.737,
    description: "Super lotos avec « lots exceptionnels ».",
    profile: { organisation: 2.0, ambiance: 2.2, lotsValue: 1.2, welcome: 1.8, comfort: 2.4 },
    comments: [
      "Arnaque : 5 € le carton, 25 € la plaque obligatoire pour la partie spéciale, et des lots de supermarché.",
      "Le « voyage » annoncé était un bon de réduction pour une agence… Lots minables vu les prix.",
      "Buvette hors de prix (3 € le café !), bénévoles peu aimables. Je ne reviendrai pas.",
      "Organisation brouillonne, la partie gratuite promise n'a jamais eu lieu.",
      "Prix abusifs, ambiance tendue. À fuir.",
      "Salle correcte mais tout le reste est décevant.",
    ],
  },
  {
    name: "Foyer Rural des Collines",
    kind: "ASSOCIATION",
    city: "Draguignan",
    postalCode: "83300",
    venue: "Salle de l'Hôtel de Ville",
    address: "Boulevard Georges Clemenceau",
    lat: 43.5366,
    lng: 6.4646,
    profile: { organisation: 2.8, ambiance: 2.5, lotsValue: 3.3, welcome: 3.2, comfort: 2.6 },
    comments: [
      "Bons lots mais la salle résonne énormément, on comprend mal les numéros.",
      "Organisation moyenne, beaucoup d'attente au début pour acheter les cartons.",
      "Accueil gentil. Chaises inconfortables, et il faisait froid.",
      "Mitigé : les lots valent le coup, mais l'ambiance est bruyante.",
    ],
  },
  {
    name: "Les Amis du Carton Plein",
    kind: "ASSOCIATION",
    city: "Brignoles",
    postalCode: "83170",
    venue: "Salle Paul Ricard",
    address: "Avenue Frédéric Mistral",
    lat: 43.4058,
    lng: 6.0616,
    profile: { organisation: 2.0, ambiance: 2.1, lotsValue: 2.8, welcome: 2.6, comfort: 2.2 },
    comments: [
      "Tirage très lent, animateur qui discute entre chaque numéro. On a fini à 19 h 30.",
      "Sono trop forte, ça résonne, mal de tête assuré. Lots corrects par contre.",
      "Parking compliqué et salle trop petite pour le monde présent.",
      "Bof. Peut mieux faire sur l'organisation.",
    ],
  },
  {
    name: "Entraide Seniors La Garde",
    kind: "ASSOCIATION",
    city: "La Garde",
    postalCode: "83130",
    venue: "Salle Gérard Philipe",
    address: "Avenue Jean Jaurès",
    lat: 43.1246,
    lng: 6.0106,
    profile: { organisation: 4.5, ambiance: 4.4, lotsValue: 3.9, welcome: 4.7, comfort: 4.1 },
    comments: [
      "Loto calme et bien organisé, idéal pour les habitués. Les annonces sont claires.",
      "Accueil aux petits soins, café offert à l'entracte !",
      "Lots plus modestes mais cartons pas chers. Très bon moment.",
      "Rythme parfait, ni trop lent ni trop rapide. Je recommande.",
    ],
  },
  {
    name: "Union des Commerçants du Luc",
    kind: "AUTRE",
    city: "Le Luc",
    postalCode: "83340",
    venue: "Salle des Fêtes",
    address: "Place de la Liberté",
    lat: 43.3947,
    lng: 6.3128,
    description: "Premier loto des commerçants : bons d'achat dans les boutiques du village.",
  },
  {
    name: "Rugby Club des Maures",
    kind: "CLUB_SPORTIF",
    city: "Sainte-Maxime",
    postalCode: "83120",
    venue: "Carré Léon Gaumont",
    address: "Avenue du Général Leclerc",
    lat: 43.309,
    lng: 6.6356,
    profile: { organisation: 3.8, ambiance: 3.2, lotsValue: 4.0, welcome: 4.0, comfort: 3.9 },
    comments: [
      "Ambiance festive (un peu trop parfois pendant les parties !) mais super lots.",
      "Bonne organisation, joueurs du club très sympas à la buvette.",
    ],
  },
  {
    name: "Les Joyeux Quineurs",
    kind: "ASSOCIATION",
    city: "Saint-Maximin-la-Sainte-Baume",
    postalCode: "83470",
    venue: "Salle Gérard Philipe",
    address: "Boulevard Rey",
    lat: 43.4527,
    lng: 5.8616,
    description: "Nouvelle association, premiers lotos cet hiver.",
  },
  {
    name: "Cercle des Aînés du Garlaban",
    kind: "ASSOCIATION",
    city: "Aubagne",
    postalCode: "13400",
    venue: "Espace des Libertés",
    address: "Avenue Antide Boyer",
    lat: 43.2927,
    lng: 5.5708,
    profile: { organisation: 4.2, ambiance: 4.3, lotsValue: 3.8, welcome: 4.2, comfort: 4.0 },
    comments: [
      "Très bon loto, salle confortable et sono nickel.",
      "Lots corrects, organisation sérieuse. On vient de Cassis exprès !",
      "Agréable et bien tenu, entractes courts.",
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Événements à venir                                                  */
/* ------------------------------------------------------------------ */

const PRIZES = [
  "Téléviseur 55'' 4K, bon d'achat 300 €, robot cuiseur, paniers garnis",
  "Bon d'achat 500 €, trottinette électrique, cave à vin, jambons",
  "Week-end pour 2 en Provence, TV 43'', aspirateur balai, filets garnis",
  "Carton plein : bon d'achat 1 000 € · Machine à café, plancha, lots de viande",
  "Tablette tactile, friteuse sans huile, électroménager, bourriches d'huîtres",
  "Panier gourmand de Noël XXL, foie gras, champagne, chocolats, smartbox",
  "Vélo électrique, barbecue, bons d'achat commerçants",
];

const PRICES = [
  "3 € le carton · 15 € les 6 · 20 € la plaque de 10",
  "4 € le carton · 20 € les 6",
  "2 € le carton · 10 € les 6 · partie enfants gratuite",
  "5 € le carton · 25 € la plaque (partie spéciale en sus)",
  "3 € le carton · 10 € les 4",
];

const INFOS = [
  "Buvette et pâtisseries maison. Réservation conseillée.",
  "Ouverture des portes 1 h avant. Parking gratuit à proximité.",
  "10 parties + 1 partie spéciale. Bingo à l'entracte.",
  "Salle chauffée, accès PMR. Pensez à apporter vos jetons !",
];

type EventSeed = { org: number; when: Date; doors: string; title?: string; venue?: string; city?: string; postalCode?: string; lat?: number; lng?: number };

function buildEvents(): EventSeed[] {
  const sat = 6,
    sun = 0,
    fri = 5;
  return [
    { org: 0, when: nextWeekday(sat, 0, 14, 30), doors: "13:15", title: "Super loto de l'Amicale" },
    { org: 0, when: nextWeekday(sat, 3, 14, 30), doors: "13:15", title: "Grand loto de Noël" },
    { org: 1, when: nextWeekday(sun, 0, 15, 0), doors: "14:00" },
    { org: 1, when: nextWeekday(sun, 2, 15, 0), doors: "14:00", title: "Loto du Comité — spécial fêtes" },
    { org: 2, when: nextWeekday(sun, 0, 14, 0), doors: "13:00", title: "Loto du dimanche" },
    { org: 2, when: nextWeekday(sun, 1, 14, 0), doors: "13:00", title: "Méga loto de la Rade" },
    { org: 2, when: nextWeekday(sun, 4, 14, 0), doors: "13:00" },
    { org: 3, when: nextWeekday(sat, 1, 14, 0), doors: "13:00" },
    { org: 3, when: dayAt(2, 14, 0), doors: "13:30", title: "Loto du jeudi des aînés" },
    { org: 4, when: nextWeekday(sat, 2, 20, 30), doors: "19:30", title: "Loto nocturne du Club Bouliste" },
    { org: 5, when: nextWeekday(fri, 1, 19, 0), doors: "18:00", title: "Loto de l'école — classe verte" },
    { org: 6, when: nextWeekday(sat, 0, 20, 0), doors: "18:30", title: "Super loto « Lots exceptionnels »" },
    {
      org: 6,
      when: nextWeekday(sun, 3, 14, 30),
      doors: "13:00",
      title: "Loto de fin d'année",
      venue: "Salle Félix Martin",
      city: "Saint-Raphaël",
      postalCode: "83700",
      lat: 43.4252,
      lng: 6.7684,
    },
    { org: 7, when: nextWeekday(sat, 1, 15, 0), doors: "14:00" },
    { org: 8, when: nextWeekday(sun, 1, 14, 30), doors: "13:30" },
    { org: 9, when: nextWeekday(sun, 0, 14, 30), doors: "13:30", title: "Loto de l'Entraide" },
    {
      org: 9,
      when: nextWeekday(sun, 2, 14, 30),
      doors: "13:30",
      title: "Loto solidaire de Noël",
      venue: "Espace Pierre Bel",
      city: "La Valette-du-Var",
      postalCode: "83160",
      lat: 43.1376,
      lng: 5.9832,
    },
    { org: 10, when: nextWeekday(sat, 2, 15, 0), doors: "14:00", title: "1er loto des commerçants" },
    { org: 11, when: nextWeekday(sat, 1, 20, 30), doors: "19:30", title: "Loto du Rugby" },
    { org: 12, when: nextWeekday(sun, 1, 14, 30), doors: "13:30", title: "Loto inaugural des Joyeux Quineurs" },
    { org: 13, when: nextWeekday(sat, 0, 14, 30), doors: "13:30" },
    { org: 13, when: nextWeekday(sat, 4, 14, 30), doors: "13:30", title: "Loto des Rois" },
    {
      org: 4,
      when: nextWeekday(sun, 5, 15, 0),
      doors: "14:00",
      title: "Loto d'hiver",
      venue: "Salle Jean Moulin",
      city: "Bandol",
      postalCode: "83150",
      lat: 43.1366,
      lng: 5.7531,
    },
  ];
}

/* ------------------------------------------------------------------ */
/* Seed                                                                */
/* ------------------------------------------------------------------ */

function badgeFor(overall: number) {
  if (overall >= 3.75) return "A_REFAIRE";
  if (overall >= 2.5) return rand() < 0.15 ? "A_REFAIRE" : "MITIGE";
  return "A_EVITER";
}

async function main() {
  const real = await prisma.event.count({ where: { source: { not: "community" } } });
  const demoEmails = USERS.map((u) => u.email);
  const realUsers = await prisma.user.count({ where: { email: { notIn: demoEmails } } });
  if (real || realUsers) {
    console.error(
      `⛔ La base contient de vraies données (${real} lotos importés, ${realUsers} comptes réels).\n` +
        "   Le jeu de démonstration effacerait tout : opération annulée.",
    );
    process.exit(1);
  }

  console.log("🧹 Nettoyage…");
  await prisma.review.deleteMany();
  await prisma.event.deleteMany();
  await prisma.organizer.deleteMany();
  await prisma.user.deleteMany();

  console.log("👤 Utilisateurs…");
  const passwordHash = await bcrypt.hash("demo1234", 10);
  const users = [];
  for (const u of USERS) users.push(await prisma.user.create({ data: { ...u, passwordHash } }));
  const reviewers = users.slice(1);

  console.log("🏛️  Organisateurs & avis…");
  const orgIds: string[] = [];
  let reviewTotal = 0;

  for (const o of ORGS) {
    const org = await prisma.organizer.create({
      data: {
        slug: slugify(`${o.name} ${o.city}`),
        name: o.name,
        kind: o.kind,
        city: o.city,
        postalCode: o.postalCode,
        department: o.postalCode.slice(0, 2),
        usualVenue: o.venue,
        address: o.address,
        lat: o.lat,
        lng: o.lng,
        description: o.description,
        createdById: pick(users).id,
      },
    });
    orgIds.push(org.id);

    if (!o.profile || !o.comments) continue;

    const usedReviewers = [...reviewers].sort(() => rand() - 0.5);
    for (let i = 0; i < o.comments.length; i++) {
      const p = o.profile;
      const noise = () => (rand() - 0.5) * 1.4;
      const scores = {
        organisation: clamp(p.organisation + noise()),
        ambiance: clamp(p.ambiance + noise()),
        lotsValue: clamp(p.lotsValue + noise()),
        welcome: clamp(p.welcome + noise()),
        comfort: clamp(p.comfort + noise()),
      };
      const overall = Object.values(scores).reduce((a, b) => a + b, 0) / 5;
      // Avis étalés sur les 8 derniers mois, le plus récent il y a ~2 jours.
      const daysAgo = 2 + Math.floor(i * 30 + rand() * 25);
      const eventDate = dayAt(-daysAgo, 14, 30);
      const createdAt = new Date(eventDate.getTime() + (1 + rand() * 2) * 86_400_000);
      if (createdAt > new Date()) createdAt.setTime(Date.now() - 3600_000);

      await prisma.review.create({
        data: {
          organizerId: org.id,
          userId: usedReviewers[i % usedReviewers.length].id,
          ...scores,
          overall,
          badge: badgeFor(overall),
          comment: o.comments[i],
          eventDate,
          createdAt,
        },
      });
      reviewTotal++;
    }

    const agg = await prisma.review.aggregate({
      where: { organizerId: org.id },
      _avg: { overall: true },
      _count: true,
      _max: { createdAt: true },
    });
    await prisma.organizer.update({
      where: { id: org.id },
      data: {
        ratingAvg: agg._avg.overall == null ? null : Math.round(agg._avg.overall * 10) / 10,
        reviewCount: agg._count,
        lastReviewAt: agg._max.createdAt,
      },
    });
  }

  console.log("📅 Lotos à venir…");
  const events = buildEvents();
  for (const [i, e] of events.entries()) {
    const o = ORGS[e.org];
    const postalCode = e.postalCode ?? o.postalCode;
    await prisma.event.create({
      data: {
        title: e.title ?? `Grand loto — ${o.name}`,
        organizerId: orgIds[e.org],
        startsAt: e.when,
        doorsOpen: e.doors,
        venue: e.venue ?? o.venue,
        address: e.venue ? null : o.address,
        city: e.city ?? o.city,
        postalCode,
        department: postalCode.slice(0, 2),
        lat: e.lat ?? jitter(o.lat, 0.001),
        lng: e.lng ?? jitter(o.lng, 0.001),
        cardPrice: e.org === 6 ? PRICES[3] : PRICES[i % PRICES.length === 3 ? 0 : i % PRICES.length],
        prizes: PRIZES[i % PRIZES.length],
        info: INFOS[i % INFOS.length],
        createdById: pick(users).id,
      },
    });
  }

  console.log(
    `✅ ${users.length} utilisateurs, ${ORGS.length} organisateurs, ${reviewTotal} avis, ${events.length} lotos à venir.`,
  );
  console.log("   Compte démo : demo@lotoavis.fr / demo1234");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
