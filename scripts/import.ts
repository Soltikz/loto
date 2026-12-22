/**
 * Import des lotos depuis les sources ouvertes.
 *
 *   npm run import                     # les deux sources
 *   npm run import -- datatourisme     # une seule source
 *   npm run import -- openagenda --dry-run   # simulation, n'écrit rien
 *
 * Variables (.env) : OPENAGENDA_KEY, DATATOURISME_FEED_URL (facultatif),
 * IMPORT_DEPARTMENTS (défaut : PACA, "all" = France entière), OPENAGENDA_AGENDAS (facultatif).
 */
import { PrismaClient } from "@prisma/client";
import { saveEvents, type ImportedEvent, type ImportSource, type ImportStats } from "../src/lib/import/common";
import { loadDatatourisme } from "../src/lib/import/datatourisme";
import { loadOpenAgenda } from "../src/lib/import/openagenda";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const rediscover = args.includes("--rediscover");

type Loader = (log: (s: string) => void) => Promise<{ events: ImportedEvent[]; complete: boolean }>;

const LOADERS: Record<ImportSource, Loader> = {
  datatourisme: loadDatatourisme,
  openagenda: (log) => loadOpenAgenda(log, { rediscover }),
};

/**
 * Réveille la base avant d'écrire : une base gratuite (Neon) se met en veille
 * et peut mettre plusieurs secondes à répondre à la première requête.
 */
async function wakeDatabase(prisma: PrismaClient, attempts = 6): Promise<void> {
  for (let i = 1; ; i++) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return;
    } catch (err) {
      if (i >= attempts) throw err;
      console.log(`  … base en veille, nouvel essai (${i}/${attempts - 1})`);
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  }
}

async function main() {
  const asked = args.filter((a) => !a.startsWith("--")) as ImportSource[];
  const sources = asked.length ? asked : (Object.keys(LOADERS) as ImportSource[]);

  for (const s of sources) if (!(s in LOADERS)) throw new Error(`Source inconnue : ${s} (openagenda | datatourisme)`);

  console.log(
    `📥 Import ${sources.join(" + ")}${dryRun ? " (simulation)" : ""} — départements : ${process.env.IMPORT_DEPARTMENTS || "France entière (défaut)"}`,
  );
  const prisma = new PrismaClient();
  const results: (ImportStats | { source: ImportSource; error: string })[] = [];

  try {
    for (const source of sources) {
      console.log(`\n▶ ${source}`);
      const t0 = Date.now();
      try {
        const { events, complete } = await LOADERS[source]((m) => console.log(m));
        await wakeDatabase(prisma);
        // Suppression des lotos disparus uniquement si la lecture de la source a été complète.
        const stats = await saveEvents(prisma, source, events, { dryRun, removeMissing: complete });
        if (!complete) console.log("  ⚠ lecture incomplète : aucun loto existant n'a été retiré");
        const { organizersGuessed, ...summary } = stats;
        results.push(summary as ImportStats);
        console.log(`  ✓ terminé en ${Math.round((Date.now() - t0) / 1000)} s`);
        if (dryRun) {
          const titles = [...new Map(events.map((e) => [e.title, e])).values()];
          console.log(`  ${titles.length} annonces distinctes :`);
          for (const e of titles) console.log(`    · ${e.city.padEnd(22)} ${e.title.slice(0, 70)}`);
          console.log(`  Organisateurs reconnus : ${[...organizersGuessed].join(" | ") || "aucun"}`);
        }
      } catch (err) {
        console.error(`  ✗ ${(err as Error).message}`);
        results.push({ source, error: (err as Error).message });
      }
    }
  } finally {
    await prisma.$disconnect();
  }

  console.log("\n📊 Bilan");
  console.table(results);
  if (results.some((r) => "error" in r)) process.exitCode = 1;
}

main();
