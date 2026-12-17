import Diagnostics from '../../../infra/Diagnostics';
import type DoLDynamic from '../Dynamic';
import { OrderedCatalog } from '../../../infra/Catalog';
import Event, { type EventOptions } from '../../Dynamic/Event';
import patchDateTime, { TimeConstants } from './DateTime';
import dol from '../Host';

const eventTypes = ['onSec', 'onMin', 'onHour', 'onDay', 'onWeek', 'onMonth', 'onYear', 'onBefore', 'onThread', 'onAfter', 'onTimeTravel'] as const;
export type TimeEventType = (typeof eventTypes)[number];

type TimeUnit = 'sec' | 'min' | 'hour' | 'day' | 'week' | 'month' | 'year';

interface AccumulateConfig {
  unit: TimeUnit;
  target?: number;
}

export interface TimeData {
  prevDate?: DateTime;
  currentDate?: DateTime;
  changes?: Record<TimeUnit, number>;

  triggeredByAccumulator?: {
    unit: TimeUnit;
    target: number;
    count: number;
  };

  exactPoints?: {
    min: boolean;
    hour: boolean;
    day: boolean;
    week: boolean;
    month: boolean;
    year: boolean;
  };

  passed?: number;
  sec?: number;
  min?: number;
  hour?: number;
  day?: number;
  week?: number;
  month?: number;
  year?: number;
  weekday?: [number, number];
  detailedDiff?: ReturnType<DateTime['compareWith']>;
  timeStamp?: number;
  prev?: DateTime;
  current?: DateTime;
  diffSeconds?: number;
  direction?: 'forward' | 'backward';
  isLeap?: boolean;
}

export interface DateRule {
  year?: number;
  month?: number;
  day?: number;
  weekDay?: number | readonly number[];
  every?: number;
  from?: number;
}

export interface TimeEventOptions extends EventOptions {
  date?: DateRule;
  action?: (data: TimeData) => void;
  cond?: (data: TimeData) => boolean;
  accumulate?: AccumulateConfig;
  exact?: boolean;
}

export interface TimeTravelOptions {
  target?: DateTime;
  year?: number;
  month?: number;
  day?: number;
  hour?: number;
  minute?: number;
  second?: number;
  addYears?: number;
  addMonths?: number;
  addDays?: number;
  addHours?: number;
  addMinutes?: number;
  addSeconds?: number;
}

// prettier-ignore
const unitEvents: Array<{ type: TimeEventType; unit: TimeUnit; exact?: keyof NonNullable<TimeData['exactPoints']> }> = [
  { type: 'onYear' , unit: 'year' , exact: 'year' },
  { type: 'onMonth', unit: 'month', exact: 'month' },
  { type: 'onWeek' , unit: 'week' , exact: 'week' },
  { type: 'onDay'  , unit: 'day'  , exact: 'day' },
  { type: 'onHour' , unit: 'hour' , exact: 'hour' },
  { type: 'onMin'  , unit: 'min'  , exact: 'min' },
  { type: 'onSec'  , unit: 'sec' }
];

class TimeEvent extends Event {
  private readonly date?: DateRule;
  private action?: (data: TimeData) => void;
  private cond: (data: TimeData) => boolean;
  private readonly exact: boolean;
  private readonly point?: keyof NonNullable<TimeData['exactPoints']>;
  private accumulate?: AccumulateConfig;
  private target = 1;

  public constructor(
    id: string,
    public readonly type: TimeEventType,
    options: TimeEventOptions,
    manager: DoLDynamic
  ) {
    super(id, options, manager, type);
    this.date = options.date;
    this.action = options.action;
    this.cond = options.cond ?? (() => true);
    this.exact = !!options.exact;
    if (this.exact) this.point = unitEvents.find(entry => entry.type === type)?.exact;
    this.accumulate = options.accumulate;
    if (this.accumulate) this.target = Math.max(1, Math.floor(this.accumulate.target ?? 1));
  }

