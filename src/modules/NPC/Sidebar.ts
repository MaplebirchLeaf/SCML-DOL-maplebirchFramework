import type { ModZipReader } from '@scml/types/sugarcube-2-ModLoader/ModZipReader';
import maplebirch from '../../core';
import type NPCManager from '../NPC';
import dol from '../../host/DoL';
import Portraits from './Sidebar/Portraits';
import Model from './Sidebar/Model';
import Layers from './Sidebar/Layers';
import NPCPet from './Sidebar/Pet';

export interface NPCSidebarBootConfig {
  clothes?: string[];
  image?: string[];
  config?: string[];
}

export default class NPCSidebar {
  public static readonly pet = new NPCPet();
  public static readonly display = Portraits.display;
  public static readonly loadFromMod = Portraits.load;

  private static async addToSelector(manager: NPCManager, modName: string, modZip: ModZipReader, paths: string[]): Promise<void> {
    const files: string[] = [];
    for (const path of paths) {
      if (!modZip.zip.file(path)) {
        manager.log(`图片未找到: ${path} (模组: ${modName})`, 'WARN');
        continue;
      }
      files.push(path);
    }
    if (!files.length) return;
    const modInfo = modZip.modInfo;
    if (!modInfo) return;
    const plugins = modInfo.bootJson?.addonPlugin;
    if (!plugins) return;
    let plugin = plugins.find(item => item.modName === 'BeautySelectorAddon' && item.addonName === 'BeautySelectorAddon');
    if (!plugin) {
      plugin = { modName: 'BeautySelectorAddon', addonName: 'BeautySelectorAddon', modVersion: '^2.0.0', params: {} };
      plugins.push(plugin);
    }
    const params = plugin.params && typeof plugin.params === 'object' && !Array.isArray(plugin.params) ? (plugin.params as Record<string, unknown>) : {};
    params.type = `npc-sidebar:${modName}`;
    params.imgFileList = files;
    plugin.params = params;
    await window.addonBeautySelectorAddon.registerMod('BeautySelectorAddon', modInfo, modZip);
  }

  public static async loadAssets(manager: NPCManager, modName: string, modZip: ModZipReader, assets: NPCSidebarBootConfig): Promise<void> {
    const { clothes, image, config } = assets;
    if (Array.isArray(clothes)) for (const path of clothes) await manager.Clothes.wardrobe.load(modName, path);
    const paths = Array.isArray(image) ? Portraits.load(modZip, image) : [];
    if (Array.isArray(config)) paths.push(...(await manager.Clothes.art.import(modName, modZip, config)));
    if (paths.length) await NPCSidebar.addToSelector(manager, modName, modZip, paths);
  }

  public static hairStyles(type: 'sides' | 'fringe') {
    const choices: Record<string, string> = {};
    const styles = type === 'sides' ? dol.setup.hairstyles.sides : dol.setup.hairstyles.fringe;
    const localized = maplebirch.services.translator.language === 'CN' && maplebirch.host.modLoader.modUtils.getModListNameNoAlias().includes('ModI18N');
    for (const style of styles) {
      const name = localized ? style.name_cap : style.name;
      choices[name.convert('title')] = style.variable;
    }
    return choices;
  }

  public static mount(manager: NPCManager): void {
    manager.core.once(':storyready', () => {
      Layers.installMask();
      Portraits.scan(manager);
      for (const npc_name of dol.setup.NPCNameList) {
        dol.variables.options.maplebirch.npcsidebar.display[npc_name] ??= 'none';
      }
    });
    manager.core.char.use('pre', Model.preprocess, 'main');
    manager.core.char.use(Layers.main, 'main');
    manager.core.char.use(Layers.pet('nnpc'), 'npc-pet-nnpc');
    manager.core.char.use(Layers.pet('previous'), 'npc-pet-previous');
    manager.core.tool.macro.after('updatesidebarimg', () => NPCSidebar.pet.sync());
    manager.core.on(
      ':passageend',
      () => {
        Model.refresh(manager);
        NPCSidebar.pet.sync();
      },
      'NPC sidebar state sync'
    );
  }
}
