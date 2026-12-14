import maplebirch from '../../../core';

export const actionTypes = ['leftaction', 'rightaction', 'feetaction', 'mouthaction', 'penisaction', 'vaginaaction', 'anusaction', 'chestaction', 'thighaction'] as const;
export type ActionType = (typeof actionTypes)[number];
export const combatTypes = ['Default', 'Self', 'Struggle', 'Swarm', 'Vore', 'Machine', 'Tentacle'] as const;
export type CombatType = (typeof combatTypes)[number];
export type OptionType = ActionType | 'ask';
export type ActionValue = string | number;

interface Context {
  actionType?: OptionType;
  combatType?: CombatType;
  encounterType?: CombatType;
  action?: ActionValue;
  id?: string;
  originalCount?: number;
  label?: string;
}

type Value<T> = T | ((ctx: Context) => T);

interface ActionConfig {
  id: string;
  actionType: ActionType | ActionType[];
  cond: (ctx: Context) => boolean;
  display: (ctx: Context) => string;
  value: (ctx: Context) => ActionValue;
  color?: Value<string>;
  base?: ActionValue;
  difficulty?: Value<string>;
  effect?: Value<string>;
  combatType?: Value<CombatType | CombatType[]>;
  order?: Value<number>;
}

interface ModificationConfig {
  id: string;
  actionType: OptionType | OptionType[];
  value: ActionValue;
  combatType?: ActionConfig['combatType'];
  cond?: ActionConfig['cond'];
  display?: Value<string>;
  order?: Value<number>;
}

type ActionEntry = Omit<ActionConfig, 'actionType'> & { actionType: ActionType };
type ModificationEntry = Omit<ModificationConfig, 'actionType'> & { actionType: OptionType };

export type OptionsTable = Record<string, ActionValue>;

export default class Actions {
  private readonly entries: ActionEntry[] = [];
  private readonly modifications: ModificationEntry[] = [];

  public get empty(): boolean {
    return !this.entries.length && !this.modifications.length;
  }

  private types(entry: Pick<ActionConfig, 'combatType'>, ctx: Context): readonly CombatType[] {
    const types = this.eval(entry.combatType, ctx) ?? 'Default';
    return Array.isArray(types) ? types : [types];
  }

  public reg(...configs: ActionConfig[]): this {
    for (const { actionType, ...entry } of configs) {
      for (const type of Array.isArray(actionType) ? actionType : [actionType]) this.entries.push({ ...entry, actionType: type });
    }
    return this;
  }

  public remove(id: string): void {
    for (let index = this.entries.length - 1; index >= 0; index--) {
      if (this.entries[index].id === id) this.entries.splice(index, 1);
    }
  }

  public modify(...configs: ModificationConfig[]): this {
    for (const { actionType, ...entry } of configs) {
      for (const type of Array.isArray(actionType) ? actionType : [actionType]) this.modifications.push({ ...entry, actionType: type });
    }
    return this;
  }

  private eval<T>(fnOrValue: Value<T>, ctx: Context): T | null {
    if (typeof fnOrValue !== 'function') return fnOrValue;
    try {
      return (fnOrValue as (ctx: Context) => T)(ctx);
    } catch (e) {
      maplebirch.combat.log('战斗动作执行错误', 'WARN', e, ctx);
      return null;
    }
  }

