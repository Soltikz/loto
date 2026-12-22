/**
 * Copie les données de l'ancienne base SQLite vers PostgreSQL (une seule fois).
 *   npm run db:transfert -- "chemin/vers/dev.db"
 * Ré-exécutable : les lignes déjà présentes sont ignorées.
 */
// @ts-expect-error node:sqlite est fourni par Node 22 (absent des types de Node 20).
import { DatabaseSync } from "node:sqlite";
import { existsSync } from "node:fs";
import { Prisma, PrismaClient } from "@prisma/client";

// Ordre imposé par les liens entre tables. Les codes et jetons temporaires ne sont pas copiés.
const MODELS = ["User", "Organizer", "Event", "Review", "Report", "EventReport"] as const;

async function main() {
  const path = process.argv[2] ?? "prisma/dev.db";
  if (!existsSync(path)) throw new Error(`Base introuvable : ${path}`);
  const source = new DatabaseSync(path, { readOnly: true });
  const prisma = new PrismaClient();

  for (const name of MODELS) {
    const exists = source.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(name);
    if (!exists) continue;
    const fields = Prisma.dmmf.datamodel.models.find((m) => m.name === name)!.fields;
    const rows = (source.prepare(`SELECT * FROM "${name}"`).all() as Record<string, unknown>[]).map((row) => {
      const out: Record<string, unknown> = { ...row };
      // SQLite stocke les dates en millisecondes et les booléens en 0 / 1.
      for (const f of fields) {
        if (out[f.name] == null) continue;
        if (f.type === "DateTime") out[f.name] = new Date(out[f.name] as number | string);
        if (f.type === "Boolean") out[f.name] = Boolean(out[f.name]);
      }
      return out;
    });
    const delegate = prisma[(name[0].toLowerCase() + name.slice(1)) as "user"] as unknown as {
      createMany(args: { data: unknown[]; skipDuplicates: boolean }): Promise<{ count: number }>;
    };
    let count = 0;
    for (let i = 0; i < rows.length; i += 500) {
      count += (await delegate.createMany({ data: rows.slice(i, i + 500), skipDuplicates: true })).count;
    }
    console.log(`${name} : ${count} ligne(s) copiée(s) sur ${rows.length}`);
  }
  source.close();
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
