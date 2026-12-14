import type { MaplebirchCore } from '../core';
import type { ScopedLog } from '../infra/Diagnostics';
import Migration from '../migrations/Migration';
import Console from './Frameworks/ConsoleCheat';
import randSystem from './Frameworks/RandSystem';
import defineMacros, { type MacroFunction, type SimpleMacroFunction, type MacroTags, type SkipArgs, type MacroPhase } from './Frameworks/macros';
import htmlTools from './Frameworks/HtmlTools';
import { ZonesManager, type InitFunction, type ZoneWidget } from './Frameworks/ZonesManager';
import applyLinkZone from './Frameworks/ApplyLinkZone';
import Patch from './Frameworks/Patch';
import Diagnostics from '../infra/Diagnostics';

export type { MacroPhase };

type ToolConstructors = {
  console?: new (manager: ToolCollection) => Console;
  macro?: new (manager: ToolCollection) => defineMacros;
};

class ToolCollection {
  public readonly log!: ScopedLog;
  public readonly console: Console;
  public readonly migration: typeof Migration = Object.freeze(Migration);
  public readonly rand: typeof randSystem = Object.freeze(randSystem);
  public readonly macro: defineMacros;
  public readonly text: htmlTools;
  public readonly zone: ZonesManager;
  public readonly link: typeof applyLinkZone = Object.freeze(applyLinkZone);
  public readonly patch: Patch;

  public constructor(
    readonly core: MaplebirchCore,
    constructors: ToolConstructors = {}
  ) {
    this.console = Object.seal(new (constructors.console ?? Console)(this));
    this.zone = Object.seal(new ZonesManager(core));
    this.macro = Object.freeze(new (constructors.macro ?? defineMacros)(this)) as defineMacros;
    this.text = Object.seal(new htmlTools(core));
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

  public wrap(...args: Parameters<defineMacros['wrap']>): void {
    this.macro.wrap(...args);
  }

  public addTo(zone: string, ...widgets: ZoneWidget[]): void {
    this.zone.addTo(zone, ...widgets);
  }

  public inject(...databases: Parameters<ZonesManager['inject']>): void {
    this.zone.inject(...databases);
  }
}

export default ToolCollection;
