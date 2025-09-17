import { Command } from "commander";
import { execSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "url";
import { makeConditional, makeReplacer, mapTemplateName } from "../core/templater.js";
import { toCamel, toKebab, toPascal } from "../utils/casing.js";
import { findRepoRoot } from "../utils/findRoot.js";
import { copyDir, exists } from "../utils/fsx.js";

export function createModuleCommand() {
  return new Command("create-module")
    .argument("<name>", "nombre del módulo (billing, user-profile, etc.)")
    .option("-p, --path <path>", "ruta base", "src/modules")
    .option("-t, --template <name>", "template a usar", "module")
    .option("--hr", "usar @nelumbo/hr-core", false)
    .option("--force", "sobrescribir si existe", false)
    .option("--debug", "imprimir rutas utilizadas", false)
    .description("Crea un módulo basado en un template")
    .action((name, options) => {
      const repoRoot = findRepoRoot();

      const Module = toPascal(name);
      const moduleKebab = toKebab(name);
      const moduleCamel = toCamel(name);

      const vars = { Module, moduleKebab, moduleCamel };
      const flags = { hr: Boolean(options.hr) }; // ← options, no opts

      const basePath = path.isAbsolute(options.path)
        ? options.path
        : path.join(repoRoot, options.path);

      // Si tus templates usan raíz __moduleCamel__/,
      // este será el destino esperado:
      const dstRoot = path.join(basePath, moduleCamel); // ← camelCase para carpetas

      if (exists(dstRoot) && !options.force) {
        console.error(`❌ Ya existe: ${dstRoot} (usa --force para sobrescribir)`);
        process.exit(1);
      }

      const __filename = fileURLToPath(import.meta.url);
      const __dirname = path.dirname(__filename);

      const tplRoot = path.join(__dirname, "..", "..", "templates", options.template);

      // 1) condicionales (#if HR / #if !HR), 2) placeholders {{Module}}…,
      // 3) nombres __moduleCamel__/__Module__/__moduleKebab__
      const transform = (content) => makeReplacer(vars)(makeConditional(flags)(content));

      if (options.debug) {
        console.log("[rvx] repoRoot:", repoRoot);
        console.log("[rvx] basePath:", basePath);
        console.log("[rvx] tplRoot:", tplRoot);
        console.log("[rvx] dstRoot:", dstRoot);
        console.log("[rvx] vars:", vars, "flags:", flags);
      }

      copyDir(
        tplRoot,
        basePath, // copiamos el template sobre la ruta base
        (filename) => mapTemplateName(filename, vars),
        transform
      );

      console.log(`✅ Módulo creado: ${dstRoot}`);

      try {
        // Ejecuta Prettier sobre la carpeta recién creada
        execSync(`npx prettier --write "${dstRoot}"`, { stdio: "inherit" });
        console.log("✨ Archivos formateados con Prettier");
      } catch (err) {
        console.warn("⚠️ No se pudo formatear con Prettier:", err.message);
      }
    });
}