  public tryRun(data: TimeData, accumulatedOnly = false): boolean {
    if (this.accumulate) return this.runAccumulated(data);
    if (accumulatedOnly || (this.exact && !this.isExactPoint(data))) return false;
    return this.execute(data);
  }

  private runAccumulated(data: TimeData): boolean {
    const accumulate = this.accumulate!;
    const constants = TimeManager.TimeConstants;
    const seconds = ({ sec: 1, min: constants.secondsPerMinute, hour: constants.secondsPerHour, day: constants.secondsPerDay, week: constants.secondsPerDay * 7 } as Partial<Record<TimeUnit, number>>)[
      accumulate.unit
    ];
    const delta = seconds ? Math.abs(data.diffSeconds ?? (data.changes?.[accumulate.unit] ?? 0) * seconds) : (data.changes?.[accumulate.unit] ?? 0);
    if (!Number.isFinite(delta) || delta <= 0) return false;
    const timer = this.timer;
    const elapsed = (timer.elapsed ?? 0) + delta;
    const target = this.target * (seconds ?? 1);
    if (elapsed < target || (this.exact && !this.isExactPoint(data))) {
      timer.elapsed = elapsed;
      return false;
    }
    const count = Math.floor(elapsed / target);
    timer.elapsed = elapsed % target;
    return this.execute({
      ...data,
      triggeredByAccumulator: {
        unit: accumulate.unit,
        target: this.target,
        count
      }
    });
  }

  private execute(data: TimeData): boolean {
    if (!this.action || !this.ready() || (this.date && !TimeManager.matches(this.date, data.currentDate ?? data.prevDate))) return false;
    return this.evaluate('cond', this.cond, data) && this.fire(this.action, data) && this.once;
  }

  private isExactPoint(data: TimeData): boolean {
    if (!data.prevDate || !data.currentDate) return false;
    return this.point ? !!data.exactPoints?.[this.point] : this.type !== 'onSec' || data.diffSeconds !== 0;
  }
}

export class TimeManager {
  private readonly timeEvents = Object.fromEntries(eventTypes.map(type => [type, new OrderedCatalog<TimeEvent>()])) as Record<TimeEventType, OrderedCatalog<TimeEvent>>;
  private vanilla!: Pick<TimeAPI, 'pass' | 'timeTravel'>;
  public readonly patchDateTime = patchDateTime;

  public readonly log: DoLDynamic['log'];
  public static get TimeConstants(): typeof TimeConstants {
    return window.TimeConstants ?? TimeConstants;
  }

  public get TimeConstants(): typeof TimeConstants {
    return TimeManager.TimeConstants;
  }

  public constructor(private readonly manager: DoLDynamic) {
    this.log = (...args) => manager.log(...args);
    manager.core.once(':sugarcube', () => {
      this.vanilla = { pass: Time.pass.bind(Time), timeTravel: Time.timeTravel.bind(Time) };
    });
  }

  public get events(): Readonly<Record<string, ReadonlyMap<string, TimeEvent>>> {
    return Object.fromEntries(Object.entries(this.timeEvents).map(([type, events]) => [type, events.entries]));
  }

  public Init(): void {
    Time.pass = seconds => this.handleTimePass(seconds);
    Time.timeTravel = date => this.handleTimeTravel(date);
    this.log('时间事件系统已激活', 'DEBUG');
  }

  public add(type: TimeEventType, id: string, options: TimeEventOptions): boolean {
    const event = new TimeEvent(id, type, options, this.manager);
    return this.timeEvents[type]?.add(id, event, -event.priority) ?? false;
  }

  public remove(type: TimeEventType, id: string): boolean {
    return this.timeEvents[type]?.remove(id) ?? false;
  }

  public readonly matches = TimeManager.matches;

  public static matches(rule: DateRule, date = Time.date): boolean {
    const { year, month, day, weekDay, every = 1, from } = rule;
    if (year != null && date.year !== year) return false;
    if (month != null && date.month !== month) return false;
    if (day != null && date.day !== day) return false;
    if (weekDay != null && !(typeof weekDay === 'number' ? weekDay === date.weekDay : weekDay.includes(date.weekDay))) return false;
    if (every === 1 && from == null) return true;
    const unit = TimeConstants.secondsPerDay;
    const days = Math.floor(date.timeStamp / unit) - Math.floor((from ?? 0) / unit);
    return (from == null || days >= 0) && Number.isInteger(every) && every > 0 && days % every === 0;
  }

