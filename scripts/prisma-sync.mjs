import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

function getDatabaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const envPath = path.join(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return "";
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    if (line.startsWith("DATABASE_URL=")) {
      let val = line.slice("DATABASE_URL=".length).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      return val;
    }
  }
  return "";
}

function getCurrentGeneratedProvider() {
  const indexPath = path.join(
    process.cwd(),
    "node_modules",
    ".prisma",
    "client",
    "index.js"
  );
  if (!fs.existsSync(indexPath)) return null;
  const content = fs.readFileSync(indexPath, "utf8");
  const match = content.match(/provider\s*=\s*\\"(sqlite|mysql)\\"/);
  return match ? match[1] : null;
}

const dbUrl = getDatabaseUrl();
const targetProvider = dbUrl.startsWith("file:") ? "sqlite" : "mysql";
const schemaPath =
  targetProvider === "sqlite"
    ? "prisma/schema.sqlite.prisma"
    : "prisma/schema.prisma";

const action = process.argv[2] === "push" ? "db push" : "generate";
const currentProvider = getCurrentGeneratedProvider();

if (action === "generate" && currentProvider === targetProvider) {
  console.log(
    `[prisma-sync] Prisma Client sudah sesuai (${targetProvider}), lanjut...`
  );
  process.exit(0);
}

console.log(
  `[prisma-sync] Detected ${targetProvider} -> running: npx prisma ${action} --schema=${schemaPath}`
);

execSync(`npx prisma ${action} --schema=${schemaPath}`, {
  stdio: "inherit",
});
