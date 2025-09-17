import fs from "node:fs";
import path from "node:path";

export const ensureDir = (p) => fs.mkdirSync(p, { recursive: true });
export const exists = (p) => fs.existsSync(p);
export const write = (filePath, content) => {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, content, "utf8");
};

export function copyDir(srcDir, dstDir, mapFileName, transformContent) {
  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  ensureDir(dstDir);

  for (const e of entries) {
    const src = path.join(srcDir, e.name);
    const mappedName = mapFileName ? mapFileName(e.name) : e.name;
    const dst = path.join(dstDir, mappedName);

    if (e.isDirectory()) {
      copyDir(src, dst, mapFileName, transformContent);
    } else {
      const raw = fs.readFileSync(src, "utf8");
      const out = transformContent ? transformContent(raw) : raw;
      // quitar .hbs
      const finalDst = dst.endsWith(".hbs") ? dst.slice(0, -4) : dst;
      write(finalDst, out);
    }
  }
}

/**
 * Inserta una línea de export en index.ts si no existe. Crea index.ts si no está.
 * Mantiene el contenido existente.
 */
export function upsertExportLine(indexPath, exportLine) {
  let content = "";
  if (fs.existsSync(indexPath)) {
    content = fs.readFileSync(indexPath, "utf8");
    // ya existe
    const already = content.split(/\r?\n/).some((l) => l.trim() === exportLine.trim());
    if (already) return false; // no cambió
    // inserta al final con salto de línea
    if (!content.endsWith("\n")) content += "\n";
    content += exportLine + "\n";
  } else {
    content = exportLine + "\n";
  }
  fs.writeFileSync(indexPath, content, "utf8");
  return true; // cambió
}
