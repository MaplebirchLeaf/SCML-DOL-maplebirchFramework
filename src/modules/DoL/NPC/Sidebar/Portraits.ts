import type { ModZipReader } from '@scml/types/sugarcube-2-ModLoader/ModZipReader';
import type NPCManager from '../../NPC';
import dol from '../../Host';

export default class Portraits {
  private static readonly names = new Map<string, string>();
  private static readonly paths = new Map<string, Map<string, Set<string>>>();
  public static readonly display = new Map<string, Set<string>>();

  private static declare(name: string): void {
    Portraits.names.set(name.toLowerCase(), name);
    Portraits.options(name);
  }

  private static name(folder: string): string {
    const key = folder.toLowerCase();
    const spaced = key.replace(/[_-]/g, ' ');
    return Portraits.names.get(key) ?? Portraits.names.get(spaced) ?? spaced.convert('title');
  }

  public static options(name: string): Set<string> {
    let options = Portraits.display.get(name);
    if (!options) Portraits.display.set(name, (options = new Set()));
    return options;
  }

  public static parse(file: string) {
    const normalized = file.replace(/\\/g, '/');
    if (normalized.startsWith('__MACOSX/') || normalized.includes('../') || normalized.includes('/.')) return;
    const match = normalized.match(/(?:^|\/)(img\/ui\/nnpc\/([^/]+)\/(?:[^/]+\/)*([^/]+)\.(?:png|jpe?g|gif|webp))$/i);
    if (!match) return;
    const [, path, folder, key] = match;
    return { path, name: Portraits.name(folder), key };
  }

  public static index(files: Iterable<string>): string[] {
    const paths: string[] = [];
    for (const file of files) {
      if (!file.includes('nnpc')) continue;
      const entry = Portraits.parse(file);
      if (!entry) continue;
      const { path, name, key } = entry;
      Portraits.options(name).add(key);
      if (!Portraits.paths.has(name)) Portraits.paths.set(name, new Map());
      const portraits = Portraits.paths.get(name)!;
      if (!portraits.has(key)) portraits.set(key, new Set());
      portraits.get(key)!.add(path);
      paths.push(path);
    }
    return paths;
  }

  public static load(modZip: ModZipReader, names: string[] = []): string[] {
    for (const name of names) Portraits.declare(name);
    return Portraits.index(Object.keys(modZip.zip.files));
  }

  public static scan(manager: NPCManager): void {
    for (const name of dol.setup.NPCNameList) Portraits.declare(name);
    Portraits.index(manager.core.char.canvas.images.keys());
    const { modUtils } = manager.core.host.modLoader;
    for (const modName of modUtils.getModListNameNoAlias()) {
      if (modName === 'ModI18N') continue;
      try {
        const modZip = modUtils.getModZip(modName);
        if (modZip) Portraits.load(modZip);
      } catch (error) {
        manager.log(`读取 ${modName} 的 NPC 侧边栏图片失败`, 'WARN', error);
      }
    }
  }

  public static resolve(name: string, key: string): string {
    const paths = Portraits.paths.get(name)?.get(key);
    const npc = dol.characters.npc[name];
    if (!paths || !npc) return '';
    const { pronoun, skinShade } = npc;
    const folder = pronoun === 'm' ? 'male' : pronoun === 'f' ? 'female' : '';
    const tone = skinShade === 'dark' ? 'dark' : 'pale';
    let best = '';
    let rank = 0;
    for (const path of paths) {
      const [, gender, shade] = path.toLowerCase().split('/').slice(3, -1);
      if (gender && gender !== folder) continue;
      const score = (gender ? (shade === tone ? 6 : 2) : 4) + Number(path.endsWith('.png'));
      if (score > rank) {
        best = path;
        rank = score;
      }
    }
    return best;
  }

  public static *candidates(name: string, selected?: string): Generator<string> {
    const options = Portraits.display.get(name);
    if (!options || selected === 'none') return;
    if (selected && options.has(selected)) yield selected;
    for (const key of options) if (key !== selected) yield key;
  }

  public static choices(name: string): string[] {
    const keys = [...Portraits.candidates(name)];
    if (!keys.length) return keys;
    const npc = dol.characters.npc[name];
    if (!npc) return [];
    const paths = Portraits.paths.get(name);
    if (!paths || npc.pronoun === 'none') return keys;
    return keys.filter(key => !paths.has(key) || Portraits.resolve(name, key));
  }
}
