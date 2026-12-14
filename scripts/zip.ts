import path from 'node:path';
import { glob, readFile, readdir } from 'node:fs/promises';
import { readPackageJSON } from 'pkg-types';
import AdmZip from 'adm-zip';
import { collectThirdPartyNotices } from './notices';

interface BootOptions {
  alias: string[];
  dependenceInfo: Array<{ modName: string; version: string }>;
}

export interface PackageInfo extends BootOptions {
  nickName: { en: string; cn: string };
  name: string;
  version: string;
  baseName: string;
}

export interface PackageAsset {
  fileName: string;
  buffer: Buffer;
}

async function declarationFiles(directory: string, base = directory): Promise<string[]> {
  const files: string[] = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const filePath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await declarationFiles(filePath, base)));
    else if (entry.isFile() && entry.name.endsWith('.d.ts')) files.push(path.relative(base, filePath));
  }
  return files.sort((first, second) => first.localeCompare(second, 'en'));
}

export async function resolvePackageInfo(rootDir: string): Promise<PackageInfo> {
  const pkg = await readPackageJSON(rootDir);
  if (!pkg?.name) throw new Error('package.json missing name');
  if (!pkg?.version) throw new Error('package.json missing version');

  const scml = pkg.scml as Pick<PackageInfo, 'nickName' | 'dependenceInfo'> | undefined;
  if (!scml) throw new Error('package.json missing scml');
  const alias: string[] = [];
  const dependenceInfo = [...scml.dependenceInfo];
  for await (const file of glob('src/modules/*/boot.json', { cwd: rootDir })) {
    const options: Partial<BootOptions> = JSON.parse(await readFile(path.join(rootDir, file), 'utf8'));
    alias.push(...(options.alias ?? []));
    dependenceInfo.push(...(options.dependenceInfo ?? []));
  }

  const game = dependenceInfo.find(dep => dep.modName === 'GameVersion');
  const version = game?.version.match(/\d+(\.\d+)*/)?.[0];
  if (game && !version) throw new Error(`Invalid GameVersion: ${game.version}`);

  return {
    name: pkg.name,
    version: pkg.version,
    nickName: scml.nickName,
    alias,
    dependenceInfo,
    baseName: [pkg.name, version, `v${pkg.version}`].filter(Boolean).join('-')
  };
}

export function devZipFileName(name: string, version: string): string {
  return `${name}-${version}.mod.zip`;
}

async function packageFiles(rootDir: string): Promise<Map<string, Buffer>> {
  const distDir = path.join(rootDir, 'dist');

  const { name, version, nickName, alias, dependenceInfo } = await resolvePackageInfo(rootDir);

  const additionFiles = ['LICENSE', 'LICENSE-CC-BY-NC-SA-4.0', 'README.md', 'THIRD_PARTY_NOTICES'];
  const notices = await readFile(path.join(rootDir, 'THIRD_PARTY_NOTICES'));
  if (!notices.equals(Buffer.from(await collectThirdPartyNotices(rootDir)))) throw new Error('THIRD_PARTY_NOTICES is outdated; run bun run notices');
  const boot = {
    name,
    nickName,
    alias,
    version,
    styleFileList: [],
    tweeFileList: [],
    imgFileList: [],
    scriptFileList: [],
    scriptFileList_inject_early: ['dist/inject_early.js'],
    scriptFileList_earlyload: [],
    scriptFileList_preload: [],
    additionFile: additionFiles,
    additionBinaryFile: [],
    additionDir: [],
    addonPlugin: [],
    dependenceInfo
  };

  const files = new Map([
    ['LICENSE', await readFile(path.join(rootDir, 'LICENSE'))],
    ['LICENSE-CC-BY-NC-SA-4.0', await readFile(path.join(rootDir, 'LICENSE-CC-BY-NC-SA-4.0'))],
    ['README.md', await readFile(path.join(rootDir, 'README.md'))],
    ['THIRD_PARTY_NOTICES', notices],
    ['boot.json', Buffer.from(JSON.stringify(boot, null, 2))],
    ['dist/inject_early.js', await readFile(path.join(distDir, 'inject_early.js'))]
  ]);

  const declarations = await declarationFiles(distDir);
  if (!declarations.includes('maplebirch.d.ts')) throw new Error('dist/maplebirch.d.ts is missing; run bun run types');
  for (const file of declarations) files.set(`dist/${file}`, await readFile(path.join(distDir, file)));
  return files;
}

export async function createZip(rootDir: string): Promise<Buffer> {
  const files = await packageFiles(rootDir);
  const zip = new AdmZip();
  for (const [name, data] of [...files].sort(([first], [second]) => first.localeCompare(second, 'en'))) zip.addFile(name, data);
  for (const entry of zip.getEntries()) entry.header.time = new Date(1980, 0, 1);
  return zip.toBuffer();
}

export async function verifyZip(rootDir: string, archive: Buffer): Promise<void> {
  const files = await packageFiles(rootDir);
  const entries = new AdmZip(archive).getEntries();
  const actual = entries.map(entry => entry.entryName);
  const expected = [...files.keys()].sort((first, second) => first.localeCompare(second, 'en'));
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error(`ZIP contents mismatch: expected ${expected.join(', ')}, got ${actual.join(', ')}`);
  for (const entry of entries) {
    if (!files.get(entry.entryName)!.equals(entry.getData())) throw new Error(`ZIP file differs from source: ${entry.entryName}`);
  }
}

export async function createZipPackage(rootDir: string): Promise<PackageAsset> {
  const info = await resolvePackageInfo(rootDir);
  return {
    fileName: `${info.baseName}.mod.zip`,
    buffer: await createZip(rootDir)
  };
}
