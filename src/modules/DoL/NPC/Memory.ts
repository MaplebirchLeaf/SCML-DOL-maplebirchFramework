import type NPCManager from '../NPC';
import dol from '../Host';
import { clone } from '../../../utils';

export type MemoryKey = `${string}:${string}`;

export interface MemoryMap {
  [key: MemoryKey]: unknown;
}

export interface MemoryEntry<K extends MemoryKey = MemoryKey> {
  at: number;
  first: number;
  count: number;
  id?: string | number;
  data?: MemoryMap[K];
}

class History {
  private static readonly limit = 8;
  private readonly slot: string;

  public constructor(
    protected readonly name: string,
    private readonly manager: NPCManager
  ) {
    this.slot = name.startsWith('per:') ? name : name.toLowerCase();
  }

  protected static scoped(key: string): key is MemoryKey {
    const separator = key.indexOf(':');
    return separator > 0 && separator < key.length - 1;
  }

  private entries<K extends MemoryKey>(key: K): MemoryEntry<K>[] {
    return dol.variables.maplebirch.npc[this.slot]?.memories?.[key] ?? [];
  }

  protected latest<K extends MemoryKey>(key: K): MemoryEntry<K> | undefined {
    const entries = this.entries(key);
    const now = Time.date.timeStamp;
    for (let i = entries.length - 1; i >= 0; i--) if (entries[i].at <= now) return entries[i];
  }

  public recall<K extends MemoryKey>(key: K): MemoryEntry<K> | undefined {
    return clone(this.latest(key));
  }

  public history<K extends MemoryKey>(key: K, since = 0): MemoryEntry<K>[] {
    const now = Time.date.timeStamp;
    return clone(this.entries(key).filter(entry => entry.at >= since && entry.at <= now));
  }

  public recent(key: MemoryKey, seconds: number): boolean {
    const latest = this.latest(key);
    return !!latest && Time.date.timeStamp - latest.at < seconds;
  }

  public record<K extends MemoryKey>(key: K, data: MemoryMap[K], id?: string | number): boolean {
    if (!History.scoped(key)) throw new Error(`记忆键应为 mod:event，收到 ${key}`);
    const at = Time.date.timeStamp;
    if (this.name.startsWith('per:') && !this.manager.get(this.name)) throw new Error('未知 NPC: ' + this.name);
    const npc = (dol.variables.maplebirch.npc[this.slot] ??= {});
    const entries: MemoryEntry[] = ((npc.memories ??= {})[key] ??= []);
    if (id != null && entries.some(entry => entry.at <= at && entry.id === id)) return false;
    while (entries.length && entries[entries.length - 1].at > at) entries.pop();
    const last = entries.at(-1);
    const entry: MemoryEntry = { at, first: last?.first ?? at, count: (last?.count ?? 0) + 1 };
    if (id != null) entry.id = id;
    if (data !== undefined) entry.data = clone(data);
    entries.push(entry);
    if (entries.length > History.limit) entries.shift();
    void this.manager.core.trigger(':npcMemory', this.name, key, clone(entry));
    return true;
  }

  protected forget(key: MemoryKey): void {
    const npc = dol.variables.maplebirch.npc[this.slot];
    if (!npc?.memories) return;
    delete npc.memories[key];
    if (!Object.keys(npc.memories).length) delete npc.memories;
  }
}

export default class Memory extends History implements NPCMemory {
  private readonly id: string;
  private readonly keys?: Set<string>;

  public constructor(name: string, manager: NPCManager) {
    super(name, manager);
    this.id = name.replace(/\s+/g, '');
    if (name.startsWith('per:') || !manager.vanilla.size || manager.vanilla.has(name)) return;

    const config = manager.data.get(name)?.Config;
    const keys = new Set(config?.memories?.filter(key => !Memory.scoped(key)));
    if (config?.loveInterest && !config.romance) keys.add('romance');
    if (!keys.size) return;
    this.keys = keys;
    if (this.id in Memories) manager.log(`Memories.${this.id} 已存在，${name} 请使用 npc.memory(name)`, 'WARN');
    else Memories[this.id] = this;
  }

  public static defineMacros(manager: NPCManager): void {
    const { macro } = manager.core.tool;
    macro.define('npcRemember', (name: string, key: string) => manager.memory(name).add(key));
    macro.define(
      'npcRecall',
      function (name: string, ...keys: string[]) {
        const content = this.payload?.[0].contents;
        if (content && manager.memory(name).hasAny(...keys)) $(this.output).wiki(content);
      },
      []
    );
  }

  private get native(): NPCMemory {
    if (!this.name.startsWith('per:') && Object.hasOwn(Memories, this.id)) return Memories[this.id];
    throw new Error(`${this.name} 没有原版记忆，请使用 mod:event`);
  }

  public add(key: string): boolean {
    if (Memory.scoped(key)) return !this.latest(key) && this.record(key, undefined);
    if (this.has(key)) return false;
    if (this.keys) (dol.variables.npcMemories[this.name] ??= []).push(key);
    else this.native.add(key);
    return true;
  }

  public has(key: string): boolean {
    if (Memory.scoped(key)) return !!this.latest(key);
    if (!this.keys) return this.native.has(key);
    if (!this.keys.has(key)) throw new Error(`"${key}" is not a valid ${this.name} memory.`);
    return dol.variables.npcMemories[this.name]?.includes(key) ?? false;
  }

  public hasAny(...keys: string[]): boolean {
    return keys.some(key => this.has(key));
  }

  public hasAll(...keys: string[]): boolean {
    return keys.every(key => this.has(key));
  }

  public delete(key: string): void {
    if (Memory.scoped(key)) return this.forget(key);
    if (!this.keys) return this.native.delete(key);
    if (!this.has(key)) return;
    const list = dol.variables.npcMemories[this.name];
    list.splice(list.indexOf(key), 1);
  }
}
