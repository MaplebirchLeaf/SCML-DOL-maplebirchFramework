import { ModuleState } from '../constants';
import type ModLoader from '../host/ModLoader';
import Diagnostics, { type ScopedLog } from '../infra/Diagnostics';
import Lifecycle, { type LifecycleTarget } from '../infra/Lifecycle';
import type IndexedDB from './IndexedDB';

export interface Module extends LifecycleTarget {
  log?: ScopedLog;
  dependencies?: string[];
  exposed?: boolean | 'window';
  /** Keep this module enabled without exposing it as a framework property. */
  readonly protected?: boolean;
}

interface ModuleRegistry {
  modules: Map<string, Module>;
  states: Map<string, ModuleState>;
  sources: Map<string, string>;
  dependencies: Map<string, Set<string>>;
  dependents: Map<string, Set<string>>;
}

export interface DependencyInfo {
  protected: boolean;
  exposed: boolean;
  lifecycle: boolean;
  dependencies: string[];
  dependents: string[];
  allDependencies: string[];
  state: string;
  source: string;
}

interface ModuleSettings {
  value?: {
    disabled?: Array<{ name: string }>;
  };
}

export type DependencyGraph = Record<string, DependencyInfo>;
export interface ModulesMeta {
  core: readonly string[];
}

export class Modules extends Lifecycle<string, Module> {
  public readonly registry: ModuleRegistry;

  public readonly initPhase = {
    preInitCompleted: false,
    mainInitCompleted: false
  };

  private order?: string[];
  private readonly sourceStack: string[] = [];
  private readonly pendingInit = new Set<string>();
  private readonly protectedNames = new Set<string>();

  private disabledNames: Set<string> | null = null;
  private preInitTask: Promise<void> | null = null;
  private late: Promise<void> = Promise.resolve();
  private preRunning = false;
  private preQueued = false;
  public constructor(
    readonly owner: Record<string, unknown>,
    readonly meta: ModulesMeta,
    readonly idb: IndexedDB,
    modloader?: ModLoader
  ) {
    super(modloader);
    this.registry = {
      modules: this.items,
      states: new Map(),
      sources: new Map(),
      dependencies: new Map(),
      dependents: new Map()
    };
  }

  public static traverse(roots: Iterable<string>, links: ReadonlyMap<string, Iterable<string>>, excluded: ReadonlySet<string> = new Set()): Set<string> {
    const visited = new Set<string>();
    for (const name of roots) if (!excluded.has(name)) visited.add(name);
    for (const name of visited) for (const next of links.get(name) ?? []) if (!excluded.has(next)) visited.add(next);
    return visited;
  }

  public async with<T>(source: string, callback: () => T | Promise<T>): Promise<T> {
    this.sourceStack.push(source);
    try {
      return await callback();
    } finally {
      this.sourceStack.pop();
      if (this.initPhase.preInitCompleted && !this.preRunning && !this.sourceStack.length) {
        this.queuePre();
        await this.late;
      }
    }
  }

