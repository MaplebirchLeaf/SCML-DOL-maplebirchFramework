import type { MaplebirchCore } from '../../../core';
import type Transformation from '../Character/Transformation';
import type { SuppressCondition } from '../Character/Transformation/Config';
import dol from '../Host';
import Plus from './Plus';

class DoLXTransformations extends Plus {
  public static install(transformation: Transformation): void {
    this.setup(transformation, 'DoLX');
    transformation.protectConditions.push(() => dol.variables.auriga_scar >= 1);
    transformation.hooks.divine.add('DoLX', context => {
      context.widget = this.divine();
    });
  }

  public static override readonly PreservedTraits = [...Plus.PreservedTraits, 'dragonTongue', 'ironWill', 'leviathan'];

  public static override readonly SuppressConditions: Record<string, SuppressCondition[]> = {
    ...Plus.SuppressConditions,
    bear: [source => source !== 'bear', () => this.bearDecay()]
  };

  private static bearDecay(): boolean {
    return dol.variables.worn.bag.name !== 'honey pouch' && dol.variables.worn.bag.name !== 'bear backpack' && dol.variables.worn.head.name !== 'honey hair clip';
  }

  public static divine(): [string, number] | undefined {
    const vars = dol.variables;
    const fallen = vars.fallenangel >= 2 || this.active('fallenAngel', 'wings');
    vars.specialTransform = vars.demon >= 1 || vars.angel >= 1 || fallen ? 1 : 0;
    if ((vars.demonbuild >= 5 && vars.specialTransform !== 1) || vars.demon >= 1) return ['demonTransform', vars.demon];
    if (fallen) return ['fallenButNotOut', vars.fallenangel];
    if ((vars.angelbuild >= 5 && vars.specialTransform !== 1) || vars.angel >= 1) return ['angelTransform', vars.angel];
    return undefined;
  }
}

class DoLX {
  public static get isDoLX(): boolean {
    return dol.gameVersion.includes('DoLX') || (dol.has('V') && !!dol.variables.xchange);
  }

  public static get climax(): boolean {
    const vars = dol.variables;
    return vars.enemypleasuremax > 0 && vars.enemypleasure >= vars.enemypleasuremax;
  }

  public static readonly Transformations = DoLXTransformations;

  public static install(core: MaplebirchCore): void {
    core.combat.climaxCondition = () => this.climax;
    if (core.tool.macro.Macro.has('xchange-loadinit')) core.var.loadWidget = 'xchange-loadinit';
    this.Transformations.install(core.char.transformation);
    core.once(':storyready', () => core.char.use({ nnpc: Plus.nnpc }, 'main'));
  }
}

export default DoLX;
