/**
 * Applique les règles de nommage des organisateurs aux fiches déjà en base :
 * « LOTO Organisé PAR le Comité X » → « Comité X », « Comité des fêtes » → « Comité des fêtes de <commune> ».
 *
 *   npx tsx --env-file=.env scripts/fix-organizer-names.ts [--dry-run]
 */
import { PrismaClient } from "@prisma/client";
import { guessOrganizerName, withCity } from "../src/lib/import/common";

const dryRun = process.argv.includes("--dry-run");
const prisma = new PrismaClient();

async function main() {
  const orgs = await prisma.organizer.findMany({ select: { id: true, name: true, city: true } });
  let changed = 0;
  for (const o of orgs) {
    const cleaned = guessOrganizerName("", o.name) ?? o.name;
    const next = withCity(cleaned, o.city);
    if (next !== o.name) {
      changed++;
      console.log(`  « ${o.name} » → « ${next} »`);
      if (!dryRun) await prisma.organizer.update({ where: { id: o.id }, data: { name: next } });
    }
  }
  console.log(`${changed} fiche(s) ${dryRun ? "à renommer (simulation)" : "renommée(s)"} sur ${orgs.length}.`);
}

main().finally(() => prisma.$disconnect());