  public override add<T extends object>(name: string, module: T & Module, dependencies: string[] = []): boolean {
    if (this.has(name)) {
      this.write(`模块 ${name} 已注册`, 'WARN', 'modules');
      return false;
    }

    const core = this.owner;
    const source = this.sourceStack.at(-1) ?? '';
    const deps = new Set([...(module.dependencies ?? []), ...dependencies]);

    if (Modules.traverse(deps, this.registry.dependencies).has(name)) {
      this.write(`模块 ${name} 注册失败: 存在循环依赖`, 'ERROR', 'modules');
      return false;
    }

    const descriptor = Object.getOwnPropertyDescriptor(module, 'log');
    if (descriptor ? !descriptor.writable : !Object.isExtensible(module)) {
      this.write(`模块 ${name} 注册失败: 无法附加诊断日志`, 'WARN', 'modules');
      return false;
    }

    const exposed = module.exposed === true;
    const windowExposed = module.exposed === 'window';
    const lifecycle = this.hasLifecycle(module);

    if (exposed) {
      if (core[name] != null) {
        this.write(`暴露模块 ${name} 挂载失败: 名称冲突`, 'WARN', 'modules');
        return false;
      }
      core[name] = module;
    }
    if (windowExposed) {
      if (typeof window === 'undefined') {
        this.write(`暴露模块 ${name} 挂载到 window 失败: window 不可用`, 'WARN', 'modules');
        return false;
      }
      if (name in window) {
        this.write(`暴露模块 ${name} 挂载到 window 失败: 名称冲突`, 'WARN', 'modules');
        return false;
      }
      Reflect.set(window, name, module);
    }

    const state = (exposed || windowExposed) && !lifecycle ? ModuleState.EXPOSED : ModuleState.REGISTERED;

    const log = this.scoped(`modules:${name}`);
    if (descriptor?.writable) (module as Module).log = log;
    else Object.defineProperty(module, 'log', { value: log, enumerable: false });

    super.add(name, module);
    this.order = undefined;
    this.registry.states.set(name, state);
    this.registry.sources.set(name, source);
    this.registry.dependencies.set(name, deps);

    for (const dep of deps) {
      const dependents = this.registry.dependents.get(dep) ?? new Set<string>();
      dependents.add(name);
      this.registry.dependents.set(dep, dependents);
    }

    const builtin = this.meta.core.includes(name);
    if (builtin || module.protected === true) this.protectedNames.add(name);
    if (builtin) {
      Object.seal(module);
      this.mount(name);
    } else this.disable();
    if (this.initPhase.preInitCompleted && !this.sourceStack.length) this.queuePre();
    this.write(
      `${exposed || windowExposed ? '注册暴露模块' : '注册模块'}: ${name}` + (deps.size ? `, 依赖: [${[...deps].join(', ')}]` : ' (无依赖)') + (source ? ` (来源: ${source})` : ''),
      'DEBUG',
      'modules'
    );

    return true;
  }

  public override get(name: string): Module | undefined {
    if (this.registry.states.get(name) === ModuleState.DISABLED) return undefined;
    return super.get(name);
  }

  public get dependencyGraph(): DependencyGraph {
    const graph: DependencyGraph = {};

    for (const [name, module] of this.registry.modules) {
      const state = this.registry.states.get(name);
      const dependencies = [...(this.registry.dependencies.get(name) ?? [])];

      graph[name] = {
        protected: this.protectedNames.has(name),
        exposed: module.exposed === true || module.exposed === 'window',
        lifecycle: this.hasLifecycle(module),
        dependencies,
        dependents: [...(this.registry.dependents.get(name) ?? [])],
        allDependencies: [...Modules.traverse(dependencies, this.registry.dependencies)],
        state: typeof state === 'number' ? String(ModuleState[state] ?? `UNKNOWN(${state})`) : (state ?? 'UNKNOWN'),
        source: this.registry.sources.get(name) ?? ''
      };
    }

    return graph;
  }

  public run(phase: 'pre'): Promise<void>;
  public run(phase: 'init' | 'load' | 'post'): void;
  public run(phase: 'pre' | 'init' | 'load' | 'post'): Promise<void> | void {
    if (phase === 'pre') return this.prepare();

    if (!this.initPhase.preInitCompleted) {
      this.write(`模块 ${phase} 阶段执行失败: preInit 尚未完成`, 'ERROR', 'modules');
      return;
    }

    if (phase === 'init') {
      this.init();

      if (!this.initPhase.mainInitCompleted) {
        this.initPhase.mainInitCompleted = true;
        this.write('主初始化完成', 'DEBUG', 'modules');
      }
    } else if (!this.initPhase.mainInitCompleted) return;

    if (phase === 'load') this.phase('loadInit', '存档初始化');
    this.phase('postInit', '后初始化');
  }

  public async load(): Promise<void> {
    try {
      const record = (await this.idb.with(['settings'], 'readonly', tx => tx.objectStore('settings').get('Modules'))) as ModuleSettings | undefined;
      this.disabledNames = new Set(record?.value?.disabled?.map(module => module.name) ?? []);
    } catch (error) {
      this.write(`模块禁用设置读取失败: ${Diagnostics.message(error)}`, 'WARN', 'modules');
      this.disabledNames ??= new Set();
    }
    this.disable();
  }

  private async prepare(): Promise<void> {
    if (this.initPhase.preInitCompleted) return;
    if (this.preInitTask) return this.preInitTask;

    const task = (async () => {
      if (!this.disabledNames) await this.load();
      await this.pre();
      this.initPhase.preInitCompleted = true;
      this.write('预初始化完成', 'DEBUG', 'modules');
    })();

    this.preInitTask = task;

    try {
      await task;
    } finally {
      if (this.preInitTask === task) this.preInitTask = null;
    }
  }

