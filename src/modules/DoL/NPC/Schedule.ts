import maplebirch from '../../../core';
import dol from '../Host';
import type { DateRule } from '../Dynamic';

export type ScheduleCondition = (date: EnhancedDate) => boolean;
type ScheduleRule = ScheduleCondition | DateRule;

export type ScheduleTime = number | [number, number?];
export interface ScheduleEntry {
  location: string;
  activity?: string;
  message?: string;
}
type Destination = string | ScheduleEntry;
export type ScheduleLocation = Destination | ((date: EnhancedDate) => Destination | Schedule | void | null | undefined);
export type ScheduleBuilder = (schedule: Schedule) => void | Schedule;

export interface DailyScheduleConfig extends ScheduleEntry {
  time: ScheduleTime;
}

export interface SpecialScheduleConfig {
  condition: ScheduleRule;
  location: ScheduleLocation;
}

export interface ScheduleConfig {
  native?: boolean;
  daily?: DailyScheduleConfig[];
  special?: SpecialScheduleConfig[];
}

export interface EnhancedDate extends DateTime {
  schedule: Schedule;
  original?: Readonly<ScheduleEntry>;
  schoolDay: boolean;
  spring: boolean;
  summer: boolean;
  autumn: boolean;
  winter: boolean;
  dawn: boolean;
  daytime: boolean;
  dusk: boolean;
  night: boolean;
  weekEnd: boolean;
  isAt(time: ScheduleTime): boolean;
  isAfter(time: ScheduleTime): boolean;
  isBefore(time: ScheduleTime): boolean;
  isBetween(start: ScheduleTime, end: ScheduleTime): boolean;
  isHour(...hours: number[]): boolean;
  isHourBetween(start: number, end: number): boolean;
  isMinuteBetween(start: number, end: number): boolean;
}

class Clock {
  private static Date?: new (date: DateTime) => EnhancedDate;

  public static create(): EnhancedDate {
    const CurrentDate = (this.Date ??= this.build());
    return new CurrentDate(Time.date);
  }

  private static minutes(value: ScheduleTime): number {
    return Array.isArray(value) ? value[0] * 60 + (value[1] ?? 0) : value * 60;
  }

  private static within(value: number, start: number, end: number): boolean {
    return start <= end ? value >= start && value <= end : value >= start || value <= end;
  }

  private static build(): new (date: DateTime) => EnhancedDate {
    class CurrentDate extends DateTime {
      private nested?: Schedule;

      public get schedule(): Schedule {
        return (this.nested ??= new Schedule());
      }

      public get schoolDay() {
        return Time.schoolDay;
      }
      public get spring() {
        return Time.season === 'spring';
      }
      public get summer() {
        return Time.season === 'summer';
      }
      public get autumn() {
        return Time.season === 'autumn';
      }
      public get winter() {
        return Time.season === 'winter';
      }
      public get dawn() {
        return Time.dayState === 'dawn';
      }
      public get daytime() {
        return Time.dayState === 'day';
      }
      public get dusk() {
        return Time.dayState === 'dusk';
      }
      public get night() {
        return Time.dayState === 'night';
      }

      private get minutes() {
        return this.hour * 60 + this.minute;
      }
      public isAt(time: ScheduleTime) {
        return this.minutes === Clock.minutes(time);
      }
      public isAfter(time: ScheduleTime) {
        return this.minutes > Clock.minutes(time);
      }
      public isBefore(time: ScheduleTime) {
        return this.minutes < Clock.minutes(time);
      }
      public isBetween(start: ScheduleTime, end: ScheduleTime) {
        return Clock.within(this.minutes, Clock.minutes(start), Clock.minutes(end));
      }
      public isHour(...hours: number[]) {
        return hours.includes(this.hour);
      }
      public isHourBetween(start: number, end: number) {
        return Clock.within(this.hour, start, end);
      }
      public isMinuteBetween(start: number, end: number) {
        return Clock.within(this.minute, start, end);
      }
    }

    for (const [key, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(Time))) {
      if (!descriptor.enumerable || typeof descriptor.value === 'function' || key in Time.date || key in CurrentDate.prototype) continue;
      Object.defineProperty(CurrentDate.prototype, key, { get: () => Reflect.get(Time, key) });
    }
    return CurrentDate;
  }
}

const characters = ['Robin', 'Sydney', 'Kylar', 'Bailey', 'Gwylan'] as const;
type Character = (typeof characters)[number];
type LocationQuery = 'Bailey' | 'Gwylan';

class Native {
  private readonly active = new Set<string>();
  private readonly queries = new Map<LocationQuery, () => string>();
  private robinLocation?: typeof getRobinLocation;
  private readonly sydneyResult = new WeakMap<object, ScheduleEntry>();

