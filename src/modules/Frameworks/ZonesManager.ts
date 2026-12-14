import type { PassageDataItem } from '@scml/types/sugarcube-2-ModLoader/SC2DataInfoCache';
import type { MaplebirchCore } from '../../core';
import type { ScopedLog } from '../../infra/Diagnostics';
import ModLoader, { type SourcePatch } from '../../host/ModLoader';
import { append } from '../../utils/object';

export interface ZoneWidgetConfig {
  exclude?: string[];
  match?: RegExp;
  passage?: string | string[];
  widget: string;
  type?: 'function';
  func?: () => unknown;
}

interface CustomLinkZoneItem {
  position: number;
  widget: string | ZoneWidgetConfig;
}

type ZoneItem = string | ZoneWidgetConfig | CustomLinkZoneItem;
export type ZoneFunction = () => unknown;
export type PositionedZoneWidgetConfig = Omit<ZoneWidgetConfig, 'widget'> & { widget: [number, string] };
export type ZoneWidget = string | ZoneFunction | ZoneWidgetConfig | PositionedZoneWidgetConfig | [number, string | ZoneWidgetConfig];
export interface CustomLinkGroup {
  position: number;
  macro: string;
}

export type InitFunction = string | ZoneFunction;

export class ZonesManager {
  public readonly log: ScopedLog;
  public readonly core: MaplebirchCore;

  public data: Record<string, ZoneItem[]>;
  public specialWidget: (string | ZoneFunction)[] = [];
  public defaultData: Record<string, string | ZoneFunction> = {};
  public locationPassage: Record<string, SourcePatch[]> = {};
  public widgetPassage: Record<string, SourcePatch[]> = {};

  private readonly functions = new Map<string, ZoneFunction>();
  private readonly functionNames = new WeakMap<ZoneFunction, string>();
  private nextFunction = 0;

  public constructor(core: MaplebirchCore) {
    this.log = core.infra.diagnostics.scoped('zone');
    this.core = core;
    // prettier-ignore
    this.data = {
      Init                   : [],
      State                  : [],
      Header                 : [],
      Footer                 : [],
      Information            : [],
      Options                : [],
      Cheats                 : [],
      Statistics             : [],
      CloudSave              : [],
      Journal                : [],
      BeforeLinkZone         : [],
      AfterLinkZone          : [],
      CustomLinkZone         : [],
      CaptionDescription     : [],
      StatusBar              : [],
      MenuBig                : [],
      MenuSmall              : [],
      CaptionAfterDescription: [],
      HintMobile             : [],
      MobileStats            : [],
      CharaDescription       : [],
      DegreesBonusDisplay    : [],
      DegreesBox             : [],
      SkillsBonusDisplay     : [],
      SkillsBox              : [],
      SubjectBoxBonusDisplay : [],
      SchoolSubjectsBox      : [],
      SchoolMarksText        : [],
      WeaponBox              : [],
      ReputationModify       : [],
      Reputation             : [],
      FameModify             : [],
      Fame                   : [],
      StatusSocial           : [],
      NPCinit                : [],
      NPCinject              : [],
    };
  }

  public inject(...databases: Partial<Pick<ZonesManager, 'specialWidget' | 'defaultData' | 'locationPassage' | 'widgetPassage'>>[]): void {
    for (const db of databases) {
      for (const key of ['specialWidget', 'defaultData', 'locationPassage', 'widgetPassage'] as const) {
        if (db[key]) append(this[key], db[key]);
      }
    }
  }

  public addTo(zone: string, ...widgets: ZoneWidget[]): void {
    const target = this.data[zone];
    if (!target) {
      this.log(`区域 ${zone} 不存在`, 'ERROR');
      return;
    }
    for (const widget of widgets) {
      if (zone === 'CustomLinkZone') {
        const item = this.customLinkItem(widget);
        if (item) target.push(item);
        continue;
      }
      if (typeof widget === 'string') {
        target.push(widget);
        continue;
      }
      if (typeof widget === 'function') {
        let name = this.functionNames.get(widget);
        if (!name) {
          name = `maplebirch:zone:${++this.nextFunction}`;
          this.functionNames.set(widget, name);
        }
        this.functions.set(name, widget);
        target.push({ widget: name, type: 'function' });
        continue;
      }
      if (widget && typeof widget === 'object' && 'widget' in widget && typeof widget.widget === 'string') target.push({ ...widget, widget: widget.widget });
    }
  }

  public call(name: string): unknown {
    const fn = this.functions.get(name);
    if (!fn) {
      this.log(`区域函数不存在: ${name}`, 'WARN');
      return '';
    }
    return fn() ?? '';
  }

  public play(zone: 'CustomLinkZone', passageTitle?: string): CustomLinkGroup[];
  public play(zone: 'State' | 'BeforeLinkZone' | 'AfterLinkZone', passageTitle?: string): string;
  public play(zone: string, passageTitle?: string): string | CustomLinkGroup[];
  public play(zone: string, passageTitle?: string): string | CustomLinkGroup[] {
    const items = this.data[zone];
    if (!items || items.length === 0) return zone === 'CustomLinkZone' ? [] : '';
    const title = passageTitle ?? this.core.host.sugarcube.passage?.title ?? '';
    if (zone !== 'CustomLinkZone') return items.map(item => this.render(item, title)).join('');
    const groups = new Map<number, CustomLinkZoneItem[]>();
    for (const item of items as CustomLinkZoneItem[]) {
      if (!groups.has(item.position)) groups.set(item.position, []);
      groups.get(item.position)!.push(item);
    }
    return [...groups.entries()]
      .sort(([a], [b]) => a - b)
      .map(([position, links]) => ({
        position,
        macro: links.map(item => this.render(item.widget, title)).join('')
      }));
  }

