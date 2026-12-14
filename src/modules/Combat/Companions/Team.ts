import dol from '../../../host/DoL';
import type Combat from '../../Combat';

export type CompanionNPC = Record<string, unknown>;
export type CompanionEvent = 'effects' | 'assist' | 'update' | 'hit' | 'stun' | 'defeat' | 'leave';

export interface CompanionEffects {
  bonus: number;
  guard: number;
}

interface CompanionReference {
  source: 'named' | 'per';
  key: string;
}

export interface CompanionMember extends CompanionReference {
  widget: string;
  health: number;
  healthmax: number;
  stun: number;
  active: boolean;
}

export interface ResolvedCompanion extends CompanionMember {
  npc: CompanionNPC;
}

export interface CompanionContext extends ResolvedCompanion, CompanionEffects {
  event: CompanionEvent;
  damage: number;
  hit?: [number, number?];
}

export interface CompanionState extends CompanionMember {
  leave_turn: number;
  stun_turn: number;
}

export interface CombatState {
  companions: CompanionState[];
  turn: number;
  updated: number;
}

export default abstract class Team {
  public constructor(protected readonly combat: Combat) {}

  public get started(): boolean {
    return !!dol.variables.maplebirch?.combat;
  }

  // 同名段落重新进入会推进 turns，Engine.show() 重绘不会。
  protected get turnKey(): number {
    return this.combat.core.SugarCube.State.turns;
  }

  public get members(): readonly ResolvedCompanion[] {
    return (dol.variables.maplebirch?.combat?.companions ?? []).flatMap(member => {
      const npc = member.active && this.resolveNPC(member);
      return npc ? [this.view(member, npc)] : [];
    });
  }

  private reference(npc: CompanionNPC): CompanionReference | undefined {
    if (!npc || typeof npc !== 'object') return;
    const vars = dol.variables;
    if (typeof npc.nam === 'string' && dol.characters.npc[npc.nam] === npc) return { source: 'named', key: npc.nam };
    const key = Object.keys(vars.per_npc ?? {}).find(key => vars.per_npc[key] === npc);
    return key ? { source: 'per', key } : undefined;
  }

  protected resolveNPC(member: CompanionReference): CompanionNPC | undefined {
    if (member.source === 'named') {
      const npc = dol.characters.npc[member.key];
      return npc?.init === 1 ? npc : undefined;
    }
    const npc = dol.variables.per_npc?.[member.key];
    return npc && typeof npc.type === 'string' && typeof npc.fullDescription === 'string' ? npc : undefined;
  }

  protected find(npc: CompanionNPC): CompanionState | undefined {
    const ref = this.reference(npc);
    return ref && this.findRef(ref);
  }

  private findRef(ref: CompanionReference): CompanionState | undefined {
    return dol.variables.maplebirch?.combat?.companions.find(member => member.source === ref.source && member.key === ref.key);
  }

  protected view(member: CompanionMember, npc: CompanionNPC): ResolvedCompanion {
    const { source, key, widget, health, healthmax, stun, active } = member;
    return { source, key, widget, health, healthmax, stun, active, npc };
  }

  public get(npc: CompanionNPC): Readonly<ResolvedCompanion> | undefined {
    const member = this.find(npc);
    return member ? this.view(member, npc) : undefined;
  }

  public add(npc: CompanionNPC, widget: string, healthmax = 100): boolean {
    const ref = this.reference(npc);
    if (!this.canAct || !ref || !this.resolveNPC(ref) || typeof widget !== 'string' || !/^[A-Za-z][\w-]*$/.test(widget) || !Number.isFinite(healthmax) || healthmax <= 0) return false;
    const state = ((dol.variables.maplebirch ??= {}).combat ??= { companions: [], turn: -1, updated: -1 });
    const member = this.findRef(ref);
    if (member) {
      if (member.active || member.health <= 0) return false;
      member.active = true;
    } else state.companions.push({ ...ref, widget, health: healthmax, healthmax, stun: 0, active: true, leave_turn: -1, stun_turn: -1 });
    return true;
  }

  public clear(): void {
    delete dol.variables.maplebirch?.combat;
  }

  // 每轮只遍历开始时的成员。回调可能换人或结束战斗，下一个成员必须重新取档案。
  protected *participants(state: CombatState, phase: 'act' | 'settle') {
    for (const member of state.companions.slice()) {
      if (dol.variables.maplebirch?.combat !== state || !(phase === 'act' ? this.canAct : this.canSettle)) break;
      const npc = member.active && this.resolveNPC(member);
      if (npc) yield { member, npc };
    }
  }

  protected get canSettle(): boolean {
    const vars = dol.variables;
    return vars.combat === 1 && ['man', 'beast'].includes(vars.enemytype) && !vars.possessed;
  }

  protected get canAct(): boolean {
    const vars = dol.variables;
    return this.canSettle && vars.enemyhealth > 0 && !this.combat.climax && vars.finish !== 1 && !(vars.alarm === 1 && vars.rescue >= 1) && !vars.nextPassage && !vars.nextPassageCheck;
  }
}
