import type Combat from '../Combat';
import { actionTypes, combatTypes, type ActionType, type ActionValue, type CombatType, type OptionsTable } from './Actions';
import dol from '../../host/DoL';

export default class Controls {
  public static install({ core, actions }: Combat): void {
    const { macro } = core.tool;
    core.once(':sugarcube', () => {
      const { scope } = core.host.sugarcube;
      const original = scope.combatListColor;
      scope.combatListColor = (name, value, type) => {
        const action = value ?? dol.variables[name];
        const color = original(name, String(action), type);
        return color === 'white' ? (actions.color(action, type) ?? color) : color;
      };
    });
    const defaults = new WeakMap<OptionsTable, ActionValue>();

    // 记录原版选择前的默认动作，等模组选项加入后再判断能否沿用。
    macro.before(
      'assignCombatDefaults',
      function () {
        if (actions.empty || this.args[1]) return;
        const part = `${this.args[0]}action`;
        defaults.set(dol.temporary[part], dol.variables[part + 'default']);
      },
      ':storyinit'
    );

    macro.before(
      'generateCombatAction',
      function () {
        if (actions.empty) return;
        const [table, part, type] = this.args as unknown as [OptionsTable, ActionType, CombatType];
        const vars = dol.variables;
        const separate =
          type === 'Struggle' && ['radio', 'columnRadio'].includes(vars.options.combatControls) && ['leftaction', 'rightaction'].includes(part) && !Object.values(table).includes(vars[part]);
        actions.patchOptions(table, part, type);
        const saved = defaults.get(table);
        defaults.delete(table);
        const values = Object.values(table);
        const key = part + 'default';
        if (saved != null && values.includes(saved)) vars[part] = vars[key] = saved;
        else if (!separate && values.length && !values.includes(vars[part])) {
          if (!values.includes(vars[key])) vars[key] = values[0];
          vars[part] = vars[key];
        }
      },
      ':storyinit'
    );

    // 单选、列表首帧和切换选项都会调用原版难度宏。提示只追加，不替换原版警告。
    core.once(':storyinit', () => {
      for (const part of actionTypes)
        for (const type of combatTypes) {
          const widget = part + 'Difficulty' + (type === 'Default' ? '' : type);
          if (!macro.Macro.has(widget)) continue;
          macro.wrap(
            widget,
            function (next) {
              if (actions.empty) return next();
              const hint = actions.hint(this.args[0] ?? dol.variables[part], type, part);
              if (!hint) return next();
              if (hint.base != null) this.args[0] = hint.base;
              const result = next();
              const extra = hint.text();
              if (extra) $(this.output).wiki(extra);
              return result;
            },
            ':storyinit'
          );
        }
    });
  }
}