  public install(): void {
    const { Config, State } = this.core.SugarCube;
    const { onProcess } = Config.passages;
    Config.passages.onProcess = passage => {
      const { title, text } = passage;
      if (title === 'PassageHeader') passage.text = `<div id='passage-header'>\n${text}\n<<maplebirchHeader>>\n</div>`;
      else if (title === 'PassageFooter') passage.text = `<div id='passage-footer'>\n<<maplebirchFooter>>\n${text}\n</div>`;
      else if (title === State.passage && title !== 'StoryCaption')
        passage.text = `<div id='passage-content'>\n<<= maplebirch.dynamic.State.trigger('gate')>>\n${text}\n<div id='append'></div>\n</div>`;
      return onProcess ? onProcess(passage) : passage.text;
    };
  }

  public patchModToGame(): void {
    const { modUtils } = this.core;
    const updates = new Map<string, PassageDataItem>();
    try {
      const name = 'Maplebirch Frameworks Widgets';
      updates.set(name, { id: 0, name, position: '100,100', size: '100,100', tags: ['widget'], content: this.widgets + this.specials });
      const init = modUtils.getPassageData('StoryInit');
      if (init && !init.content.includes('<<maplebirchInit>>')) updates.set(init.name, { ...init, content: init.content + '\n<<maplebirchInit>>\n' });

      for (const [patches, widget] of [
        [this.locationPassage, false],
        [this.widgetPassage, true]
      ] as const) {
        for (const [title, sets] of Object.entries(patches)) {
          const passage = updates.get(title) ?? modUtils.getPassageData(title);
          if (!passage || passage.tags.includes('widget') !== widget) {
            sets.forEach((set, index) =>
              this.core.infra.diagnostics.recordPatch({
                kind: 'passage',
                target: title,
                index: index + 1,
                pattern: String(set.src ?? set.srcmatch ?? set.srcmatchgroup ?? ''),
                matches: 0,
                applied: 0,
                status: passage ? 'invalid' : 'missing',
                error: passage ? 'Passage is registered in the wrong patch group' : 'Passage not found'
              })
            );
            this.log(`补丁目标不可用: ${title}`, 'WARN');
            continue;
          }
          let content = passage.content;
          sets.forEach((set, index) => {
            const { content: next, ...result } = ModLoader.applySourcePatch(content, set);
            this.core.infra.diagnostics.recordPatch({ kind: 'passage', target: title, index: index + 1, ...result });
            if (result.status !== 'applied') this.log(`补丁 ${title} #${index + 1}: ${result.status}，匹配 ${result.matches} (${result.pattern})`, 'WARN');
            content = next;
          });
          if (content !== passage.content) updates.set(title, { ...passage, content });
        }
      }
      modUtils.updatePassageDataMany([...updates.values()], true);
    } finally {
      this.specialWidget.length = 0;
      this.defaultData = {};
      this.locationPassage = {};
      this.widgetPassage = {};
    }
  }

  private get widgets(): string {
    const zones = Object.keys(this.data).filter(zone => !['BeforeLinkZone', 'AfterLinkZone', 'CustomLinkZone'].includes(zone));
    return (
      '\r\n' +
      zones
        .map(zone => {
          const content = this.defaultContent(zone);
          const br = zone === 'CaptionAfterDescription' && this.data[zone].length > 0 ? '<br>\n\t' : '';
          return `${br}<<widget 'maplebirch${zone}'>>\n\t${content}<<= maplebirch.tool.zone.play('${zone}')>>\n<</widget>>\n\n`;
        })
        .join('')
    );
  }

  private get specials(): string {
    return '\r\n' + this.specialWidget.map(widget => (typeof widget === 'function' ? widget() : widget)).join('');
  }

  private defaultContent(zone: string): string {
    const value = this.defaultData[zone];
    if (typeof value === 'function') return `${value() ?? ''}\n\t`;
    if (typeof value === 'string') return `${value}\n\t`;
    return '';
  }

  private render(widget: ZoneItem, title: string): string {
    if (typeof widget === 'string') return `<<${widget}>>`;
    if (!widget || typeof widget !== 'object') return '';
    if ('position' in widget) return this.render(widget.widget, title);
    if (!this.shouldRender(widget, title)) return '';
    if (widget.type === 'function') {
      if (widget.func) this.functions.set(widget.widget, widget.func);
      return `<<= maplebirch.tool.zone.call(${JSON.stringify(widget.widget)})>>`;
    }
    return widget.widget ? `<<${widget.widget}>>` : '';
  }

  private shouldRender(config: ZoneWidgetConfig, title: string): boolean {
    if (config.exclude?.includes(title)) return false;
    const { match, passage } = config;
    if (match instanceof RegExp && !(match.global || match.sticky ? new RegExp(match) : match).test(title)) return false;
    if (!passage?.length) return true;
    return typeof passage === 'string' ? passage === title : passage.includes(title);
  }

  private customLinkItem(item: ZoneWidget): CustomLinkZoneItem | null {
    if (typeof item === 'string') return { position: 0, widget: item };
    if (Array.isArray(item)) return { position: Number(item[0]) || 0, widget: item[1] };
    if (!item || typeof item !== 'object' || !('widget' in item)) return null;
    const { widget, ...config } = item;
    if (Array.isArray(widget)) return { position: Number(widget[0]) || 0, widget: { ...config, widget: widget[1] } };
    return { position: 0, widget: { ...config, widget } };
  }
}
