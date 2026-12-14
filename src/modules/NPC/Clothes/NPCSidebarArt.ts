// ./src/modules/NPC/Clothes/NPCSidebarArt.ts

import { dataParser } from '../../../utils/data';
import { isRecord } from '../../../utils/object';
import Diagnostics from '../../../infra/Diagnostics';
import type { ModZipReader } from '@scml/types/sugarcube-2-ModLoader/ModZipReader';
import type { Condition } from '../Clothes';
import NPCManager from '../../NPC';

interface ArtLayer {
  cond?: Condition;
  zIndex?: number | string;
  img: string;
}

interface ResolvedArtLayer {
  zIndex: number | string;
  img: string;
}

type ArtPart = 'head' | 'face' | 'neck' | 'upper' | 'lower' | 'legs' | 'feet' | 'hands';

interface ArtConfig {
  key: string;
  name: string;
  body: string;
  parts: Partial<Record<ArtPart, ArtLayer[]>>;
}

export interface ResolvedArt {
  key: string;
  body: string;
  parts: Partial<Record<ArtPart, ResolvedArtLayer>>;
}

const artParts: ArtPart[] = ['head', 'face', 'neck', 'upper', 'lower', 'legs', 'feet', 'hands'];

class NPCSidebarArt {
  private static isCondition(value: unknown): value is Condition {
    return typeof value === 'boolean' || typeof value === 'string' || typeof value === 'function' || (Array.isArray(value) && value.every(NPCSidebarArt.isCondition));
  }

  private static parseLayer(value: unknown): ArtLayer | undefined {
    if (!isRecord(value) || typeof value.img !== 'string' || !value.img) return;
    if (value.cond !== undefined && !NPCSidebarArt.isCondition(value.cond)) return;
    if (value.zIndex !== undefined && typeof value.zIndex !== 'number' && typeof value.zIndex !== 'string') return;
    return {
      img: value.img,
      cond: value.cond,
      zIndex: value.zIndex
    };
  }

  private readonly configs = new Map<string, Map<string, ArtConfig>>();

  public constructor(private readonly manager: NPCManager) {}

  public async import(modName: string, modZip: ModZipReader, filePaths: string | string[]): Promise<string[]> {
    if (!modZip) {
      this.manager.log('无效的模组压缩包', 'ERROR');
      return [];
    }

    const paths = Array.isArray(filePaths) ? filePaths : [filePaths];
    const imagePaths = new Set<string>();

    for (const filePath of paths) {
      const file = modZip.zip.file(filePath);
      if (!file) continue;
      const parse = dataParser(filePath);
      if (!parse) {
        this.manager.log(`不支持的文件格式: ${filePath}`, 'WARN');
        continue;
      }
      let data: unknown;
      try {
        data = parse(await file.async('string'));
      } catch (e) {
        this.manager.log(`读取侧边栏人模配置失败: ${filePath} - ${Diagnostics.message(e)}`, 'ERROR');
        continue;
      }

      const fileName =
        filePath
          .split('/')
          .pop()
          ?.replace(/\.[^.]+$/, '') ?? 'unknown';

      const items = Array.isArray(data) ? data : [data];

      items.forEach((item, index) => {
        if (!isRecord(item) || typeof item.name !== 'string' || !item.name) {
          this.manager.log(`侧边栏人模配置条目无效: ${filePath}#${index}`, 'WARN');
          return;
        }
        const npcName = item.name.convert('title');
        const key = items.length > 1 ? `${modName}_${fileName}_${index}` : `${modName}_${fileName}`;
        const config: ArtConfig = {
          key,
          name: npcName,
          body: typeof item.body === 'string' ? item.body : '',
          parts: {}
        };

        if (config.body) imagePaths.add(config.body);

        for (const part of artParts) {
          if (!Array.isArray(item[part])) continue;
          const layers = item[part].map(NPCSidebarArt.parseLayer).filter((layer): layer is ArtLayer => layer !== undefined);
          if (layers.length !== item[part].length) this.manager.log(`侧边栏人模图层配置无效: ${filePath}#${index}.${part}`, 'WARN');
          if (!layers.length) continue;
          config.parts[part] = layers;
          for (const layer of layers) imagePaths.add(layer.img);
        }

        this.setConfig(npcName, key, config);
        const display = this.manager.Sidebar.display;
        if (!display) return;
        const displaySet = display.get(npcName) ?? new Set<string>();
        displaySet.add(key);
        display.set(npcName, displaySet);
      });
    }

    return [...imagePaths];
  }

  public has(npcName: string, key: string): boolean {
    return this.configs.get(npcName)?.has(key) ?? false;
  }

  public keys(npcName: string): string[] {
    return [...(this.configs.get(npcName)?.keys() ?? [])];
  }

  public get(npcName: string, key: string): ResolvedArt | undefined {
    const config = this.configs.get(npcName)?.get(key);
    return config ? this.resolve(config) : undefined;
  }

  public get layers() {
    const result = new Map<string, Map<string, ResolvedArt>>();
    for (const [npcName, configs] of this.configs) {
      const arts = new Map<string, ResolvedArt>();
      for (const [key, config] of configs) arts.set(key, this.resolve(config));
      result.set(npcName, arts);
    }
    return result;
  }

  private setConfig(npcName: string, key: string, config: ArtConfig): void {
    let configs = this.configs.get(npcName);
    if (!configs) {
      configs = new Map();
      this.configs.set(npcName, configs);
    }
    configs.set(key, config);
  }

  private resolve(config: ArtConfig): ResolvedArt {
    const result: ResolvedArt = {
      key: config.key,
      body: config.body,
      parts: {}
    };

    for (const part of artParts) {
      const layer = config.parts[part]?.find(item => this.manager.Clothes.matches(item.cond));
      if (!layer) continue;
      result.parts[part] = {
        zIndex: layer.zIndex ?? 'auto',
        img: layer.img
      };
    }
    return result;
  }
}

export default NPCSidebarArt;
