import type { ModZipReader } from '@scml/types/sugarcube-2-ModLoader/ModZipReader';
import type NPCManager from '../../NPC';
import dol from '../../../host/DoL';

const formats = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp']);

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

  private static options(name: string): Set<string> {
    let options = Portraits.display.get(name);
    if (!options) Portraits.display.set(name, (options = new Set()));
    return options;
  }

  public static load(modZip: ModZipReader, npc_names: string[]) {
    if (!modZip) return [];

    const paths: string[] = [];
    const root = 'img/ui/nnpc/';

    for (const name of npc_names ?? []) Portraits.declare(name);

    for (const path in modZip.zip.files) {
      const normalized = path.replace(/\\/g, '/');
      const match = normalized.match(/(?:^|\/)(img\/ui\/nnpc\/.*)$/);
      if (!match) continue;

      const file_path = match[1];
      const parts = file_path.slice(root.length).split('/').filter(Boolean);
      if (parts.length < 2) continue;

      const npc_name = Portraits.name(parts[0]);
      const file_name = parts.at(-1)!;
      const dot = file_name.lastIndexOf('.');

      if (dot <= 0) continue;
      const img_name = file_name.slice(0, dot);
      const ext = file_name.slice(dot + 1).toLowerCase();
      if (!formats.has(ext)) continue;
      Portraits.options(npc_name).add(img_name);
      if (!Portraits.paths.has(npc_name)) Portraits.paths.set(npc_name, new Map());
      const portraits = Portraits.paths.get(npc_name)!;
      if (!portraits.has(img_name)) portraits.set(img_name, new Set());
      portraits.get(img_name)!.add(file_path);
      paths.push(file_path);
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
        if (modZip) Portraits.load(modZip, []);
      } catch (error) {
        manager.log(`读取 ${modName} 的 NPC 侧边栏图片失败`, 'WARN', error);
        continue;
      }
    }
  }

  public static resolve(nnpc: Record<string, any>, selected: string): string {
    const npc = nnpc.name as string;
    const name = npc.toLowerCase();
    const flat = `img/ui/nnpc/${name}/${selected}.png`;
    const src = Portraits.paths.get(npc)?.get(selected);
    if (!src?.size) return flat;

    const pronoun = dol.characters.npc[npc].pronoun;
    const folder = pronoun === 'm' ? 'male' : pronoun === 'f' ? 'female' : '';
    const tone = nnpc.skin_type?.includes('dark') ? 'dark' : 'pale';
    const candidates = [...src].sort((a, b) => Number(!a.toLowerCase().endsWith('.png')) - Number(!b.toLowerCase().endsWith('.png')));
    const find = (base: string) => candidates.find(path => path.slice(0, path.lastIndexOf('.')).toLowerCase() === base);
    for (const dir of [name.replace(/\s+/g, '_'), name.replace(/\s+/g, '-'), name]) {
      const deep = folder && find(`img/ui/nnpc/${dir}/${folder}/${tone}/${selected}`.toLowerCase());
      if (deep) return deep;
    }
    const fallback = find(flat.slice(0, -4).toLowerCase());
    if (fallback) return fallback;
    return candidates.find(path => path.includes(`/${folder}/`)) ?? candidates[0];
  }
}