  public *dates({ prevDate, currentDate }: TimeData, rule: DateRule = {}): Generator<DateTime> {
    if (!prevDate || !currentDate) return;
    const day = TimeConstants.secondsPerDay;
    for (let at = prevDate.midnight.timeStamp + day; at <= currentDate.timeStamp; at += day) {
      const date = new DateTime(at);
      if (this.matches(rule, date)) yield date;
    }
  }

  public periods({ prevDate, currentDate }: TimeData, seconds: number, from = 0): number {
    if (!prevDate || !currentDate || !Number.isFinite(seconds) || seconds <= 0) return 0;
    return Math.floor((currentDate.timeStamp - from) / seconds) - Math.floor((prevDate.timeStamp - from) / seconds);
  }

  public timeTravel(options: TimeTravelOptions = {}): boolean {
    try {
      this.handleTimeTravel(this.targetDate(options));
      return true;
    } catch (error) {
      this.log(`时间跳转失败: ${Diagnostics.message(error)}`, 'ERROR');
      return false;
    }
  }

  public updateTimeLanguage(choice?: 'JournalTime'): string | boolean {
    if (choice !== 'JournalTime') return false;
    const date = new window.DateTime(Time.date);
    const year = Math.abs(date.year);
    const eraEN = date.year > 0 ? 'AD' : 'BC';
    const eraCN = date.year > 0 ? '公元' : '公元前';
    return lanSwitch(`It is ${getFormattedDate(date)}, ${year}${eraEN}.`, `今天是${eraCN}${year}年${date.month}月${date.day}日。`);
  }

  private handleTimePass(seconds: number): unknown {
    if (!Number.isFinite(seconds) || seconds < 0) return;
    const prevDate = new window.DateTime(Time.date);
    const beforeData: TimeData = {
      passed: seconds,
      timeStamp: dol.variables.timeStamp,
      prev: prevDate,
      prevDate
    };
    this.trigger('onBefore', beforeData);
    if (typeof beforeData.passed === 'number' && Number.isFinite(beforeData.passed) && beforeData.passed >= 0) seconds = beforeData.passed;
    const passResult = this.vanilla.pass(seconds);
    const currentDate = new window.DateTime(Time.date);
    const eventData = this.timeData(prevDate, currentDate, seconds);
    void this.manager.core.trigger(':timeChange', eventData);
    this.trigger('onThread', eventData);
    for (const { type, unit, exact } of unitEvents) {
      const elapsed = eventData.changes?.[unit];
      const crossed = exact && eventData.exactPoints?.[exact];
      this.trigger(type, eventData, !elapsed && !crossed);
    }
    this.trigger('onAfter', eventData);
    return passResult;
  }

  private handleTimeTravel(targetDate: DateTime): unknown {
    const prevDate = new window.DateTime(Time.date);
    const target = new window.DateTime(targetDate);
    if (target.timeStamp < this.TimeConstants.MIN_DATE.timeStamp || target.timeStamp > this.TimeConstants.MAX_DATE.timeStamp) throw new Error(`Invalid time travel target: ${target.timeStamp}`);
    const weather = dol.variables.weatherObj;
    const keypoints = weather && { keypointsArr: weather.keypointsArr, fogKeypoints: weather.fogKeypoints };
    let result: unknown;
    let eventData: TimeData;
    try {
      result = this.vanilla.timeTravel(target);
      Weather.Observables.checkForUpdate();
      const currentDate = new window.DateTime(Time.date);
      eventData = this.timeData(prevDate, currentDate, currentDate.timeStamp - prevDate.timeStamp);
    } catch (error) {
      if (keypoints) Object.assign(weather, keypoints);
      Time.setDate(prevDate);
      throw error;
    }
    void this.manager.core.trigger(':timeChange', eventData);
    this.trigger('onTimeTravel', eventData);
    return result;
  }

