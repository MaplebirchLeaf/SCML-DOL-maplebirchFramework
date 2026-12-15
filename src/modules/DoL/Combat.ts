import type { MaplebirchCore } from '../../core';
import type { ScopedLog } from '../../infra/Diagnostics';
import Controls from './Combat/Controls';
import Actions, { actionTypes, combatTypes, type ActionType, type CombatType } from './Combat/Actions';
import Companions from './Combat/Companions';
import Dispatch from './Combat/Dispatch';
import dol from './Host';
import DoLX from './compat/DoLX';

export type { ActionType, ActionValue, CombatType, OptionType, OptionsTable } from './Combat/Actions';

class Combat {
  public readonly log!: ScopedLog;
  public readonly actions = new Actions();
  public readonly companions = new Companions(this);

  public constructor(readonly core: MaplebirchCore) {}

  public get climax(): boolean {
    if (DoLX.isDoLX) return DoLX.climax;
    const vars = dol.variables;
    return vars.enemyarousalmax > 0 && vars.enemyarousal >= vars.enemyarousalmax;
  }

  public preInit(): void {
    const { core, actions } = this;
    const { macro } = core.tool;
    Dispatch.install(core);
    Controls.install(this);
    this.companions.widgets.install();

    macro.define('maplebirchCombatAction', function () {
      const [first, ...rest] = this.args;
      const combatType = combatTypes.find(type => type === first);
      const parts = combatType ? rest : this.args;
      if (!parts.every((arg): arg is ActionType => actionTypes.some(type => type === arg))) return this.error('Invalid combat action type.');
      const effects = actions.effect(combatType, ...parts);
      if (effects) this.output.append(core.SugarCube.Wikifier.wikifyEval(effects));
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
          const content = actions.effect(type, ...parts);
          if (content) this.output.append(core.SugarCube.Wikifier.wikifyEval(content));
        },
        'storyinit'
      );
    }
  }
}

export default Combat;
