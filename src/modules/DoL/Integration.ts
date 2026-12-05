import type { MaplebirchCore } from '../../core';
import ImageLoader from './ImageLoader';

export default class DoLIntegration {
  public constructor(private readonly core: MaplebirchCore) {}

  public install(): void {
    Object.defineProperty(window, 'loadImage', { value: ImageLoader.load, enumerable: true, writable: false, configurable: false });
    this.core.infra.events.once(':addon:afterPreload', () => this.preloadFaceStyles());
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
