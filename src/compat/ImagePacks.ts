import type { TypeOrderItem } from '@scml/types/AddonMod_BeautySelector/BeautySelectorAddonType';
import dol from '../host/DoL';
import type Emitter from '../infra/Emitter';

export default class ImagePacks {
  public static install(events: Emitter): void {
    events.once(':addon:afterEarlyLoad', () => this.filterOriginalImagePack());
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
