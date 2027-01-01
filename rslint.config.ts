import { defineConfig, js, ts } from '@rslint/core';

export default defineConfig([
  js.configs.recommended,
  ts.configs.recommended,
  {
    plugins: ['unicorn'],
    languageOptions: { parserOptions: { project: ['./tsconfig.json', './tsconfig.worker.json'] } },
    rules: {
      'no-unreachable': 'error',
      'no-unsafe-negation': 'error',
      'unicorn/no-invalid-remove-event-listener': 'error',
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error'
    }
  },
  {
    files: [
      'src/modules/DoL/{Character,NPC,Story,Variables,global.d,Dynamic/Weather,compat/SimpleFrameworks}.ts',
      'src/modules/DoL/Character/{Canvas,Canvas/Hair,Clothes/Slots,Transformation}.ts',
      'src/modules/DoL/NPC/{Fluids,Sidebar/{Appearance,Layers,Model,Outfit,Pet}}.ts',
      'src/modules/ToolCollection/Console.ts'
    ],
    rules: { '@typescript-eslint/no-explicit-any': 'off' }
  },
  {
    files: ['src/core.ts', 'src/types/global.d.ts', 'src/modules/DoL/global.d.ts'],
    rules: { '@typescript-eslint/no-empty-object-type': ['error', { allowWithName: '^(Extensions|Maplebirch(Services|Addon|Extensions|Events|Story))$' }] }
  }
]);