  public enable(name: string): void {
    if (!characters.includes(name as Character)) throw new Error(`没有可绑定的原版日程: ${name}`);
    if (this.active.has(name)) return;
    this.active.add(name);
    maplebirch.once(':sugarcube', () => {
      const { scope } = maplebirch.host.sugarcube;
      switch (name) {
        case 'Robin':
          scope.getRobinLocation = this.robin(scope.getRobinLocation);
          break;
        case 'Bailey':
          scope.getBaileyLocation = this.location(name, scope.getBaileyLocation);
          break;
        case 'Gwylan':
          scope.gwylanSchedule = this.location(name, scope.gwylanSchedule);
          break;
        case 'Kylar':
          scope.getKylarLocation = this.kylar(scope.getKylarLocation);
          break;
        case 'Sydney': {
          const original = scope.sydneySchedule;
          scope.sydneySchedule = () => {
            original();
            this.sydney();
          };
          maplebirch.tool.macro.after('sydneySchedule', () => this.sydney(), ':storyinit');
        }
      }
    });
  }

  private location(name: LocationQuery, original: () => string): () => string {
    this.queries.set(name, original);
    return () => this.read(name, original).location;
  }

  private read(name: LocationQuery, query: () => string): ScheduleEntry {
    const base = { location: (this.queries.get(name) ?? query)() };
    return Schedule.schedules.get(name)?.resolve(base) ?? base;
  }

  private robin(original: typeof getRobinLocation): typeof getRobinLocation {
    this.robinLocation = original;
    return () => {
      const location = original();
      if (!location) return location;
      const result = Schedule.schedules.get('Robin')?.resolve({ location });
      if (!result || result.location === location) return location;
      return (dol.temporary.robin_location = result.location);
    };
  }

  private kylar(original: typeof getKylarLocation): typeof getKylarLocation {
    return () => {
      const entry = original();
      const result = Schedule.schedules.get('Kylar')?.resolve({ location: entry.area, activity: entry.state });
      return result ? { area: result.location, state: result.activity ?? entry.state } : entry;
    };
  }

  private sydney(): void {
    const temp = dol.temporary;
    this.sydneyResult.delete(temp);
    const original = this.sydneyEntry();
    if (!original) return;
    const result = Schedule.schedules.get('Sydney')?.resolve(original);
    if (!result) return;
    temp.sydney_location = result.location;
    if (result.message != null || original.location !== result.location) temp.sydney_location_message = result.message ?? result.location;
    if (result.location === 'temple' && result.activity != null) dol.variables.sydney_templeWork = result.activity;
    this.sydneyResult.set(temp, result);
  }

  private sydneyEntry(): ScheduleEntry | undefined {
    const { sydney_location: location, sydney_location_message: message } = dol.temporary;
    if (location) return { location, message, activity: location === 'temple' ? dol.variables.sydney_templeWork : undefined };
  }

  public current(name: string): ScheduleEntry | undefined {
    const vars = dol.variables;
    const temp = dol.temporary;
    const npc = dol.characters.npc[name];
    if (!npc) return;
    switch (name) {
      case 'Robin':
        if (npc.init === 1 && vars.robin) return this.readRobin();
        break;
      case 'Kylar': {
        const { area, state } = getKylarLocation();
        return { location: area, activity: state };
      }
      case 'Gwylan':
        if (vars.robin && vars.daily?.gwylan) return this.read(name, gwylanSchedule);
        break;
      case 'Bailey':
        return this.read(name, getBaileyLocation);
      case 'Sydney': {
        const current = this.sydneyEntry();
        const result = this.sydneyResult.get(temp);
        if (current && result?.location === current.location && current.location !== 'temple') current.activity = result.activity;
        return current;
      }
      case 'Avery':
        if (npc.init !== 1 || npc.state === 'dismissed') return;
        return { location: temp.avery_available === 'office' ? 'office' : '', activity: temp.avery_available ?? vars.avery_mansion?.schedule };
    }
  }

  private readRobin(): ScheduleEntry | undefined {
    const temp = dol.temporary;
    const existed = Object.hasOwn(temp, 'robin_location');
    const previous = temp.robin_location;
    try {
      delete temp.robin_location;
      const location = (this.robinLocation ?? getRobinLocation)();
      if (!location) return;
      const base = { location };
      return Schedule.schedules.get('Robin')?.resolve(base) ?? base;
    } finally {
      if (existed) temp.robin_location = previous;
      else delete temp.robin_location;
    }
  }
}

