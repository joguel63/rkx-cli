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
 * Crea un componente React.
 * Por defecto: src/core/components
 * Si se pasa --module, crea en: src/modules/<moduleCamel>/components
 * y actualiza/crea el index.ts correspondiente.
 */
export function createComponentCommand() {
  return new Command("create-component")
    .argument("<name>", "nombre del componente (recomendado camelCase: buttonCard)")
    .option("-m, --module <name>", "módulo destino (opcional)")
    .option("-p, --path <path>", "ruta base de componentes", "src/core/components")
    .option("-t, --template <name>", "template a usar", "component")
    .option("--force", "sobrescribir si ya existe", false)
    .option("--debug", "imprimir rutas utilizadas", false)
    .action((name, options) => {
      const repoRoot = findRepoRoot();

      // Nombres derivados
      const Component = toPascal(name);
      const componentKebab = toKebab(name);
      const componentCamel = toCamel(name);
      const vars = { Component, componentKebab, componentCamel };

      // Resolver carpeta base de componentes
      let baseComponentsPath;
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
        baseComponentsPath = path.join(moduleDir, "components");
      } else {
        // sin --module: usar --path (relativo al repo si no es absoluto)
        baseComponentsPath = path.isAbsolute(options.path)
          ? options.path
          : path.join(repoRoot, options.path);
      }

      const componentDir = path.join(baseComponentsPath, componentCamel); // carpetas en camelCase
      const indexPath = path.join(baseComponentsPath, "index.ts");

      const tplRoot = path.join(__dirname, "..", "..", "templates", options.template);

      // Chequeo de colisión
      if (exists(componentDir) && !options.force) {
        console.error(
          `❌ Ya existe el componente: ${componentDir} (usa --force para sobrescribir)`
        );
        process.exit(1);
      }

      if (options.debug) {
        console.log("[rvx] repoRoot:", repoRoot);
        console.log("[rvx] baseComponentsPath:", baseComponentsPath);
        if (moduleDir) console.log("[rvx] moduleDir:", moduleDir);
        console.log("[rvx] componentDir:", componentDir);
        console.log("[rvx] tplRoot:", tplRoot);
        console.log("[rvx] vars:", vars);
      }

      // Generar
      ensureDir(componentDir);
      copyDir(
        tplRoot,
        componentDir,
        (filename) => mapTemplateName(filename, vars),
        (content) => makeReplacer(vars)(content)
      );

      // Export en index.ts (manteniendo contenido previo)
      // Si tu template exporta DEFAULT (recomendado):
      const exportLine = `export { ${Component} } from "./${componentCamel}";`;
      // Si tu template fuera named-only, usa:
      // const exportLine = `export { ${Component} } from "./${componentCamel}";`;

      upsertExportLine(indexPath, exportLine);

      console.log(`✅ Componente creado: ${componentDir}`);
      console.log(`🔗 Export agregado/asegurado en: ${indexPath}`);

      // Formateo con Prettier
      try {
        execSync(`npx prettier --write "${componentDir}" "${indexPath}"`, { stdio: "inherit" });
        console.log("✨ Archivos formateados con Prettier");
      } catch (err) {
        console.warn("⚠️ No se pudo formatear con Prettier:", err.message);
      }
    });
}
