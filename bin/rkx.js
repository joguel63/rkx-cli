#!/usr/bin/env node
import { Command } from "commander";
import { registerCommands } from "../src/commands/index.js";

const program = new Command();
program.name("rkx").description("CLI para scaffolding de React+Vite").version("1.1.0");

// Registra comandos modularizados
registerCommands(program);

program.parse(process.argv);
