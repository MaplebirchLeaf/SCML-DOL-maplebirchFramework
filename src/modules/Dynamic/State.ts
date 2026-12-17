import type Dynamic from '../Dynamic';
import { OrderedCatalog } from '../../infra/Catalog';
import Event, { type EventOptions } from './Event';

export interface StateEventOptions extends EventOptions {
  output?: string;
  action?: () => void;
  cond?: (() => boolean) | readonly (() => boolean)[];
  forceExit?: boolean | (() => boolean);
  extra?: {
    passage?: string[];
    exclude?: string[];
    match?: RegExp;
  };
}

class StateEvent extends Event {
  public output?: string;
  private action?: () => void;
  private cond: () => boolean;
  private forceExit: () => boolean;
  private extra: NonNullable<StateEventOptions['extra']>;

  public constructor(
    id: string,
    public readonly type: 'gate' | 'append',
    options: StateEventOptions,
    manager: Dynamic
  ) {
    super(id, options, manager, type);
    this.output = options.output;
    this.action = options.action;
    const { cond } = options;
    this.cond = typeof cond === 'function' ? cond : () => !cond || cond.every(test => test());
    this.forceExit = typeof options.forceExit === 'function' ? options.forceExit : () => !!options.forceExit;
    this.extra = options.extra ?? {};
  }

  private checkPassage(passageName?: string): boolean {
    const { passage, exclude, match } = this.extra;
    if (!passageName) return !passage?.length && !exclude?.length && !match;
    if (passage?.length && !passage.includes(passageName)) return false;
    if (exclude?.length && exclude.includes(passageName)) return false;
    if (match) {
      const previousIndex = match.lastIndex;
      match.lastIndex = 0;
      const matched = match.test(passageName);
      match.lastIndex = previousIndex;
      if (!matched) return false;
    }
    return true;
  }

  public matches(passageName?: string): boolean {
    return this.checkPassage(passageName) && this.ready() && this.evaluate('cond', this.cond);
  }

  public run(): boolean {
    return this.fire(this.action);
  }

  public shouldForceExit(): boolean {
    return this.evaluate('forceExit', this.forceExit);
  }
}

export class StateManager {
  private readonly stateEvents = { gate: new OrderedCatalog<StateEvent>(), append: new OrderedCatalog<StateEvent>() };
  private readonly log: Dynamic['log'];

  public constructor(private readonly manager: Dynamic) {
    this.log = (...args) => manager.log(...args);
  }

  public get events(): Readonly<Record<'gate' | 'append', ReadonlyMap<string, StateEvent>>> {
    return { gate: this.stateEvents.gate.entries, append: this.stateEvents.append.entries };
  }

  public trigger(type: 'gate' | 'append'): string {
    const events = this.stateEvents[type];
    if (!events?.ordered.length) return '';
    const passageName = this.manager.core.host.sugarcube.passage?.title;
    const outputs: string[] = [];
    const blocking: StateEvent[] = [];
    for (const { value: event } of events.ordered) {
      if (!event.matches(passageName)) continue;
      if (type === 'gate' && event.shouldForceExit()) blocking.push(event);
      else this.run(event, outputs);
    }
    for (const event of blocking) {
      if (!event.matches(passageName) || !this.run(event, outputs)) continue;
      if (event.shouldForceExit()) {
        outputs.push('<<exitAll>>');
        break;
      }
    }
    return outputs.join('');
  }

  private run(event: StateEvent, outputs: string[]): boolean {
    if (!event.run()) return false;
    if (event.once) this.remove(event.type, event.id);
    if (!event.output) return false;
    outputs.push(`<<${event.output}>>`);
    return true;
  }

  public add(type: 'gate' | 'append', id: string, options: StateEventOptions): boolean {
    const event = new StateEvent(id, type, options, this.manager);
    return this.stateEvents[type]?.add(id, event, -event.priority) ?? false;
  }

  public remove(type: 'gate' | 'append', id: string): boolean {
    return this.stateEvents[type]?.remove(id) ?? false;
  }

  public Init(): void {
    this.manager.core.on(':passagedisplay', () => {
      const output = this.trigger('append');
      if (output) new this.manager.core.SugarCube.Wikifier(document.getElementById('append'), output);
    });
    this.log('状态事件系统已激活', 'DEBUG');
  }
}