  private targetDate(options: TimeTravelOptions): DateTime {
    const current = new window.DateTime(Time.date);
    if (options.target) return new window.DateTime(options.target);
    if (['year', 'month', 'day', 'hour', 'minute', 'second'].some(key => options[key as keyof TimeTravelOptions] !== undefined)) {
      return new window.DateTime(
        options.year ?? current.year,
        options.month ?? current.month,
        options.day ?? current.day,
        options.hour ?? current.hour,
        options.minute ?? current.minute,
        options.second ?? current.second
      );
    }
    if (['addYears', 'addMonths', 'addDays', 'addHours', 'addMinutes', 'addSeconds'].some(key => options[key as keyof TimeTravelOptions] !== undefined)) {
      return new window.DateTime(current)
        .addYears(options.addYears ?? 0)
        .addMonths(options.addMonths ?? 0)
        .addDays(options.addDays ?? 0)
        .addHours(options.addHours ?? 0)
        .addMinutes(options.addMinutes ?? 0)
        .addSeconds(options.addSeconds ?? 0);
    }
    throw new Error('无效的时间跳转参数');
  }

  private timeData(prevDate: DateTime, currentDate: DateTime, passedSeconds: number): TimeData {
    const elapsedSeconds = currentDate.timeStamp - prevDate.timeStamp;
    const absoluteSeconds = Math.abs(elapsedSeconds);
    const prevYear = DateTime.toSerialYear(prevDate.year);
    const currentYear = DateTime.toSerialYear(currentDate.year);
    const yearCrossed = prevDate.year !== currentDate.year;
    const monthCrossed = yearCrossed || prevDate.month !== currentDate.month;
    const dayCrossed = monthCrossed || prevDate.day !== currentDate.day;
    const hourCrossed = dayCrossed || prevDate.hour !== currentDate.hour;
    const weekCrossed =
      Math.floor(prevDate.timeStamp / this.TimeConstants.secondsPerDay) - prevDate.weekDay !== Math.floor(currentDate.timeStamp / this.TimeConstants.secondsPerDay) - currentDate.weekDay;
    const changes: Record<TimeUnit, number> = {
      sec: absoluteSeconds,
      min: Math.floor(absoluteSeconds / this.TimeConstants.secondsPerMinute),
      hour: Math.floor(absoluteSeconds / this.TimeConstants.secondsPerHour),
      day: Math.floor(absoluteSeconds / this.TimeConstants.secondsPerDay),
      week: Math.floor(absoluteSeconds / (this.TimeConstants.secondsPerDay * 7)),
      month: Math.abs((currentYear - prevYear) * 12 + currentDate.month - prevDate.month),
      year: Math.abs(currentYear - prevYear)
    };

    return {
      passed: passedSeconds,
      sec: elapsedSeconds,
      min: changes.min,
      hour: changes.hour,
      day: changes.day,
      week: changes.week,
      month: changes.month,
      year: changes.year,
      weekday: [prevDate.weekDay, currentDate.weekDay],
      prevDate,
      currentDate,
      prev: prevDate,
      current: currentDate,
      diffSeconds: elapsedSeconds,
      direction: elapsedSeconds >= 0 ? 'forward' : 'backward',
      detailedDiff: prevDate.compareWith(currentDate),
      changes,
      exactPoints: {
        min: hourCrossed || prevDate.minute !== currentDate.minute,
        hour: hourCrossed,
        day: dayCrossed,
        week: weekCrossed,
        month: monthCrossed,
        year: yearCrossed
      },
      isLeap: window.DateTime.isLeapYear(currentDate.year)
    };
  }

  private trigger(type: TimeEventType, eventData: TimeData, accumulatedOnly = false): void {
    const events = this.timeEvents[type];
    for (const { value: event } of events.ordered) {
      if (event.tryRun(eventData, accumulatedOnly)) events.remove(event.id);
    }
  }
}
