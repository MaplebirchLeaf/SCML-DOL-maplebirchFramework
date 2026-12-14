# @scml-dol-maplebirch/types

[![npm version](https://img.shields.io/npm/v/@scml-dol-maplebirch/types.svg)](https://www.npmjs.com/package/@scml-dol-maplebirch/types)
[![license](https://img.shields.io/npm/l/@scml-dol-maplebirch/types.svg)](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework/blob/main/LICENSE)

TypeScript declarations for the public APIs and globals exposed by
[maplebirchFramework](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework).

This package contains declarations only. It improves editor completion and type checking for DoL mods,
but does not install or load maplebirchFramework at runtime.

## Installation

```bash
npm install --save-dev @scml-dol-maplebirch/types
```

## Configuration

Add the package to the `types` list in your mod project's `tsconfig.json`:

```json
{
  "compilerOptions": {
    "types": ["@types/twine-sugarcube", "@scml-dol-maplebirch/types"],
    "skipLibCheck": true
  }
}
```

`skipLibCheck` is currently recommended because declarations supplied by the wider ModLoader ecosystem
are not yet fully compatible with TypeScript 7's stricter declaration checks. Your own source files are
still checked normally.

If your project does not restrict `compilerOptions.types`, installing the package and importing it from
one source file is sufficient:

```ts
import type {} from '@scml-dol-maplebirch/types';
```

## Choosing an entry point

Use the package root for DoL. It includes the game modules, story bindings and typed events such as `:npcMemory`.

For a different SugarCube story that uses the shared framework, import the core declarations with a package-aware module resolver such as `bundler`.

```ts
import type { EventMap } from '@scml-dol-maplebirch/types/core';

type PassageStart = EventMap[':passagestart'];
```

Load one entry per TypeScript project. If your `types` list already includes the DoL package root, remove it before using `/core` alone. TypeScript merges global declarations from every included entry. The core declarations describe the shared services and utilities. Each game supplies its own mounted modules, events and story bindings.

## Global API

The package declares the global `maplebirch` instance and the framework's public utility globals:

```ts
maplebirch.log('module loaded', 'INFO');
maplebirch.tool.addTo('Options', 'MyModOptions');

maplebirch.on(':passagestart', passage => {
  maplebirch.log(`entered passage: ${passage.title}`, 'DEBUG');
});

const copy = clone({ enabled: true });
```

## Importing the API type

Use a type-only import when a named type is more convenient than the global declaration:

```ts
import type maplebirch from '@scml-dol-maplebirch/types';

type Maplebirch = typeof maplebirch;
```

## Version compatibility

Package versions follow maplebirchFramework versions. For the most accurate declarations, use the same
version as the framework loaded by your mod rather than relying on an unpinned latest version.

## Related dependencies

Declarations from SugarCube, ModLoader, and SC2 are installed transitively. You normally do not need to
install them separately unless your project imports those packages directly.

## License

This package, like the whole project, is dual-licensed: choose either [MIT](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework/blob/main/LICENSE) or [CC BY-NC-SA 4.0](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework/blob/main/LICENSE-CC-BY-NC-SA-4.0). Both license texts are included in the package. Third-party dependencies retain their own licenses.
