import { createComponentCommand } from "./create-component.js";
import { createEnumCommand } from "./create-enum.js";
import { createHookCommand } from "./create-hook.js";
import { createModuleCommand } from "./create-module.js";
import { createTypeCommand } from "./create-type.js";
import { createReactViteCommand } from "./create-react-vite.js";

export function registerCommands(program) {
  program.addCommand(createModuleCommand());
  program.addCommand(createComponentCommand());
  program.addCommand(createHookCommand());
  program.addCommand(createEnumCommand());
  program.addCommand(createTypeCommand());
  program.addCommand(createReactViteCommand());
}
