import dol from '../../../host/DoL';
import type Combat from '../../Combat';
import type { CompanionNPC, CompanionContext } from './Team';

export default class Widgets {
  public constructor(private readonly combat: Combat) {}

  public install(): void {
    const { tool } = this.combat.core;
    const { companions } = this.combat;
    tool.define('companions-add', (npc: CompanionNPC, widget: string, healthmax?: number) => {
      companions.add(npc, widget, healthmax);
    });
    tool.define('companions-leave', function (...npcs: CompanionNPC[]) {
      this.output.append(companions.leave(...npcs));
    });
    tool.macro.wrap(
      'pain',
      function (next) {
        if (!companions.started) return next();
        const original = this.args[0];
        this.args[0] = companions.pain(Number(original), this.args[1]);
        try {
          return next();
        } finally {
          this.args[0] = original;
        }
      },
      'storyinit'
    );
    for (const [name, event] of [
      ['effectsman', 'turn'],
      ['stateman', 'update']
    ] as const) {
      tool.macro.after(
        name,
        function () {
          if (companions.started) this.output.append(companions[event]());
        },
        'storyinit'
      );
    }
    for (const name of ['combatinit', 'endcombat', 'endevent']) tool.macro.after(name, () => companions.clear(), 'storyinit');
  }

  public render(context: CompanionContext, output?: DocumentFragment): CompanionContext | undefined {
    const { widget, source, key } = context;
    const temporary = dol.temporary;
    const hadContext = Object.hasOwn(temporary, 'maplebirch_companion');
    const previous = temporary.maplebirch_companion;
    temporary.maplebirch_companion = context;
    try {
      const result = this.combat.core.SugarCube.Wikifier.wikifyEval(`<<${widget} _maplebirch_companion>>`);
      output?.append(result);
      return context;
    } catch (error) {
      this.combat.log(`战斗同伴执行错误: ${source}:${key}`, 'ERROR', error);
    } finally {
      if (hadContext) temporary.maplebirch_companion = previous;
      else delete temporary.maplebirch_companion;
    }
  }
}