  public patchOptions(optionsTable: OptionsTable, actionType: OptionType, combatType: CombatType = 'Default'): OptionsTable {
    combatType ||= 'Default';
    if (this.empty) return optionsTable;
    const options = Object.entries(optionsTable);
    const ctx = { actionType, combatType, originalCount: options.length };
    let changed = false;
    this.modifications.forEach(entry => {
      if (entry.actionType !== actionType || !this.types(entry, ctx).includes(combatType)) return;
      const index = options.findIndex(([, value]) => value === entry.value);
      if (index < 0) return;
      const [label, value] = options[index];
      const optionContext = { ...ctx, id: entry.id, action: value, label };
      if (entry.cond && this.eval(entry.cond, optionContext) === false) {
        options.splice(index, 1);
        changed = true;
        return;
      }
      const nextLabel = entry.display === undefined ? label : this.eval(entry.display, optionContext);
      if (!nextLabel || (nextLabel !== label && options.some(([other], otherIndex) => otherIndex !== index && other === nextLabel))) return;
      options[index][0] = nextLabel;
      if (nextLabel !== label) changed = true;
      const order = this.eval(entry.order, optionContext);
      if (typeof order === 'number' && Number.isInteger(order)) {
        const target = Math.max(0, Math.min(order, options.length - 1));
        if (target !== index) {
          const [option] = options.splice(index, 1);
          options.splice(target, 0, option);
          changed = true;
        }
      }
    });
    const modActions: Array<{ display: string; value: ActionValue; order: number }> = [];
    this.entries.forEach(entry => {
      if (entry.actionType !== actionType) return;
      if (!this.types(entry, ctx).includes(combatType)) return;
      if (!this.eval(entry.cond, ctx)) return;
      const display = this.eval(entry.display, ctx);
      const value = this.eval(entry.value, ctx);
      const order = this.eval(entry.order, ctx) ?? -4;
      if (display && value != null) modActions.push({ display, value, order });
    });
    if (modActions.length === 0 && !changed) return optionsTable;
    modActions.sort((a, b) => a.order - b.order);
    const insertions = new Map<number, [string, ActionValue][]>();
    modActions.forEach(action => {
      // 负数从末尾反向定位，默认 -4 插在最后四项前。
      const order = Number.isInteger(action.order) ? action.order : -4;
      const target = order < 0 ? Math.min(options.length, Math.max(options.length === 0 ? 0 : 1, options.length + order)) : Math.min(order, options.length);
      const bucket = insertions.get(target) ?? [];
      bucket.push([action.display, action.value]);
      insertions.set(target, bucket);
    });
    for (const key of Object.keys(optionsTable)) delete optionsTable[key];
    for (let i = 0; i <= options.length; i++) {
      for (const [label, value] of insertions.get(i) ?? []) optionsTable[label] = value;
      if (i < options.length) {
        const [label, value] = options[i];
        optionsTable[label] = value;
      }
    }
    return optionsTable;
  }

  // 同个动作可用于多种遭遇，优先采用本次遭遇的配置。
  private find(ctx: Context & { combatType: CombatType }): ActionEntry | undefined {
    let fallback: ActionEntry | undefined;
    for (const entry of this.entries) {
      if (ctx.actionType && entry.actionType !== ctx.actionType) continue;
      if (this.eval(entry.value, ctx) !== ctx.action) continue;
      const list = this.types(entry, ctx);
      if (list.includes(ctx.combatType)) return entry;
      if (!fallback && list.includes('Default')) fallback = entry;
    }
    return fallback;
  }

  public color(action: ActionValue, encounterType: CombatType = 'Default'): string | null {
    encounterType ||= 'Default';
    const ctx = { action, encounterType, combatType: encounterType };
    const entry = this.find(ctx);
    return entry ? this.eval(entry.color ?? 'white', ctx) || null : null;
  }

  public hint(action: ActionValue, combatType: CombatType, actionType?: ActionType) {
    const ctx = { action, actionType, combatType };
    const entry = this.find(ctx);
    if (entry) return { base: entry.base, text: () => this.eval(entry.difficulty ?? '', ctx) };
  }

  public difficulty(action: ActionValue, combatType: CombatType = 'Default'): string | null {
    return this.hint(action, combatType)?.text() ?? null;
  }

  public effect(combatType: CombatType | undefined, ...actionTypes: ActionType[]): string {
    if (!this.entries.length) return '';
    const result: string[] = [];
    const encounterType = combatType ?? 'Default';
    const targetTypes = actionTypes.length ? actionTypes : [...new Set(this.entries.map(entry => entry.actionType))];
    targetTypes.forEach(actionType => {
      this.entries.forEach(entry => {
        if (entry.actionType !== actionType) return;
        const ctx: Context = { actionType, id: entry.id, combatType: encounterType };
        if (!this.types(entry, ctx).includes(encounterType)) return;
        const value = this.eval(entry.value, ctx);
        const effect = this.eval(entry.effect, ctx);
        if (value == null || !effect) return;
        const actionVar = `$${actionType}`;
        const defaultVar = `$${actionType}default`;
        result.push(`<<if ${actionVar} is ${JSON.stringify(value)}>>\n\t<<set ${actionVar} to 0>><<set ${defaultVar} to ${JSON.stringify(value)}>>\n\t${effect}\n<</if>>`);
      });
    });
    return result.join('\n');
  }
}
