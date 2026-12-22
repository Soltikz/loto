import assert from "node:assert/strict";
import { test } from "node:test";
import { parisDay } from "../src/lib/format";
import { guessOrganizerName, isLoto } from "../src/lib/import/common";
import { canEditEvent } from "../src/lib/permissions";
import { isValidated, isWarning, reputation } from "../src/lib/ratings";
import { parisToDate } from "../src/lib/time";
import { defaultTitle } from "../src/lib/titles";

test("les badges demandent au moins 3 avis", () => {
  assert.equal(isWarning(1, 1), false);
  assert.equal(isWarning(2.4, 3), true);
  assert.equal(isWarning(2.5, 3), false);
  assert.equal(isValidated(5, 2), false);
  assert.equal(isValidated(4, 3), true);
  assert.equal(reputation(null, 0), "none");
});

test("heure de Paris, été comme hiver", () => {
  assert.equal(parisToDate("2027-01-10", "14:30").toISOString(), "2027-01-10T13:30:00.000Z");
  assert.equal(parisToDate("2027-07-10", "14:30").toISOString(), "2027-07-10T12:30:00.000Z");
  assert.equal(parisDay(new Date("2027-01-10T23:30:00Z")), "2027-01-11");
});

test("import : reconnaît les lotos et leur organisateur", () => {
  assert.equal(isLoto("Quine de Noël"), true);
  assert.equal(isLoto("Grille de Loto-Foot"), false);
  assert.equal(guessOrganizerName("Loto du Club Taurin Lou Rami"), "Club Taurin Lou Rami");
  assert.equal(guessOrganizerName("LOTO"), null);
  assert.equal(guessOrganizerName("Loto de l'A.S Martigues Sud"), "A.S Martigues Sud");
  assert.equal(guessOrganizerName("Loto par Kiwanis"), null); // un seul mot : trop vague
  assert.equal(guessOrganizerName("Loto de l'ACCA Saint-Hubert"), "ACCA Saint-Hubert");
  assert.equal(guessOrganizerName("Loto de Noël des enfants"), null);
  assert.equal(guessOrganizerName("Loto du FOOT"), null);
  assert.equal(guessOrganizerName("Loto du FOOT & de la Pétanque"), null);
});

test("modification d'une annonce : auteur ou administrateur, loto à venir saisi sur le site", () => {
  const event = { source: "community", createdById: "a", startsAt: new Date(Date.now() + 86_400_000) };
  assert.equal(canEditEvent(event, { id: "a", role: "USER" }), true);
  assert.equal(canEditEvent(event, { id: "b", role: "USER" }), false);
  assert.equal(canEditEvent(event, { id: "b", role: "ADMIN" }), true);
  assert.equal(canEditEvent({ ...event, source: "openagenda" }, { id: "a", role: "ADMIN" }), false);
  assert.equal(canEditEvent({ ...event, startsAt: new Date(0) }, { id: "a", role: "USER" }), false);
});

test("titre par défaut d'une annonce", () => {
  assert.equal(defaultTitle("Amicale laïque"), "Grand loto d'Amicale laïque");
  assert.equal(defaultTitle("Foyer rural"), "Grand loto de Foyer rural");
});
