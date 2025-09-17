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
 * Crea un type React.
 * Por defecto: src/core/types
 * Si se pasa --module, crea en: src/modules/<moduleCamel>/types
 * y actualiza/crea el index.ts correspondiente.
 */
export function createTypeCommand() {
  return new Command("create-type")
    .argument("<name>", "nombre del type (recomendado camelCase: buttonCard)")
    .option("-m, --module <name>", "módulo destino (opcional)")
    .option("-p, --path <path>", "ruta base de types", "src/core/types")
    .option("-t, --template <name>", "template a usar", "type")
    .option("--force", "sobrescribir si ya existe", false)
    .option("--debug", "imprimir rutas utilizadas", false)
    .description("Crea un type y lo exporta en index.ts")
    .action((name, options) => {
      const repoRoot = findRepoRoot();

      // Nombres derivados
      const Type = toPascal(name);
      const typeKebab = toKebab(name);
      const typeCamel = toCamel(name);
      const vars = { Type, typeKebab, typeCamel };

      // Resolver carpeta base de types
      let baseTypesPath;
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
        baseTypesPath = path.join(moduleDir, "types");
      } else {
        // sin --module: usar --path (relativo al repo si no es absoluto)
        baseTypesPath = path.isAbsolute(options.path)
          ? options.path
          : path.join(repoRoot, options.path);
      }

      const typeDir = baseTypesPath;
      const indexPath = path.join(baseTypesPath, "index.ts");

      const tplRoot = path.join(__dirname, "..", "..", "templates", options.template);

      const filePath = path.join(typeDir, `${typeCamel}.type.ts`);
      // Chequeo de colisión
      if (exists(filePath) && !options.force) {
        console.error(`❌ Ya existe el type: ${filePath} (usa --force para sobrescribir)`);
        process.exit(1);
      }

      if (options.debug) {
        console.log("[rvx] repoRoot:", repoRoot);
        console.log("[rvx] baseTypesPath:", baseTypesPath);
        if (moduleDir) console.log("[rvx] moduleDir:", moduleDir);
        console.log("[rvx] typeDir:", typeDir);
        console.log("[rvx] tplRoot:", tplRoot);
        console.log("[rvx] vars:", vars);
      }

      // Generar
      ensureDir(typeDir);
      copyDir(
        tplRoot,
        typeDir,
        (filename) => mapTemplateName(filename, vars),
        (content) => makeReplacer(vars)(content)
      );

      // Export en index.ts (manteniendo contenido previo)
      // Si tu template exporta DEFAULT (recomendado):
      const exportLine = `export { type ${Type} } from "./${typeCamel}.type";`;

      upsertExportLine(indexPath, exportLine);

      console.log(`✅ type creado: ${typeDir}`);
      console.log(`🔗 Export agregado/asegurado en: ${indexPath}`);

      // Formateo con Prettier
      try {
        execSync(`npx prettier --write "${typeDir}" "${indexPath}"`, { stdio: "inherit" });
        console.log("✨ Archivos formateados con Prettier");
      } catch (err) {
        console.warn("⚠️ No se pudo formatear con Prettier:", err.message);
      }
    });
}
