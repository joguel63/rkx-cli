import { Command } from "commander";
import path from "node:path";
import fs from "node:fs";
import { execSync } from "node:child_process";
import { fileURLToPath } from "url";
import degit from "degit";
import * as ncu from "npm-check-updates";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const toKebab = (s) =>
  s
    .replace(/[/\\]/g, "-")
    .split(/[\s._]+|(?=[A-Z])/)
    .filter(Boolean)
    .join("-")
    .toLowerCase();

export function createReactViteCommand() {
  return new Command("create-react-vite")
    .argument("<name>", "nombre del proyecto (carpeta destino)")
    .option("--repo <slugOrUrl>", "repo base", "joguel63/react-structure")
    .option("--pm <pm>", "package manager (npm|yarn|pnpm)", "yarn")
    .option("--branch <branch>", "rama a usar", "main")
    .option("--force", "sobrescribir carpeta destino si existe", false)
    .option("--install", "correr instalación al final", false)
    .option("--no-install", "no instalar dependencias")
    .option("--debug", "verboso", false)
    .description(
      "Crea un proyecto React+Vite desde el repo base, actualiza dependencias y renombra el paquete"
    )
    .action(async (name, options) => {
      const cwd = process.cwd();
      const baseName = path.basename(name);
      const projectNameKebab = toKebab(baseName);
      const targetDir = path.isAbsolute(name) ? name : path.join(cwd, name);

      if (fs.existsSync(targetDir)) {
        if (!options.force) {
          console.error(`❌ La carpeta ya existe: ${targetDir} (usa --force para sobrescribir)`);
          process.exit(1);
        }
      } else {
        fs.mkdirSync(targetDir, { recursive: true });
      }

      const repoSpec =
        options.repo.includes("/") && !options.repo.startsWith("http")
          ? `${options.repo}#${options.branch}`
          : options.repo;

      if (options.debug) {
        console.log("[rvx] targetDir:", targetDir);
        console.log("[rvx] repoSpec:", repoSpec);
        console.log("[rvx] pm:", options.pm);
      }

      // 1) Descargar el repo base sin .git
      try {
        const emitter = degit(repoSpec, { cache: false, force: true, verbose: options.debug });
        await emitter.clone(targetDir);
      } catch (err) {
        console.error("❌ Error al clonar con degit:", err.message);
        process.exit(1);
      }

      // 2) Actualizar package.json: name y (opcionalmente) version
      const pkgPath = path.join(targetDir, "package.json");
      if (!fs.existsSync(pkgPath)) {
        console.error(`❌ No se encontró package.json en ${pkgPath}`);
        process.exit(1);
      }
      const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
      pkg.name = projectNameKebab;
      // Si quieres reiniciar version:
      // pkg.version = "0.1.0";
      fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n", "utf8");

      // 3) Subir versiones con npm-check-updates (ncu)
      try {
        await ncu.run({
          packageFile: pkgPath,
          upgrade: true,
          target: "latest", // puedes usar 'newest' para ignorar dist-tags
          reject: [], // aquí puedes bloquear paquetes si no quieres que suban
          jsonUpgraded: false,
        });
      } catch (err) {
        console.warn("⚠️ ncu falló al actualizar versiones:", err.message);
      }

      // 4) Instalar dependencias (opcional)
      if (options.install) {
        try {
          const pm = String(options.pm || "npm").toLowerCase();
          const cmd = pm === "yarn" ? "yarn" : pm === "pnpm" ? "pnpm install" : "npm install";
          console.log(`📦 Instalando dependencias con: ${cmd}`);
          execSync(cmd, { stdio: "inherit", cwd: targetDir });
        } catch (err) {
          console.warn("⚠️ Falló la instalación de dependencias:", err.message);
        }
      }

      // 5) Init git (opcional pero útil)
      try {
        execSync("git init", { stdio: "ignore", cwd: targetDir });
        execSync("git add .", { stdio: "ignore", cwd: targetDir });
        execSync('git commit -m "chore: bootstrap with rvx create-react-vite"', {
          stdio: "ignore",
          cwd: targetDir,
        });
      } catch {
        // no crítico
      }

      console.log(`✅ Proyecto creado en: ${targetDir}`);
      console.log("👉 Siguiente paso:");
      console.log(`   cd ${path.relative(cwd, targetDir) || "."}`);
      console.log(
        `   ${
          options.pm === "yarn" ? "yarn install" : options.pm === "pnpm" ? "pnpm install" : "npm install"
        }`
      );
      console.log(
        `   ${
          options.pm === "yarn" ? "yarn dev" : options.pm === "pnpm" ? "pnpm dev" : "npm run dev"
        }`
      );
    });
}
