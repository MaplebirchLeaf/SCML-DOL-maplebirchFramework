import type { ModZipReader } from '@scml/types/sugarcube-2-ModLoader/ModZipReader';
import maplebirch from '../../../core';
import type NPCManager from '../NPC';
import dol from '../Host';
import Appearance from './Sidebar/Appearance';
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
  public static readonly appearance = Appearance;
  public static readonly pet = new NPCPet();
  public static readonly choices = Portraits.choices;
  public static readonly display = Portraits.display;
  public static readonly loadFromMod = Portraits.load;

  private static async addToSelector(manager: NPCManager, modName: string, modZip: ModZipReader, paths: string[]): Promise<void> {
    const { modInfo } = modZip;
    if (!modInfo) return;
    const files = [...new Set(paths)].filter(path => {
      if (modZip.zip.file(path)) return true;
      manager.log(`图片未找到: ${path} (模组: ${modName})`, 'WARN');
      return false;
    });
    if (!files.length) return;
    const addonPlugin = [
      {
        modName: 'BeautySelectorAddon',
        addonName: 'BeautySelectorAddon',
        modVersion: '^2.0.0',
        params: { type: `npc-sidebar:${modName}`, imgFileList: files }
      }
    ];
    const bootJson = { ...modInfo.bootJson, addonPlugin };
    await window.addonBeautySelectorAddon.registerMod('BeautySelectorAddon', { ...modInfo, bootJson }, modZip);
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
    });
    manager.core.char.use('pre', Model.preprocess, 'main');
    manager.core.char.use('post', Layers.orient, ['main', 'npc-pet-nnpc', 'npc-pet-previous']);
    manager.core.char.use(Layers.main, 'main');
    manager.core.char.use(Layers.pet('nnpc'), 'npc-pet-nnpc');
    manager.core.char.use(Layers.pet('previous'), 'npc-pet-previous');
    manager.core.tool.macro.after('updatesidebarimg', () => NPCSidebar.pet.sync());
    manager.core.on(
      ':passageend',
      () => {
        Model.refresh();
        NPCSidebar.pet.sync();
      },
      'NPC sidebar state sync'
    );
  }
}
