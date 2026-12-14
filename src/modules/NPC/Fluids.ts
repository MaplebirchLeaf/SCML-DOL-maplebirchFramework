// ./src/modules/NPC/Fluids.ts

import dol from '../../host/DoL';
import type { TimeManager } from '../TimeStateWeather/TimeEvents';

export type NPCFluidPart = 'vagina' | 'vaginaoutside' | 'anus' | 'mouth' | 'penis' | 'chest' | 'face' | 'hair' | 'bottom' | 'feet' | 'leftarm' | 'rightarm' | 'neck' | 'thigh' | 'tummy';

export type NPCFluidType = 'goo' | 'semen';
export type NPCFluidAmount = [goo: number, semen: number];
export type NPCFluidData = Record<NPCFluidPart, NPCFluidAmount>;

const parts: NPCFluidPart[] = ['vagina', 'vaginaoutside', 'anus', 'mouth', 'penis', 'chest', 'face', 'hair', 'bottom', 'feet', 'leftarm', 'rightarm', 'neck', 'thigh', 'tummy'];
const dripSpeeds = ['', 'start', 'very-slow', 'slow', 'fast', 'very-fast'];

// prettier-ignore
const cumSprites: Record<Exclude<NPCFluidPart, 'vagina' | 'vaginaoutside' | 'anus' | 'mouth' | 'penis' | 'hair' | 'bottom'>, Array<string | null>> = {
  chest   : [null, '1', '2', '3', '4', '4'],
  face    : [null, '1', '1', '2', '2', '3'],
  feet    : [null, null, '1', '1', '2', '2'],
  leftarm : [null, '1', '1', '1', '2', '2'],
  rightarm: [null, '1', '1', '1', '2', '2'],
  neck    : [null, '1', '1', '2', '2', '3'],
  thigh   : [null, '1', '2', '3', '4', '5'],
  tummy   : [null, '1', '2', '3', '4', '5']
};

class NPCFluids {
  public readonly parts = parts;

  private static level(value: number) {
    return Math.clamp(Math.round(Number(value) || 0), 0, 5);
  }

  public constructor(Time: TimeManager) {
    Time.add('onMin', 'maplebirch:decayFluids', {
      action: ({ prevDate, currentDate }) => {
        const interval = dol.variables.options.maplebirch.npcsidebar.fluid_minutes * Time.TimeConstants.secondsPerMinute;
        const count = Math.floor(currentDate!.timeStamp / interval) - Math.floor(prevDate!.timeStamp / interval);
        if (count > 0) this.decay(count);
      },
      priority: -10
    });
  }

  public static create(): NPCFluidData {
    const fluids = {} as NPCFluidData;
    for (const part of parts) fluids[part] = [0, 0];
    return fluids;
  }

  public get(npcName: string): NPCFluidData {
    return dol.variables.maplebirch.npc[npcName.toLowerCase()].fluids;
  }

  public combined(npcName: string, part: NPCFluidPart): number {
    const [goo, semen] = this.get(npcName)[part];
    return goo + semen;
  }

  public set(npcName: string, part: NPCFluidPart, value: number, type: NPCFluidType = 'semen'): NPCFluidData {
    const fluids = this.get(npcName);
    if (parts.includes(part)) fluids[part][type === 'goo' ? 0 : 1] = NPCFluids.level(value);
    return fluids;
  }

  public add(npcName: string, part: NPCFluidPart, value = 1, type: NPCFluidType = 'semen'): NPCFluidData {
    const fluids = this.get(npcName);
    const index = type === 'goo' ? 0 : 1;
    if (parts.includes(part)) fluids[part][index] = NPCFluids.level(fluids[part][index] + value);
    return fluids;
  }

  public clear(npcName: string, part?: NPCFluidPart, type?: NPCFluidType): NPCFluidData {
    const fluids = this.get(npcName);
    for (const name of part && parts.includes(part) ? [part] : parts) {
      if (type) fluids[name][type === 'goo' ? 0 : 1] = 0;
      else fluids[name] = [0, 0];
    }
    return fluids;
  }

  public decay(value = 1): void {
    for (const npc of dol.variables.NPCName) {
      const fluids = this.get(npc.nam);
      for (const part of parts) {
        const amount = fluids[part];
        amount[0] = NPCFluids.level(amount[0] - value);
        amount[1] = NPCFluids.level(amount[1] - value);
      }
    }
  }

  public setSprites(nnpc: Record<string, any>, npcData: { fluids: NPCFluidData }): void {
    const { fluids } = npcData;
    const display = (part: NPCFluidPart) => NPCFluids.level(fluids[part][0] + fluids[part][1]);
    nnpc.drip_vaginal = dripSpeeds[display('vagina')] ?? '';
    nnpc.drip_anal = dripSpeeds[display('anus')] ?? '';
    nnpc.drip_mouth = dripSpeeds[display('mouth')] ?? '';
    for (const [part, sprites] of Object.entries(cumSprites)) nnpc[`cum_${part}`] = sprites[display(part as keyof typeof cumSprites)] ?? '';
  }
}

export default NPCFluids;
