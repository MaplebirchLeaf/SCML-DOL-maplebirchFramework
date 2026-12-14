import type { MaplebirchCore } from '../../core';
import { TimeConstants } from '../TimeStateWeather/DateTime';
import { Translations } from '../../constants';
import characterCN from '@/assets/translations/CN/Character.yaml?raw';
import traitsCN from '@/assets/translations/CN/Traits.yaml?raw';
import characterEN from '@/assets/translations/EN/Character.yaml?raw';
import traitsEN from '@/assets/translations/EN/Traits.yaml?raw';
import dol from '../../host/DoL';
import ImageLoader from './ImageLoader';

export default class DoLIntegration {
  public constructor(private readonly core: MaplebirchCore) {}

  public install(): void {
    Object.defineProperty(window, 'loadImage', { value: ImageLoader.load, enumerable: true, writable: false, configurable: false });
    const { gui, cloudSave } = this.core.services;
    gui.gameVersion = () => dol.gameVersion;
    cloudSave.database = () => window.idb;
    cloudSave.compression = () => window.DoLSave;
    Translations.CN.push(characterCN, traitsCN);
    Translations.EN.push(characterEN, traitsEN);
    const addon = this.core.services.addonPlugin;
    const { events } = this.core.infra;
    addon.bindings.push(
      'combatListColor',
      'isPossibleLoveInterest',
      'storeNPC',
      'childBaseSpecies',
      'playerSpeciesPregnancyEnabled',
      'offspringSpecies',
      'createPregnancy',
      'getRobinLocation',
      'getBaileyLocation',
      'gwylanSchedule',
      'getKylarLocation',
      'sydneySchedule',
      'getClothingTraitOptions'
    );
    addon.constants.push('wardrobeTabGroupList', 'randomCarrierTypes');
    addon.excludedMods.add('Simple Frameworks');
    addon.blockedPassages.add('Downgrade Waiting Room');
    events.once(':addon:zones', () => this.core.tool.zone.patchModToGame());
    events.once(':addon:patch', () => this.scripts());
    this.core.tool.onInit(() => this.core.tool.zone.install());
    events.once(':addon:preload', () => this.preloadFaceStyles());
  }

  private scripts(): void {
    const loader = this.core.host.modLoader;
    const { timeStamp, year } = TimeConstants.MIN_DATE;
    loader.defineTwineAsset(
      'script',
      'game/00-framework-tools/10-time/00-time-constants.js',
      source => loader.replace(source, [[/(const\s+MIN_DATE\s*=\s*Object\.freeze\(\{\s*)timeStamp:\s*0,(\s*)year:\s*1,/, `$1timeStamp: ${timeStamp},$2year: ${year},`]], 'TimeConstants minimum date'),
      'patch'
    );
    for (const [file, code] of [
      ['game/00-framework-tools/10-time/datetime.js', 'DateTime = window.DateTime = maplebirch.dynamic.Time.patchDateTime(DateTime);'],
      ['game/03-JavaScript/05-renderer/00-canvasmodel.js', 'CanvasModel = window.CanvasModel = maplebirch.char.canvas.install(CanvasModel);'],
      ['game/03-JavaScript/weather/03-canvas/01-src/00-layer-manager.js', 'maplebirch.dynamic.Weather.bindLayers(Weather.Renderer.Layers);']
    ]) {
      loader.defineTwineAsset('script', file, source => source + '\n' + code, 'patch');
    }
    loader.defineTwineAsset(
      'script',
      'game/base-system/effect.js',
      source => loader.replace(source, [[/errors\.pushUnique\(messageKey\);/, 'if (!maplebirch.char.transformation.message(messageKey, { element, wikifier })) $&']], 'Effect'),
      'patch'
    );
  }

  private preloadFaceStyles(): void {
    const modUtils = this.core.modUtils;
    for (const modName of modUtils.getModListNameNoAlias()) {
      if (modName === 'ModI18N') continue;
      try {
        const files = modUtils.getModZip(modName)?.zip?.files;
        if (files) this.core.char.canvas.face.scan(files);
      } catch (error) {
        this.core.log(`读取 ${modName} 的人像文件失败`, 'WARN', error);
        continue;
      }
    }
  }
}
