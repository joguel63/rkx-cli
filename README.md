# rkx-cli React toolKit eXtend

CLI tool to facilitate the creation of components, hooks, modules, enums, and types in React projects with a modular architecture.

## Features
- Component generation
- Custom hook creation
- Full module generation with recommended structure
- Support for enums and TypeScript types
- Customizable templates using Handlebars

## Installation

Clone the repository and navigate to the `rkx-cli` directory:

```bash
# Clone the repository
# cd tools/rkx-cli
npm install
```

## Usage

Run the main command to see the available options:

```bash
rkx --help
```

### Available commands
- `create-component` — Creates a new component
- `create-hook` — Creates a new hook
- `create-module` — Creates a new module
- `create-enum` — Creates a new enum
- `create-type` — Creates a new type
- `create-react-vite` — Initializes a base React + Vite project

Example to create a component:

```bash
rkx create-component MyComponent
```

## Folder structure

- `src/commands/` — Available CLI commands
- `src/core/` — Core logic and utilities
- `templates/` — Handlebars templates for code generation

## Customization
You can modify or add templates in the `templates/` folder to adapt code generation to your needs.

## License

See the LICENSE file for more details.
