// Gera supabase/migrations/0004_seed_characters.sql a partir de
// src/data/characters.json — nunca editar o seed SQL à mão, reexecutar
// este script quando o JSON mudar.
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const data = JSON.parse(fs.readFileSync(path.join(ROOT, "src/data/characters.json"), "utf-8"));

function sqlString(v) {
  if (v === null || v === undefined) return "null";
  return `'${String(v).replace(/'/g, "''")}'`;
}

function sqlJson(v) {
  return `'${JSON.stringify(v).replace(/'/g, "''")}'::jsonb`;
}

const rows = data.characters.map((c) => {
  return `  (${sqlString(c.id)}, ${sqlString(c.name)}, ${sqlString(c.kingdom)}, ${sqlString(c.kingdomIcon)}, ${c.range}, ${c.stats.atk}, ${c.stats.def}, ${c.stats.vida}, ${c.stats.mana}, ${sqlString(c.footerBadge)}, ${sqlJson(c.abilities)})`;
});

const sql = `-- Gerado por scripts/generate-seed.mjs a partir de src/data/characters.json.
-- Não editar à mão — o JSON é a fonte de verdade.

truncate table characters;

insert into characters (id, name, kingdom, kingdom_icon, range, atk, def, vida, mana, footer_badge, abilities)
values
${rows.join(",\n")};
`;

fs.writeFileSync(path.join(ROOT, "supabase/migrations/0004_seed_characters.sql"), sql);
console.log("wrote 0004_seed_characters.sql,", data.characters.length, "characters");
