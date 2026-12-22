/** Titre d'une annonce saisie sans titre, avec l'élision (« d'Amicale », « de Foyer »). */
export function defaultTitle(organizerName: string): string {
  return /^[aeiouàâéèêëîïôûœ]/i.test(organizerName) ? `Grand loto d'${organizerName}` : `Grand loto de ${organizerName}`;
}
