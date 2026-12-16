import type { MaplebirchCore } from '../core';
import Diagnostics, { type ScopedLog } from '../infra/Diagnostics';
import Migration from './ToolCollection/Migration';
import Console from './ToolCollection/Console';
import Random from './ToolCollection/Random';
import Macros, { type MacroFunction, type SimpleMacroFunction, type MacroTags, type SkipArgs, type MacroPhase } from './ToolCollection/Macros';
import Text from './ToolCollection/Text';
import Zones, { type InitFunction, type ZoneWidget } from './ToolCollection/Zones';
import LinkZone from './ToolCollection/LinkZone';
import Patch from './ToolCollection/Patch';

export type { MacroPhase, MacroFunction, ZoneWidget };
export type { MacroContext, MacroWrapper } from './ToolCollection/Macros';

export type ToolOptions = {
  zones?: readonly string[];
  label?: (en: string, cn?: string) => string;
  console?: new (manager: ToolCollection) => Console;
  macro?: new (manager: ToolCollection) => Macros;
};

class ToolCollection {
  public readonly log!: ScopedLog;
  public readonly console: Console;
  public readonly migration: typeof Migration = Object.freeze(Migration);
  public readonly rand: typeof Random = Object.freeze(Random);
  public readonly macro: Macros;
  public readonly text: typeof Text;
  public readonly zone: Zones;
  public readonly link: typeof LinkZone;
  public readonly label: (en: string, cn?: string) => string;
  public readonly patch: Patch;

  public constructor(
    readonly core: MaplebirchCore,
    options: ToolOptions = {}
  ) {
    this.label = options.label ?? ((en, cn) => (core.Language === 'CN' ? (cn ?? en) : en));
    this.console = Object.seal(new (options.console ?? Console)(this));
    this.zone = Object.seal(new Zones(core, options.zones));
    this.link = Object.freeze(LinkZone.install(this));
    this.macro = Object.freeze(new (options.macro ?? Macros)(this)) as Macros;
    this.text = Object.freeze(Text.install(this));
    this.patch = new Patch((name, error) => core.infra.diagnostics.record(`Patch ${name}: ${Diagnostics.message(error)}`, 'ERROR', 'patch', error));
  }

  public onInit(...widgets: InitFunction[]): void {
    for (const widget of widgets) {
      if (typeof widget === 'string') this.zone.addTo('Init', widget);
      else this.core.once(':storyinit', widget);
    }
  }

  public define<Args extends unknown[]>(name: string, fn: MacroFunction<Args>, tags?: MacroTags, skipArgs?: SkipArgs, isAsync?: boolean, phase?: MacroPhase): void {
    this.macro.define(name, fn, tags, skipArgs, isAsync, phase);
  }

  public defineS<Args extends unknown[]>(name: string, fn: SimpleMacroFunction<Args>, tags?: MacroTags, skipArgs?: SkipArgs, maintainContext?: boolean, phase?: MacroPhase): void {
    this.macro.defineS(name, fn, tags, skipArgs, maintainContext, phase);
  }

  public wrap(...args: Parameters<Macros['wrap']>): void {
    this.macro.wrap(...args);
  }

  public addTo(zone: string, ...widgets: ZoneWidget[]): void {
    this.zone.addTo(zone, ...widgets);
  }

  public inject(...databases: Parameters<Zones['inject']>): void {
    this.zone.inject(...databases);
  }
}

export default ToolCollection;
