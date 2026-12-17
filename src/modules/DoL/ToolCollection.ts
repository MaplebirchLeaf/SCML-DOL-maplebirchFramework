import type { MaplebirchCore } from '../../core';
import { lanSwitch } from './ToolCollection/Macros/lanSwitch';
import Overlay from './ToolCollection/Overlay';
import Widgets from './ToolCollection/Macros/Widgets';
import ModI18N from './compat/ModI18N';
import dol from './Host';
import ToolCollection from '../ToolCollection';
import DoLConsole from './ToolCollection/Console';
import DoLMacros from './ToolCollection/Macros';
import DoLPatches, { type Patches } from './ToolCollection/Patches';
import Config, { type FrameworkConfig } from './ToolCollection/Config';
import Menus from './ToolCollection/Menus';
import { zones, specialWidget, defaultData, locationPassage, widgetPassage } from './ToolCollection/Zones';

export type { FrameworkConfig, Patches };
export type { FoodstuffConfig, FoodstuffItem } from './ToolCollection/Patches/Foodstuff';
export type { FishConfig, FishData, FishingLocation, FishingSeason, FishBehavior } from './ToolCollection/Patches/Fishing';
export type { PillConfig } from './ToolCollection/Patches/Pills';
export type { AntiqueConfig } from './ToolCollection/Patches/Antiques';
export type { PlaceConfig, LocationConfig, LocationConfigOptions } from './ToolCollection/Patches/Location';

class DoLToolCollection extends ToolCollection {
  public readonly overlay = Overlay;
  declare public readonly console: DoLConsole;
  declare public readonly macro: DoLMacros;
  declare public readonly patch: Patches;

  private readonly widgets: Widgets;
  private readonly menus: Menus;
  private readonly modI18N: ModI18N;

  public constructor(core: MaplebirchCore) {
    super(core, { zones, console: DoLConsole, macro: DoLMacros, label: (...args) => lanSwitch(...args) });
    this.inject({ specialWidget, defaultData, locationPassage, widgetPassage });
    this.widgets = new Widgets(core);
    this.menus = new Menus(core);
    this.modI18N = new ModI18N(core.services.translator, core.host.modLoader);
    DoLPatches.install(this);
    const config = new Config(core, this.patch, this.zone);
    core.services.addonPlugin.hook<FrameworkConfig | FrameworkConfig[]>('framework', task => config.apply(task));
  }

  public preInit(): void {
    this.widgets.define();
    this.widgets.notice();
    window.lanSwitch = Object.freeze(lanSwitch);
    this.onInit(() => {
      this.patch.apply('init');
      dol.setup.maplebirch ??= {};
      this.widgets.install();
    });
    this.menus.install();
  }

  public Init(): void {
    this.modI18N.install();
  }
}

export default DoLToolCollection;
