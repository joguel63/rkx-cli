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
 * Crea un hook React.
 * Por defecto: src/core/hooks
 * Si se pasa --module, crea en: src/modules/<moduleCamel>/hooks
 * y actualiza/crea el index.ts correspondiente.
 */
export function createHookCommand() {
  return new Command("create-hook")
    .argument("<name>", "nombre del hook (recomendado camelCase: buttonCard)")
    .option("-m, --module <name>", "módulo destino (opcional)")
    .option("-p, --path <path>", "ruta base de hooks", "src/core")
    .option("-t, --template <name>", "template a usar", "hook")
    .option("--force", "sobrescribir si ya existe", false)
    .option("--debug", "imprimir rutas utilizadas", false)
    .description("Crea un hook React y lo exporta en index.ts")
    .action((name, options) => {
      const repoRoot = findRepoRoot();

      // Nombres derivados
      const Hook = toPascal(name);
      const hookKebab = toKebab(name);
      const hookCamel = toCamel(name);
      const vars = { Hook, hookKebab, hookCamel };

      // Resolver carpeta base de hooks
      let baseHooksPath;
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
        baseHooksPath = moduleDir;
        // baseHooksPath = path.join(moduleDir, "hooks");
      } else {
        // sin --module: usar --path (relativo al repo si no es absoluto)
        baseHooksPath = path.isAbsolute(options.path)
          ? options.path
          : path.join(repoRoot, options.path);
      }

      const hookDir = path.join(baseHooksPath, "hooks");
      const indexHookPath = path.join(hookDir, "index.ts");

      const typeDir = path.join(baseHooksPath, "types", "hooks");
      const indexTypePath = path.join(baseHooksPath, "types", "index.ts");

      const tplRoot = path.join(__dirname, "..", "..", "templates", options.template);

      // Chequeo de colisión
      if (exists(`${hookDir}/${hookCamel}.hook.ts`) && !options.force) {
        console.error(`❌ Ya existe el hook: ${hookDir} (usa --force para sobrescribir)`);
        process.exit(1);
      }

      if (options.debug) {
        console.log("[rvx] repoRoot:", repoRoot);
        console.log("[rvx] baseHooksPath:", baseHooksPath);
        if (moduleDir) console.log("[rvx] moduleDir:", moduleDir);
        console.log("[rvx] hookDir:", hookDir);
        console.log("[rvx] tplRoot:", tplRoot);
        console.log("[rvx] vars:", vars);
      }

      // Generar hook
      ensureDir(hookDir);
      copyDir(
        `${tplRoot}/hook`,
        hookDir,
        (filename) => mapTemplateName(filename, vars),
        (content) => makeReplacer(vars)(content)
      );

      // Export en index.ts (manteniendo contenido previo)
      const exportLine = `export { ${hookCamel} } from "./${hookCamel}.hook";`;

      upsertExportLine(indexHookPath, exportLine);

      console.log(`✅ hook creado: ${hookDir}`);
      console.log(`🔗 Export agregado/asegurado en: ${indexHookPath}`);

      // Generar types
      ensureDir(typeDir);
      copyDir(
        `${tplRoot}/type`,
        typeDir,
        (filename) => mapTemplateName(filename, vars),
        (content) => makeReplacer(vars)(content)
      );
      const exportTypeLine = `export * from "./hooks/${hookCamel}.type";`;
      upsertExportLine(indexTypePath, exportTypeLine);
      console.log(`✅ types creados: ${typeDir}`);
      console.log(`🔗 Export agregado/asegurado en: ${indexTypePath}`);

      // Formateo con Prettier
      try {
        execSync(`npx prettier --write "${hookDir}" "${indexHookPath}"`, { stdio: "inherit" });
        if (exists(typeDir)) {
          execSync(`npx prettier --write "${typeDir}" "${indexTypePath}"`, { stdio: "inherit" });
        }
        console.log("✨ Archivos formateados con Prettier");
      } catch (err) {
        console.warn("⚠️ No se pudo formatear con Prettier:", err.message);
      }
    });
}
