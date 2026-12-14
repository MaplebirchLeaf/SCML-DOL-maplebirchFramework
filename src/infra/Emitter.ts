import type { Passage } from '@scml/types/sugarcube-2-ModLoader/SugarCube2';
import type { LanguageCode } from '../constants';
import type { Save } from '../host/SugarCube';
import type { AudioEventData } from '../modules/Audio';
import type { MemoryKey, MemoryEntry } from '../modules/NPC/Memory';
import type { TimeData } from '../modules/TimeStateWeather/TimeEvents';
import type { VariableSource } from '../modules/Variables';
import type AddonPlugin from '../services/AddonPlugin';
import Diagnostics from './Diagnostics';

export interface EventMap {
  ':indexedDB': [];
  ':idbReady': [];
  ':addon:early': [addon: AddonPlugin];
  ':addon:prepare': [addon: AddonPlugin];
  ':import': [];
  ':addon:zones': [addon: AddonPlugin];
  ':addon:patch': [addon: AddonPlugin];
  ':addon:patched': [addon: AddonPlugin];
  ':addon:preload': [addon: AddonPlugin];
  ':modLoaderEnd': [];
  ':sugarcube': [];
  ':storyinit': [];
  ':storyready': [];
  ':passageinit': [passage: Passage];
  ':passagestart': [passage: Passage, content: HTMLDivElement];
  ':passagerender': [passage: Passage, content: HTMLDivElement];
  ':passagedisplay': [passage: Passage, content: HTMLDivElement];
  ':passageend': [passage: Passage, content: HTMLDivElement];
  ':onSave': [save: Save];
  ':onLoad': [save: Save];
  ':variable': [source: VariableSource];
  ':language': [language: LanguageCode];
  ':options': [action: 'reset' | 'restore'];
  ':npcInit': [name: string];
  ':npcInject': [name: string, index: number];
  ':npcMemory': [name: string, key: MemoryKey, entry: MemoryEntry];
  ':timeChange': [data: TimeData];
  ':modifyWeather': [];
  ':onWeather': [change?: { previousWeatherIndex?: number; incomingWeatherIndex?: number }];
  ':audio': [data: AudioEventData];
}

export type EventCallback<Args extends unknown[] = unknown[]> = (...args: Args) => unknown;
type EventArgs<Name extends string, Args extends unknown[] = unknown[]> = Name extends keyof EventMap ? EventMap[Name] : Args;

class EventChannel {
  listeners = new Map<EventCallback, { description: string; once: boolean }>();
  after?: EventCallback[];
  active = 0;
  last?: unknown[];
}

export class Emitter extends Diagnostics {
  private static readonly replay = new Set<string>([':indexedDB', ':idbReady', ':modLoaderEnd', ':sugarcube', ':storyinit', ':storyready', ':language'] satisfies (keyof EventMap)[]);
  private static readonly sync = new Set<string>([':sugarcube', ':storyinit', ':onSave', ':onLoad', ':variable', ':npcInit', ':npcInject', ':modifyWeather', ':options'] satisfies (keyof EventMap)[]);
  private readonly events = new Map<string, EventChannel>();

  public on<Name extends string, Args extends unknown[]>(name: Name, callback: EventCallback<EventArgs<Name, Args>>, description = ''): boolean {
    return this.listen(name, callback as EventCallback, description, false);
  }

  public once<Name extends string, Args extends unknown[]>(name: Name, callback: EventCallback<EventArgs<Name, Args>>, description = ''): boolean {
    return this.listen(name, callback as EventCallback, description, true);
  }

  public off<Args extends unknown[]>(name: string, identifier: EventCallback<Args> | string): boolean {
    const event = this.events.get(name);
    if (!event) return false;
    const { listeners } = event;
    const size = listeners.size;
    if (typeof identifier === 'function') listeners.delete(identifier as EventCallback);
    else {
      for (const [fn, entry] of listeners) if (entry.description === identifier) listeners.delete(fn);
    }
    this.release(name, event);
    return size !== listeners.size;
  }

  public after<Name extends string, Args extends unknown[]>(name: Name, callback: EventCallback<EventArgs<Name, Args>>): void {
    const event = this.channel(name);
    if (event.last && !event.active) this.invoke(name, callback as EventCallback, event.last);
    else (event.after ??= []).push(callback as EventCallback);
  }

  public async trigger<Name extends string>(name: Name, ...args: EventArgs<Name>): Promise<void> {
    const replay = Emitter.replay.has(name);
    const event = replay ? this.channel(name) : this.events.get(name);
    if (!event) return;
    if (replay) event.last = args;
    event.active++;
    for (const [fn, entry] of event.listeners) {
      if (event.listeners.get(fn) !== entry) continue;
      if (entry.once) event.listeners.delete(fn);
      const pending = this.invoke(name, fn, args);
      if (pending) await pending;
    }
    if (--event.active) return;
    const after = event.after;
    event.after = undefined;
    this.release(name, event);
    if (!after) return;
    for (const fn of after) {
      const pending = this.invoke(name, fn, args);
      if (pending) await pending;
    }
  }

  private channel(name: string): EventChannel {
    const existing = this.events.get(name);
    if (existing) return existing;
    const event = new EventChannel();
    this.events.set(name, event);
    return event;
  }

  private release(name: string, event: EventChannel): void {
    if (!event.active && !event.last && !event.listeners.size && !event.after) this.events.delete(name);
  }

  private listen(name: string, fn: EventCallback, description: string, once: boolean): boolean {
    const event = this.channel(name);
    if (event.listeners.has(fn)) return false;
    if (!once || !event.last) {
      if (event.active) event.listeners = new Map(event.listeners);
      event.listeners.set(fn, { description, once });
    }
    if (event.last) this.invoke(name, fn, event.last);
    return true;
  }

  private invoke(name: string, fn: EventCallback, args: unknown[]): Promise<unknown> | void {
    try {
      const result = fn(...args) as PromiseLike<unknown> | undefined;
      if (typeof result?.then !== 'function') return;
      const pending = Promise.resolve(result).catch(error => this.failure(name, error));
      if (!Emitter.sync.has(name)) return pending;
      this.record(`${name} 事件回调必须同步执行`, 'ERROR', 'events');
    } catch (error) {
      this.failure(name, error);
    }
  }

  private failure(name: string, error: unknown): void {
    this.record(`${name} 事件处理错误: ${Diagnostics.message(error)}`, 'ERROR', 'events', error);
  }
}

export default Emitter;
