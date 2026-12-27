import type { MaplebirchCore } from '../../core';
import type { ScopedLog } from '../../infra/Diagnostics';
import Controls from './Combat/Controls';
import Actions, { actionTypes, combatTypes, type ActionType, type CombatType } from './Combat/Actions';
import Companions from './Combat/Companions';
import Dispatch from './Combat/Dispatch';
import dol from './Host';

export type { ActionType, ActionValue, CombatType, OptionType, OptionsTable } from './Combat/Actions';

class Combat {
  public readonly log!: ScopedLog;
  public readonly actions = new Actions();
  public readonly companions = new Companions(this);
  public climaxCondition?: () => boolean;

  public constructor(readonly core: MaplebirchCore) {
    core.services.addonPlugin.bindings.push('combatListColor');
  }

  public get climax(): boolean {
    if (this.climaxCondition) return this.climaxCondition();
    const vars = dol.variables;
    return vars.enemyarousalmax > 0 && vars.enemyarousal >= vars.enemyarousalmax;
  }

  public preInit(): void {
    const { core, actions } = this;
    const { macro } = core.tool;
    Dispatch.install(core);
    Controls.install(this);
    this.companions.widgets.install();

    const render = (output: Node, type: CombatType | undefined, parts: readonly ActionType[]) => {
      const effects = actions.effect(type, ...parts);
      if (effects) output.appendChild(core.SugarCube.Wikifier.wikifyEval(effects));
    };
    macro.define('maplebirchCombatAction', function () {
      const [first, ...rest] = this.args;
      const combatType = combatTypes.find(type => type === first);
      const parts = combatType ? rest : this.args;
      if (!parts.every((arg): arg is ActionType => actionTypes.some(type => type === arg))) return this.error('Invalid combat action type.');
      render(this.output, combatType, parts);
    });

    const hands = ['leftaction', 'rightaction'] as const;
    const limbs = [...hands, 'feetaction'] as const;
    const effects: [string, CombatType, readonly ActionType[]][] = [
      ['struggle_effects', 'Struggle', [...limbs, 'mouthaction']],
      ['swarmeffects', 'Swarm', limbs],
      ['voreeffects', 'Vore', hands],
      ['machine_effects', 'Machine', limbs],
      ['effectstentacles', 'Tentacle', [...limbs, 'mouthaction', 'penisaction', 'vaginaaction', 'anusaction', 'chestaction']]
    ];
    for (const [name, type, parts] of effects) {
      macro.before(
        name,
        function () {
          render(this.output, type, parts);
        },
        'storyinit'
      );
    }
  }
}

export default Combat;
