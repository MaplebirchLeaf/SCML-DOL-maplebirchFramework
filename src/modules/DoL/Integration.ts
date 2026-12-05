import type { MaplebirchCore } from '../../core';
import dol from '../../host/DoL';
import ImageLoader from './ImageLoader';

export default class DoLIntegration {
  public constructor(private readonly core: MaplebirchCore) {}

  public install(): void {
    this.shopFilters();
    Object.defineProperty(window, 'loadImage', { value: ImageLoader.load, enumerable: true, writable: false, configurable: false });
    this.core.infra.events.once(':addon:afterPreload', () => this.preloadFaceStyles());
  }

  private shopFilters(): void {
    this.core.tool.wrap('loadFiltersMenu', next => {
      const setup = dol.setup;
      const { shopDetails } = setup;
      const shop = dol.temporary.shopLocation;
      type Stock = Record<string, { shop: string[]; type: string[] }[]>;
      const clothes: Stock = setup.clothes;
      let stock: Stock | undefined;
      for (const [slot, items] of Object.entries(clothes)) {
        for (const [index, item] of items.entries()) {
          if (!item.shop.includes(shop)) continue;
          const type = item.type.filter(key => Object.hasOwn(shopDetails, key) && shopDetails[key]);
          if (type.length === item.type.length) continue;
          stock ??= { ...clothes };
          if (stock[slot] === items) stock[slot] = items.slice();
          stock[slot][index] = { ...item, type };
        }
      }
      if (!stock) return next();
      setup.clothes = stock;
      try {
        return next();
      } finally {
        setup.clothes = clothes;
      }
    });
  }

  private preloadFaceStyles(): void {
    const modUtils = this.core.modUtils;
    for (const modName of modUtils.getModListNameNoAlias()) {
      if (modName === 'ModI18N') continue;
      try {
        const files = modUtils.getModZip(modName)?.zip?.files;
        if (files) this.core.char.faceStyleImagePaths(files);
      } catch (error) {
        this.core.log(`读取 ${modName} 的人像文件失败`, 'WARN', error);
        continue;
      }
    }
  }
}
