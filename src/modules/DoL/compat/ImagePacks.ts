import type { TypeOrderItem } from '@scml/types/AddonMod_BeautySelector/BeautySelectorAddonType';
import type { ModZipReader } from '@scml/types/sugarcube-2-ModLoader/ModZipReader';
import type { MaplebirchCore } from '../../../core';
import dol from '../Host';
import type Emitter from '../../../infra/Emitter';
import ModI18N from './ModI18N';

export default class ImagePacks {
  public static scan(core: MaplebirchCore, read: (zip: ModZipReader) => void): void {
    const { modUtils } = core;
    for (const name of modUtils.getModListNameNoAlias()) {
      if (name === ModI18N.id) continue;
      try {
        const zip = modUtils.getModZip(name);
        if (zip) read(zip);
      } catch (error) {
        core.log(`读取 ${name} 的图片资源失败`, 'WARN', error);
      }
    }
  }

  public static install(events: Emitter): void {
    events.once(':addon:early', () => this.filterOriginalImagePack());
    const selector = window.addonBeautySelectorAddon;
    if (!selector) return;
    let order: TypeOrderItem[] = selector.typeOrderUsed!;
    Object.defineProperty(selector, 'typeOrderUsed', {
      get() {
        return order;
      },
      set(value: TypeOrderItem[]) {
        order = value;
        if (dol.temporary?.modelclass) {
          dol.renderer.clearCaches(dol.temporary.modelclass);
          $.wiki('<<updatesidebarimg>>');
        }
      }
    });
  }

  private static filterOriginalImagePack(): void {
    const imagePack = window.modGameOriginalImagePack;
    if (!imagePack) return;
    const hasImage = (src: string) => imagePack.selfIgnoreImagePath.has(src) || imagePack.selfImg.has(src);
    const checkImageExist = imagePack.checkImageExist.bind(imagePack);
    const imageGetter = imagePack.imageGetter.bind(imagePack);
    const imgLoaderHooker = imagePack.imgLoaderHooker.bind(imagePack);
    imagePack.checkImageExist = src => (hasImage(src) ? checkImageExist(src) : false);
    imagePack.imageGetter = async src => (hasImage(src) ? imageGetter(src) : undefined);
    imagePack.imgLoaderHooker = async (src, ...args) => (hasImage(src) ? imgLoaderHooker(src, ...args) : false);
  }
}