  private queuePre(): void {
    if (this.preRunning || this.preQueued) return;
    this.preQueued = true;
    this.late = this.late
      .then(async () => {
        this.preQueued = false;
        await this.pre();
      })
      .catch(error => this.write(`late module 预初始化失败: ${Diagnostics.message(error)}`, 'ERROR', 'modules', error));
  }

  public cascade(action: 'enable' | 'disable', names: Iterable<string>): Set<string> {
    const links = action === 'enable' ? this.registry.dependencies : this.registry.dependents;
    return Modules.traverse(names, links, this.protectedNames);
  }

  private disable(): void {
    if (!this.disabledNames?.size) return;
    const core = this.owner;
    for (const name of this.cascade('disable', this.disabledNames)) {
      const module = this.registry.modules.get(name);
      if (!module || this.registry.states.get(name) === ModuleState.DISABLED) continue;
      this.order = undefined;
      this.registry.states.set(name, ModuleState.DISABLED);
      this.pendingInit.delete(name);
      if (core[name] === module) delete core[name];
      if (typeof window !== 'undefined' && Reflect.get(window, name) === module) Reflect.deleteProperty(window, name);
      this.write(`模块 ${name} 被禁用，跳过初始化`, 'DEBUG', 'modules');
    }
  }

  private async pre(): Promise<void> {
    this.preRunning = true;
    try {
      do {
        for (const name of this.topologicalOrder()) {
          if (this.registry.states.get(name) !== ModuleState.REGISTERED || this.pendingInit.has(name)) continue;

          const module = this.registry.modules.get(name);
          if (!module || !this.ready(name, true)) continue;

          const result = await this.execute(module, 'preInit', `modules:${name}`);
          if (result.ok) this.pendingInit.add(name);
          else this.registry.states.set(name, ModuleState.ERROR);
        }
      } while (!this.order);
    } finally {
      this.preRunning = false;
    }
  }

  private init(): void {
    for (const name of this.pendingInit) {
      this.pendingInit.delete(name);
      const module = this.get(name);
      if (!module || !this.ready(name, false)) continue;

      const result = this.execute(module, 'Init', `modules:${name}`);
      this.registry.states.set(name, result.ok ? ModuleState.MOUNTED : ModuleState.ERROR);
    }
  }

  private phase(phase: 'loadInit' | 'postInit', label: string): void {
    for (const name of this.topologicalOrder()) {
      if (this.registry.states.get(name) !== ModuleState.MOUNTED) continue;
      const module = this.registry.modules.get(name);
      if (module?.[phase]) this.execute(module, phase, `modules:${name}`);
    }
    this.write(`${label}完成`, 'DEBUG', 'modules');
  }

  private ready(name: string, preInit: boolean): boolean {
    for (const dep of this.registry.dependencies.get(name) ?? []) {
      const state = this.registry.states.get(dep);
      if (state === ModuleState.EXPOSED || state === ModuleState.MOUNTED) continue;
      if (!preInit || !this.pendingInit.has(dep)) return false;
    }
    return true;
  }

  private mount(name: string): void {
    const { core } = this.meta;
    for (const dep of this.registry.dependencies.get(name) ?? []) if (core.includes(dep) && this.owner[dep] == null) return;
    this.owner[name] ??= this.registry.modules.get(name);
    this.write(`[${name}] 核心模块已挂载`, 'DEBUG', 'modules');
    for (const next of this.registry.dependents.get(name) ?? []) if (core.includes(next) && this.owner[next] == null) this.mount(next);
  }

  private topologicalOrder(): string[] {
    if (this.order) return this.order;
    const inDegree = new Map<string, number>();
    const order: string[] = [];
    for (const name of this.registry.modules.keys()) {
      const deps = [...(this.registry.dependencies.get(name) ?? [])].filter(dep => this.registry.states.get(dep) !== ModuleState.EXPOSED);
      inDegree.set(name, deps.length);
      if (!deps.length) order.push(name);
    }

    for (const name of order) {
      if (this.registry.states.get(name) === ModuleState.EXPOSED) continue;
      for (const dependent of this.registry.dependents.get(name) ?? []) {
        const degree = (inDegree.get(dependent) ?? 0) - 1;
        inDegree.set(dependent, degree);
        if (!degree) order.push(dependent);
      }
    }

    this.order = order;
    return order;
  }

  private hasLifecycle(module: Module): boolean {
    return !!(module.preInit || module.Init || module.loadInit || module.postInit);
  }
}

export default Modules;
