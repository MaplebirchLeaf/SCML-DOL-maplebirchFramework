import path from 'node:path';
import { defineConfig } from '@rslib/core';

const rootDir = import.meta.dirname;

export default defineConfig({
  lib: [{ id: 'maplebirch', format: 'iife', dts: true }],
  source: {
    entry: { maplebirch: './src/index.ts' },
    assetsInclude: [/\.twee$/, /\.ya?ml$/],
    tsconfigPath: './tsconfig.types.json'
  },
  resolve: {
    alias: { '@': path.resolve(rootDir, 'src') },
    aliasStrategy: 'prefer-alias'
  },
  output: {
    target: 'web',
    copy: [{ from: '**/global.d.ts', context: path.resolve(rootDir, 'src'), to: '[path][name][ext]' }],
    filename: { js: 'inject_early.js' },
    cleanDistPath: true,
    sourceMap: false,
    legalComments: 'none',
    overrideBrowserslist: ['> 0.5%', 'not dead', 'not ie 11'],
    minify: {
      js: true,
      css: false,
      jsOptions: {
        minimizerOptions: {
          compress: { passes: 3 },
          format: { comments: false },
          mangle: { keep_classnames: true, toplevel: true },
          ecma: 2022
        }
      }
    }
  },
  tools: {
    rspack: {
      output: { library: { name: 'maplebirch', type: 'window', export: 'default' } }
    }
  }
});
