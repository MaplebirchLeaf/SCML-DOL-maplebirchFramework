import dol from '../../host/DoL';
import Team, { type CompanionNPC, type CompanionEffects, type CompanionEvent, type CompanionState } from './Companions/Team';
import Widgets from './Companions/Widgets';

export default class Companions extends Team {
  private querying = false;
  public readonly widgets = new Widgets(this.combat);

  private factor(type: keyof CompanionEffects): number {
    const state = dol.variables.maplebirch?.combat;
    if (!state || this.querying || !this.canAct) return 1;
    let factor = 1;
    const turn = this.turnKey;
    this.querying = true;
    try {
      for (const { member, npc } of this.participants(state, 'act')) {
        if (member.stun || member.stun_turn === turn) continue;
        const value = this.render(member, npc, 'effects')?.[type];
        if (!member.active || dol.variables.maplebirch?.combat !== state || !this.canAct || this.resolveNPC(member) !== npc) continue;
        if (value && Number.isFinite(value) && value > 0) {
          if (type === 'bonus') factor += value;
          else factor *= 1 - Math.min(1, value);
        }
      }
    } finally {
      this.querying = false;
    }
    return factor;
  }

  public damage(amount: number): number {
    if (!Number.isFinite(amount) || amount <= 0) return amount;
    const damage = amount * this.factor('bonus');
    return Number.isFinite(damage) ? damage : amount;
  }

  public pain(amount: number, modifier = 4): number {
    return Number.isFinite(amount * modifier) && amount * modifier > 0 ? amount * this.factor('guard') : amount;
  }

  public leave(...npcs: CompanionNPC[]): DocumentFragment {
    const fragment = document.createDocumentFragment();
    const state = dol.variables.maplebirch?.combat;
    if (!state || !npcs.length) return fragment;
    const selected = new Set(npcs.map(npc => this.find(npc)));
    for (const member of state.companions.slice()) {
      if (dol.variables.maplebirch?.combat !== state) break;
      if (!member.active || !selected.has(member)) continue;
      member.active = false;
      const turn = this.turnKey;
      if (member.leave_turn === turn) continue;
      member.leave_turn = turn;
      const npc = this.resolveNPC(member);
      if (npc) this.render(member, npc, 'leave', fragment);
    }
    return fragment;
  }

  private hit(member: CompanionState, npc: CompanionNPC, output: DocumentFragment, damage: number, stun = 0): void {
    if (!member.active || !this.canSettle || !dol.variables.maplebirch?.combat?.companions.includes(member) || this.resolveNPC(member) !== npc) return;
    if (!Number.isFinite(damage) || damage < 0 || !Number.isSafeInteger(stun) || stun < 0 || (!damage && !stun)) return;
    const lost = Math.min(member.health, damage);
    member.health -= lost;
    member.stun = Math.max(member.stun, stun);
    if (member.health <= 0) member.active = false;
    this.render(member, npc, member.active ? 'hit' : 'defeat', output, lost);
  }

  public update(): DocumentFragment {
    const fragment = document.createDocumentFragment();
    const state = dol.variables.maplebirch?.combat;
    if (!state || !this.canSettle) return fragment;
    const turn = this.turnKey;
    if (state.turn !== turn || state.updated === turn) return fragment;
    state.updated = turn;
    for (const { member, npc } of this.participants(state, 'settle')) {
      const hit = this.render(member, npc, 'update', fragment)?.hit;
      if (Array.isArray(hit) && hit.length >= 1 && hit.length <= 2) this.hit(member, npc, fragment, hit[0], hit[1]);
    }
    return fragment;
  }

  private render(member: CompanionState, npc: CompanionNPC, event: CompanionEvent, output?: DocumentFragment, damage = 0) {
    return this.widgets.render({ ...this.view(member, npc), event, damage, bonus: 0, guard: 0 }, output);
  }

  public turn(): DocumentFragment {
    const fragment = document.createDocumentFragment();
    const state = dol.variables.maplebirch?.combat;
    if (!state) return fragment;
    if (dol.variables.combat !== 1) {
      this.clear();
      return fragment;
    }
    const turn = this.turnKey;
    if (!state.companions.some(member => member.active) || state.turn === turn || !this.canAct) return fragment;
    state.turn = turn;
    for (const { member, npc } of this.participants(state, 'act')) {
      if (member.stun > 0) {
        member.stun_turn = turn;
        member.stun--;
        this.render(member, npc, 'stun', fragment);
      } else {
        this.render(member, npc, 'assist', fragment);
      }
    }
    return fragment;
  }
}
