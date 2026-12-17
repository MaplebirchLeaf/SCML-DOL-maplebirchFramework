import type { default as Dynamic, Timer } from '../Dynamic';

export interface EventOptions {
  priority?: number;
  once?: boolean;
  cooldown?: number;
}

abstract class Event {
  public readonly priority: number;
  public readonly once: boolean;

  private readonly cooldown: number;
  protected readonly log: Dynamic['log'];

  protected constructor(
    public readonly id: string,
    options: EventOptions,
    protected readonly manager: Dynamic,
    private readonly group: string
  ) {
    this.log = manager.log;
    this.cooldown = options.cooldown ?? 0;
    this.priority = options.priority ?? 0;
    this.once = !!options.once;
  }

  protected get timer(): Timer {
    return this.manager.timer(this.group + ':' + this.id);
  }

  public ready(): boolean {
    if (!this.cooldown) return true;
    const last = this.timer.last;
    const now = this.manager.now;
    return last == null || now < last || now - last >= this.cooldown;
  }

  protected fire<T extends unknown[]>(callback: ((...args: T) => void) | undefined, ...args: T): boolean {
    if (!this.cooldown) return this.invoke('action', callback, ...args);
    const timer = this.timer;
    const previous = timer.last;
    timer.last = this.manager.now;
    if (this.invoke('action', callback, ...args)) return true;
    timer.last = previous;
    return false;
  }

  protected evaluate<T extends unknown[]>(label: string, callback: (...args: T) => boolean, ...args: T): boolean {
    try {
      return !!callback(...args);
    } catch (error) {
      this.log(`[${this.group}:${this.id}] ${label} error:`, 'ERROR', error);
      return false;
    }
  }

  protected invoke<T extends unknown[]>(label: string, callback: ((...args: T) => void) | undefined, ...args: T): boolean {
    try {
      callback?.(...args);
      return true;
    } catch (error) {
      this.log(`[${this.group}:${this.id}] ${label} error:`, 'ERROR', error);
      return false;
    }
  }
}

export default Event;
