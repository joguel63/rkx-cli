import { Command } from "commander";
import path from "node:path";
import { fileURLToPath } from "url";
import { execSync } from "node:child_process";

import { findRepoRoot } from "../utils/findRoot.js";
import { toPascal, toKebab, toCamel } from "../utils/casing.js";
import { copyDir, ensureDir, exists, upsertExportLine } from "../utils/fsx.js";
import { makeReplacer, mapTemplateName } from "../core/templater.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Crea un enum React.
 * Por defecto: src/core/enums
 * Si se pasa --module, crea en: src/modules/<moduleCamel>/enums
 * y actualiza/crea el index.ts correspondiente.
 */
export function createEnumCommand() {
  return new Command("create-enum")
    .argument("<name>", "nombre del enum (recomendado camelCase: buttonCard)")
    .option("-m, --module <name>", "módulo destino (opcional)")
    .option("-p, --path <path>", "ruta base de enums", "src/core/enums")
    .option("-t, --template <name>", "template a usar", "enum")
    .option("--force", "sobrescribir si ya existe", false)
    .option("--debug", "imprimir rutas utilizadas", false)
    .description("Crea un enum y lo exporta en index.ts")
    .action((name, options) => {
      const repoRoot = findRepoRoot();

      // Nombres derivados
      const Enum = toPascal(name);
      const enumKebab = toKebab(name);
      const enumCamel = toCamel(name);
      const vars = { Enum, enumKebab, enumCamel };

      // Resolver carpeta base de enums
      let baseEnumsPath;
      let moduleDir = null;

      if (options.module) {
        const moduleCamel = toCamel(options.module);
        // Si se da --module, ubicamos dentro del módulo (a menos que el usuario haya dado un --path absoluto)
        const modulesBaseDefault = path.join(repoRoot, "src", "modules");
        moduleDir = path.join(modulesBaseDefault, moduleCamel);

        if (!exists(moduleDir)) {
          console.error(`❌ No existe el módulo destino: ${moduleDir}`);
          process.exit(1);
        }
        baseEnumsPath = path.join(moduleDir, "enums");
      } else {
        // sin --module: usar --path (relativo al repo si no es absoluto)
        baseEnumsPath = path.isAbsolute(options.path)
          ? options.path
          : path.join(repoRoot, options.path);
      }

      const enumDir = baseEnumsPath;
      const indexPath = path.join(baseEnumsPath, "index.ts");

      const tplRoot = path.join(__dirname, "..", "..", "templates", options.template);

      const filePath = path.join(enumDir, `${enumCamel}.enum.ts`);
      // Chequeo de colisión
      if (exists(filePath) && !options.force) {
        console.error(`❌ Ya existe el enum: ${filePath} (usa --force para sobrescribir)`);
        process.exit(1);
      }

      if (options.debug) {
        console.log("[rvx] repoRoot:", repoRoot);
        console.log("[rvx] baseEnumsPath:", baseEnumsPath);
        if (moduleDir) console.log("[rvx] moduleDir:", moduleDir);
        console.log("[rvx] enumDir:", enumDir);
        console.log("[rvx] tplRoot:", tplRoot);
        console.log("[rvx] vars:", vars);
      }

      // Generar
      ensureDir(enumDir);
      copyDir(
        tplRoot,
        enumDir,
        (filename) => mapTemplateName(filename, vars),
        (content) => makeReplacer(vars)(content)
      );

      // Export en index.ts (manteniendo contenido previo)
      // Si tu template exporta DEFAULT (recomendado):
      const exportLine = `export { ${Enum} } from "./${enumCamel}.enum";`;
      // Si tu template fuera named-only, usa:
      // const exportLine = `export { ${Enum} } from "./${enumCamel}";`;

      upsertExportLine(indexPath, exportLine);

      console.log(`✅ enum creado: ${enumDir}`);
      console.log(`🔗 Export agregado/asegurado en: ${indexPath}`);

      // Formateo con Prettier
      try {
        execSync(`npx prettier --write "${enumDir}" "${indexPath}"`, { stdio: "inherit" });
        console.log("✨ Archivos formateados con Prettier");
      } catch (err) {
        console.warn("⚠️ No se pudo formatear con Prettier:", err.message);
      }
    });
}