export class Schedule {
  public static readonly schedules = new Map<string, Schedule>();
  private static readonly native = new Native();
  private base?: ScheduleEntry;
  private linked = false;

  public get bound(): boolean {
    return this.linked;
  }

  public bind(enabled = true): this {
    if (!this.name) throw new Error('子日程不能绑定原版');
    if (enabled) Schedule.native.enable(this.name);
    this.linked = enabled;
    return this;
  }

  public constructor(private readonly name?: string) {}

  public static set(name: string, config: ScheduleConfig | ScheduleBuilder): Schedule {
    const schedule = this.clear(name);
    if (typeof config === 'function') {
      const result = config(schedule);
      if (result instanceof Schedule) {
        this.schedules.set(name, result);
        return result;
      }
    } else {
      if (config.native) schedule.bind();
      for (const { time, ...entry } of config.daily ?? []) schedule.at(time, entry.activity == null && entry.message == null ? entry.location : entry);
      for (const { condition, location } of config.special ?? []) schedule.when(condition, location);
    }
    return schedule;
  }

  public static get(name: string): Schedule {
    return this.schedules.get(name) ?? this.clear(name);
  }

  public static clear(name: string): Schedule {
    const schedule = new Schedule(name);
    this.schedules.set(name, schedule);
    return schedule;
  }

  public static clearAll(): void {
    this.schedules.clear();
  }

  public static present(location: string): string[] {
    if (!location) return [];
    const people: string[] = [];
    for (const [id, schedule] of this.schedules) if (schedule.location === location) people.push(id);
    return people;
  }

  public static get npcList(): string[] {
    const people = new Set(dol.setup.NPCNameList);
    for (const key of Object.keys(dol.variables.per_npc ?? {})) people.add('per:' + key);
    for (const id of this.schedules.keys()) if (!id.startsWith('per:')) people.add(id);
    return [...people];
  }

  public static get location(): Record<string, string> {
    return Object.fromEntries(this.npcList.map(name => [name, this.schedules.get(name)?.location ?? this.native.current(name)?.location ?? '']));
  }

  public daily: Destination[] = [];
  private readonly rules = new Map<ScheduleRule, ScheduleLocation>();

  public at(scheduleConfig: ScheduleTime, location: Destination): this {
    const [start, end = start] = Array.isArray(scheduleConfig) ? scheduleConfig : [scheduleConfig];
    if (![start, end].every(hour => Number.isInteger(hour) && hour >= 0 && hour < 24)) {
      maplebirch.npc.log('日程小时必须是 0 至 23 的整数', 'ERROR');
      return this;
    }
    const last = end < start ? end + 24 : end;
    for (let hour = start; hour <= last; hour++) this.daily[hour % 24] = location;
    return this;
  }

  public when(condition: ScheduleRule, location: ScheduleLocation): this {
    this.rules.set(condition, location);
    return this;
  }

  public remove(condition: ScheduleRule): this {
    this.rules.delete(condition);
    return this;
  }

  public get location(): string {
    return this.current.location;
  }

  public get current(): ScheduleEntry {
    if (this.base) return { ...this.base };
    if (this.name?.startsWith('per:') && !maplebirch.npc.get(this.name)) return { location: '' };
    if (!this.bound) {
      const result = this.plan();
      if (result) return result;
    }
    return (this.name && Schedule.native.current(this.name)) || { location: '' };
  }

  public resolve(original: ScheduleEntry): ScheduleEntry | undefined {
    if (!this.bound || this.base || dol.variables.replayScene) return;
    this.base = original;
    try {
      return this.plan(original);
    } finally {
      this.base = undefined;
    }
  }

  private plan(original?: ScheduleEntry): ScheduleEntry | undefined {
    if (this.rules.size) {
      const date = Clock.create();
      date.original = original;
      for (const [condition, location] of this.rules) {
        try {
          if (!(typeof condition === 'function' ? condition(date) : maplebirch.dynamic.Time.matches(condition, date))) continue;
          const result = typeof location === 'function' ? location(date) : location;
          if (result instanceof Schedule) return result.current;
          if (result == null) return date.schedule.current;
          return this.entry(result);
        } catch (error) {
          maplebirch.npc.log(`日程 ${this.name ?? ''} 执行失败`, 'ERROR', error);
        }
      }
    }
    if (this.daily.length) {
      const hour = Time.hour;
      for (let offset = 0; offset < 24; offset++) {
        const target = this.daily[(hour - offset + 24) % 24];
        if (target) return this.entry(target);
      }
    }
  }

  private entry(value: Destination): ScheduleEntry {
    return typeof value === 'string' ? { location: value } : { ...value };
  }
}

export default Schedule;
