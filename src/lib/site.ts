/**
 * Informations légales du site, renseignées dans .env (affichées dans les pages légales).
 * Tant qu'elles ne sont pas renseignées, les pages affichent « [À COMPLÉTER] ».
 */
const v = (s: string | undefined) => (s && s.trim()) || "[À COMPLÉTER]";

export const SITE = {
  name: "LotoAvis",
  url: process.env.AUTH_URL?.replace(/\/$/, "") || "http://localhost:3000",
  publisher: v(process.env.NEXT_PUBLIC_EDITEUR_NOM), // nom de la personne ou de l'association éditrice
  publisherAddress: v(process.env.NEXT_PUBLIC_EDITEUR_ADRESSE),
  publicationDirector: v(process.env.NEXT_PUBLIC_DIRECTEUR_PUBLICATION),
  contactEmail: v(process.env.NEXT_PUBLIC_CONTACT_EMAIL),
  host: v(process.env.NEXT_PUBLIC_HEBERGEUR), // nom, adresse et téléphone de l'hébergeur
};
