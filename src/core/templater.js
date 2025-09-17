export function makeReplacer(vars) {
  // reemplaza {{Var}} dentro del archivo
  return (content) =>
    content.replace(/{{\s*([A-Za-z0-9_]+)\s*}}/g, (_, k) =>
      k in vars ? String(vars[k]) : `{{${k}}}`
    );
}

// reemplaza placeholders en nombres de archivos/carpetas
export function mapTemplateName(name, vars) {
  return (
    name
      // módulo
      .replaceAll("__Module__", vars.Module ?? "")
      .replaceAll("__moduleKebab__", vars.moduleKebab ?? "")
      .replaceAll("__moduleCamel__", vars.moduleCamel ?? "")
      // componente
      .replaceAll("__Component__", vars.Component ?? "")
      .replaceAll("__componentKebab__", vars.componentKebab ?? "")
      .replaceAll("__componentCamel__", vars.componentCamel ?? "")
      // hook
      .replaceAll("__Hook__", vars.Hook ?? "")
      .replaceAll("__hookKebab__", vars.hookKebab ?? "")
      .replaceAll("__hookCamel__", vars.hookCamel ?? "")
      // type
      .replaceAll("__Type__", vars.Type ?? "")
      .replaceAll("__typeKebab__", vars.typeKebab ?? "")
      .replaceAll("__typeCamel__", vars.typeCamel ?? "")
      // enum
      .replaceAll("__Enum__", vars.Enum ?? "")
      .replaceAll("__enumKebab__", vars.enumKebab ?? "")
      .replaceAll("__enumCamel__", vars.enumCamel ?? "")
  );
}

export function makeConditional(flags) {
  return (content) => {
    let out = content;

    // Bloques HR
    out = out.replace(
      /(^[ \t]*\/\/\s*#if\s+HR[\s\S]*?^[ \t]*\/\/\s*#endif\s*$)|((?:\/\*\s*#if\s+HR\s*\*\/)[\s\S]*?(?:\/\*\s*#endif\s*\*\/))/gm,
      (m) => (flags.hr ? stripIfMarkers(m) : "")
    );

    // Bloques !HR
    out = out.replace(
      /(^[ \t]*\/\/\s*#if\s+!HR[\s\S]*?^[ \t]*\/\/\s*#endif\s*$)|((?:\/\*\s*#if\s+!HR\s*\*\/)[\s\S]*?(?:\/\*\s*#endif\s*\*\/))/gm,
      (m) => (flags.hr ? "" : stripIfMarkers(m))
    );

    // 🔧 Limpieza extra
    out = out
      .replace(/^\s*\{\s*\}\s*$/gm, "") // quita {} sueltos en JSX
      .replace(/\n{3,}/g, "\n\n") // colapsa >2 saltos a solo 2
      .replace(/[ \t]+$/gm, ""); // quita espacios al final de cada línea

    return out.trimEnd() + "\n"; // asegura salto de línea final
  };
}

function stripIfMarkers(block) {
  // elimina las líneas de #if/#endif dejando solo el cuerpo
  return block
    .replace(/^[ \t]*\/\/\s*#if\s+!?HR\s*\r?\n?/gm, "")
    .replace(/^[ \t]*\/\/\s*#endif\s*\r?\n?/gm, "")
    .replace(/\/\*\s*#if\s+!?HR\s*\*\//gm, "")
    .replace(/\/\*\s*#endif\s*\*\//gm, "");
}
