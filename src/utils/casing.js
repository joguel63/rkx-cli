export const toPascal = (s) =>
  s
    .replace(/[/\\]/g, "-") // normaliza separadores
    .split(/[-_\s]/) // corta por -, _, espacios
    .filter(Boolean) // elimina vacíos
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1)) // conserva casing interno
    .join("");

export const toKebab = (s) =>
  s
    .replace(/[/\\]/g, "-")
    .split(/[-_\s]/)
    .filter(Boolean)
    .map((p) => p.toLowerCase())
    .join("-");

export const toCamel = (s) => {
  const pascal = toPascal(s);
  return pascal.charAt(0).toLowerCase() + pascal.slice(1);
};
