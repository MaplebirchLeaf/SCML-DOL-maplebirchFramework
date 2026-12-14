import type { MaplebirchCore } from '../../core';
import { _languageSwitch } from './Macros/lanSwitch';
import Overlay from './Macros/maplebirchReplace';
import Widgets from './Macros/Widgets';
import ModI18N from './compat/ModI18N';
import dol from './Host';
import ToolCollection from '../ToolCollection';
import DoLConsole from './Console';
import DoLMacros from './Macros';
import DoLPatches, { type Patches } from './Patches';
import Config, { type FrameworkConfig } from './Config';
import Options from './Options';
import TextStore from '../Frameworks/TextStore';
import { zones, specialWidget, defaultData, locationPassage, widgetPassage } from './Replacements';

export type { FrameworkConfig, Patches };

class DoLToolCollection extends ToolCollection {
  public readonly overlay = Overlay;
  declare public readonly console: DoLConsole;
  declare public readonly macro: DoLMacros;
  declare public readonly patch: Patches;

  private readonly widgets: Widgets;
  private readonly options: Options;
  private readonly modI18N: ModI18N;

  public constructor(core: MaplebirchCore) {
    super(core, { zones, console: DoLConsole, macro: DoLMacros, label: (...args) => _languageSwitch(...args) });
    this.inject({ specialWidget, defaultData, locationPassage, widgetPassage });
    this.widgets = new Widgets(core);
    this.options = new Options(core);
    this.modI18N = new ModI18N(core.services.translator, core.host.modLoader);
    DoLPatches.install(this);
    const config = new Config(core, this.patch, this.zone);
    core.services.addonPlugin.hook<FrameworkConfig | FrameworkConfig[]>('framework', task => config.apply(task));
  }

  public preInit(): void {
    this.widgets.define();
    this.widgets.notice();
    this.onInit(() => this.patch.apply('init'));
    window.lanSwitch = Object.freeze(_languageSwitch);
    this.onInit(() => {
      dol.setup.maplebirch ??= {};
      this.widgets.install();
      dol.setup.maplebirch.hint = new TextStore();
      dol.setup.maplebirch.content = new TextStore();
    });
    this.patch.location.configure('lake_ruin', { condition: () => Weather.bloodMoon && !Weather.isSnow }, { layer: 'base', element: 'bloodmoon' });
    this.patch.location.configure('lake_ruin', { condition: () => Weather.bloodMoon && Weather.isSnow }, { layer: 'base', element: 'blood_moon_snow' });
    this.options.install();
  }

  public Init(): void {
    this.modI18N.install();
  }
}

export default DoLToolCollection;
