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

  public static load(modZip: ModZipReader, names: string[] = []): string[] {
    for (const name of names) Portraits.declare(name);
    const paths: string[] = [];
    for (const file in modZip.zip.files) {
      if (!file.includes('nnpc')) continue;
      const match = file.replace(/\\/g, '/').match(/(?:^|\/)(img\/ui\/nnpc\/([^/]+)\/(?:[^/]+\/)*([^/]+)\.(?:png|jpe?g|gif|webp))$/i);
      if (!match) continue;
      const [, path, folder, key] = match;
      const name = Portraits.name(folder);
      Portraits.options(name).add(key);
      if (!Portraits.paths.has(name)) Portraits.paths.set(name, new Map());
      const portraits = Portraits.paths.get(name)!;
      if (!portraits.has(key)) portraits.set(key, new Set());
      portraits.get(key)!.add(path);
      paths.push(path);
    }
    return paths;
  }

  public static scan(manager: NPCManager): void {
    for (const name of dol.setup.NPCNameList) Portraits.declare(name);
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
    if (!paths) return '';
    const { pronoun, skinShade } = dol.characters.npc[name];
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
    const paths = Portraits.paths.get(name);
    if (!paths || dol.characters.npc[name].pronoun === 'none') return keys;
    return keys.filter(key => !paths.has(key) || Portraits.resolve(name, key));
  }
}
