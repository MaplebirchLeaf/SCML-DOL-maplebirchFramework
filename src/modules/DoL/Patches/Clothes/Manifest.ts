import type { ModBootJson } from '@scml/types/sugarcube-2-ModLoader/ModLoader';
import type { MaplebirchCore } from '../../../../core';
import Diagnostics from '../../../../infra/Diagnostics';
import { isKey } from '../config';

const addon = 'ModdedClothesAddon';
type SlotFile = { key: string; filePath: string };
type AddonParams = { clothes?: SlotFile[]; patch?: string[] };

class Manifest {
  public static apply(core: MaplebirchCore): void {
    for (const name of core.modUtils.getModListNameNoAlias()) {
      const mod = core.modUtils.getMod(name);
      if (!mod) continue;
      const configs = core.services.addonPlugin.config(mod)?.params?.framework;
      if (!configs) continue;
      try {
        const entries = Array.isArray(configs) ? configs : [configs];
        const clothes = entries.map(entry => entry?.clothes).filter(entry => entry?.files !== undefined || entry?.patch !== undefined);
        if (clothes.length) this.merge(mod.bootJson, clothes);
      } catch (error) {
        core.log(`服装配置加载失败: ${name} - ${Diagnostics.message(error)}`, 'ERROR', error);
      }
    }
  }

  private static merge(boot: ModBootJson, configs: { files?: unknown; patch?: unknown }[]): void {
    const version = boot.dependenceInfo?.find(dep => dep.modName === addon)?.version;
    if (!version) throw new Error(`framework.clothes 需要声明 ${addon} 依赖`);
    const plugins = boot.addonPlugin!;
    const existing = plugins.find(plugin => plugin.modName === addon && plugin.addonName === addon);
    const params = { ...existing?.params } as AddonParams;
    for (const { files, patch } of configs) {
      if (files !== undefined) {
        const clothes = [...(params.clothes ?? [])];
        for (const item of this.files(boot, files)) {
          if (!clothes.some(entry => entry.key === item.key && entry.filePath === item.filePath)) clothes.push(item);
        }
        params.clothes = clothes;
      }
      if (patch !== undefined) {
        if (!Array.isArray(patch) || !patch.every(isKey)) throw new Error('clothes.patch 需要文件路径数组');
        params.patch = [...new Set([...(params.patch ?? []), ...patch])];
      }
    }
    if (existing) existing.params = params;
    else plugins.push({ modName: addon, addonName: addon, modVersion: version, params });
  }

  private static files(boot: ModBootJson, directory: unknown): SlotFile[] {
    if (!isKey(directory)) throw new Error('clothes.files 需要服装目录名');
    const prefix = directory.replace(/\/+$/, '') + '/';
    const slots: SlotFile[] = [];
    for (const filePath of (boot.additionFile ?? []).filter(path => path.startsWith(prefix)).sort()) {
      const match = /^([a-z][a-z_]*)\.json5?$/.exec(filePath.slice(prefix.length));
      if (match && isKey(match[1])) slots.push({ key: match[1], filePath });
    }
    if (!slots.length) throw new Error(`服装目录没有部位文件: ${prefix}`);
    return slots;
  }
}

export default Manifest;
