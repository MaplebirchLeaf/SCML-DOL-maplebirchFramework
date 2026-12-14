import type { MaplebirchCore } from '../../../core';
import type Transformation from '../Character/Transformation';
import { type SuppressCondition } from '../Character/Transformation/Config';
import dol from '../Host';
import Plus from './Plus';

class DoLPTransformations extends Plus {
  public static install(transformation: Transformation): void {
    this.setup(transformation, 'DoLP');
    transformation.hooks.divine.add('DoLP', context => {
      if (!context.widget && dol.variables.transformationParts.traits.activeTF === 'fallenAngel') context.widget = ['fallenButNotOut', dol.variables.fallenangel];
    });
  }

  public static override readonly SuppressConditions: Record<string, SuppressCondition[]> = {
    ...Plus.SuppressConditions,
    bear: [source => source !== 'bear', () => this.bearDecay()]
  };

  private static bearDecay(): boolean {
    return dol.variables.worn.handheld.name !== 'honey pouch' && dol.variables.worn.handheld.name !== 'bear bag' && dol.variables.worn.head.name !== 'honey hair clip';
  }
}

class DoLP {
  public static get isDoLP(): boolean {
    return dol.gameVersion.includes('DoLP');
  }

  public static readonly Transformations = DoLPTransformations;
  public static readonly nnpc = Plus.nnpc;

  public static install(core: MaplebirchCore): void {
    this.Transformations.install(core.char.transformation);
    core.once(':storyready', () => core.char.use({ nnpc: this.nnpc }, 'main'));
  }
}

export default DoLP;
