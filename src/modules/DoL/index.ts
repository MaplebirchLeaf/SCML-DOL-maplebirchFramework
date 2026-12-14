import maplebirch from '../../core';
import DoLDynamic from './Dynamic';
import { StateManager } from '../State';
import { TimeManager } from '../TimeStateWeather/TimeEvents';
import { WeatherManager } from '../TimeStateWeather/WeatherEvents';
import DoLToolCollection from './ToolCollection';
import Audio from '../Audio';
import Variables from '../Variables';
import Character from '../Character';
import NPCManager from '../NPC';
import Combat from '../Combat';
import DoLIntegration from './Integration';
import ImagePacks from '../../compat/ImagePacks';
import DoLP from '../../compat/DoLP';
import DoLX from '../../compat/DoLX';
import NewWorld from '../../compat/NewWorld';
import '../../compat/SimpleFrameworks';

// 通用模块由 main.ts 公开。游戏模块各自汇总配置和回调类型。
export { default as dol, DoL, type DoLHost, type DoLGlobalScope } from '../../host/DoL';
export { DoLDynamic, DoLToolCollection, Variables, Character, NPCManager, Combat };
export { default as ImageLoader } from './ImageLoader';
export { DoLX, NewWorld, DoLP };

export type * from './Dynamic';
export type * from './ToolCollection';
export type * from '../Variables';
export type * from '../Character';
export type * from '../NPC';
export type * from '../Combat';
export type * from './global';

export interface CoreModules {
  readonly dynamic: DoLDynamic;
  readonly tool: DoLToolCollection;
  readonly audio: Audio;
  readonly var: Variables;
  readonly char: Character;
  readonly npc: NPCManager;
  readonly combat: Combat;
}

for (const name of [':variable', ':options', ':npcInit', ':npcInject', ':modifyWeather'] satisfies (keyof MaplebirchEvents)[]) maplebirch.infra.events.sync.add(name);

maplebirch.meta.core = ['dynamic', 'tool', 'audio', 'var', 'char', 'npc', 'combat'] satisfies Array<keyof CoreModules>;

const dynamic = new DoLDynamic(maplebirch);
dynamic.add('Time', Object.seal(new TimeManager(dynamic)));
dynamic.add('State', Object.seal(new StateManager(dynamic)));
dynamic.add('Weather', Object.seal(new WeatherManager(dynamic)));
maplebirch.define('dynamic', dynamic);
maplebirch.define('tool', new DoLToolCollection(maplebirch), ['dynamic']);
maplebirch.define('audio', new Audio(maplebirch), ['tool']);
maplebirch.define('var', new Variables(maplebirch), ['tool']);
maplebirch.define('char', new Character(maplebirch), ['var']);
maplebirch.define('npc', new NPCManager(maplebirch), ['char']);
maplebirch.define('combat', new Combat(maplebirch), ['npc']);
maplebirch.tool.onInit(() => {
  if (DoLX.isDoLX) DoLX.install(maplebirch);
  else if (NewWorld.isNewWorld) NewWorld.install(maplebirch);
  else if (DoLP.isDoLP) DoLP.install(maplebirch);
});
new DoLIntegration(maplebirch).install();
ImagePacks.install(maplebirch.infra.events);
