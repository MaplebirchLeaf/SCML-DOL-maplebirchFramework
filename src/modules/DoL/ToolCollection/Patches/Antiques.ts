import { isKey, isRecord } from '../../../../utils/config';
import dol, { type DoLVariables } from '../../Host';

export interface AntiqueConfig {
  hint: string;
  museum: string;
  name: string;
  cn_name?: string;
  journal: string;
  journalName?: string;
  icon: string;
  key?: string;
}

export const antiquesData: Record<string, AntiqueConfig> = Object.create(null);

import { clone } from '../../../../utils/object';

interface InactiveAntique {
  status: string;
  hint: boolean;
}

class Antiques {
  private static readonly added = new Set<string>();

  public static add(key: string, config: AntiqueConfig): void {
    if (!isKey(key) || !isRecord(config)) return;
    antiquesData[key] = clone(config);
  }

  public static inject(data: Record<string, AntiqueConfig>): Record<string, AntiqueConfig> {
    if (!isRecord(data)) return data;
    for (const [key, config] of Object.entries(antiquesData)) {
      if (!Object.hasOwn(data, key)) Antiques.added.add(key);
      data[key] = clone(config);
    }
    Antiques.syncState(data);
    return data;
  }

  public static clear(vars: DoLVariables): void {
    const items = vars.museumAntiques;
    if (!items?.antiques || !Antiques.added.size) return;
    for (const key of Antiques.added) {
      const status = items.antiques[key];
      if (['museum', 'stolen', 'recovered'].includes(status)) items.museumCount = Math.max(0, items.museumCount - 1);
      if (status === 'stolen' || status === 'recovered') items.stolenCount = Math.max(0, items.stolenCount - 1);
      if (status === 'recovered') items.recoveredCount = Math.max(0, items.recoveredCount - 1);
      delete items.antiques[key];
    }
    items.maxCount = Object.keys(items.antiques).length;
    if (vars.museumAntiqueJournalHints) vars.museumAntiqueJournalHints = vars.museumAntiqueJournalHints.filter((key: string) => !Antiques.added.has(key));
    if (Antiques.added.has(vars.museum?.antiqueHint)) delete vars.museum.antiqueHint;
    if (Antiques.added.has(vars.winterHint)) vars.winterHint = 'notGiven';
  }

  public static syncState(data?: Record<string, AntiqueConfig>): void {
    const variables = dol.variables;
    const museumAntiques = variables.museumAntiques;
    if (!museumAntiques?.antiques) return;
    if (data) {
      const state = (variables.maplebirch ??= {});
      const inactive: Record<string, InactiveAntique> = (state.inactiveAntiques ??= {});
      const hints: string[] = variables.museumAntiqueJournalHints ?? [];
      const hinted = new Set(hints);
      const { museum, winterHint } = variables;
      const currentHint = museum ? museum.antiqueHint : winterHint;
      let donated = 0;
      for (const key of new Set([...Object.keys(museumAntiques.antiques), ...hints])) {
        if (Object.hasOwn(data, key) || !isKey(key)) continue;
        const status = museumAntiques.antiques[key] ?? 'notFound';
        inactive[key] = { status, hint: hinted.has(key) || currentHint === key };
        if (['museum', 'stolen', 'recovered'].includes(status)) donated--;
        delete museumAntiques.antiques[key];
      }
      for (const [key, saved] of Object.entries(inactive)) {
        if (!Object.hasOwn(data, key)) continue;
        const current = museumAntiques.antiques[key];
        if (current === undefined || current === 'notFound') {
          museumAntiques.antiques[key] = saved.status;
          if (['museum', 'stolen', 'recovered'].includes(saved.status)) donated++;
        }
        if (saved.hint && !hinted.has(key)) hints.push(key);
        delete inactive[key];
      }
      if (variables.museumAntiqueJournalHints || hints.length) variables.museumAntiqueJournalHints = hints.filter(key => Object.hasOwn(data, key));
      if (currentHint && !Object.hasOwn(data, currentHint)) {
        if (museum) delete museum.antiqueHint;
        else if (currentHint !== 'notGiven') variables.winterHint = 'notGiven';
      }
      if (donated) museumAntiques.museumCount = Math.max(0, (Number(museumAntiques.museumCount) || 0) + donated);
      if (!Object.keys(inactive).length) delete state.inactiveAntiques;
    }
    for (const key of Object.keys(antiquesData)) museumAntiques.antiques[key] ??= 'notFound';
    museumAntiques.maxCount = Object.keys(museumAntiques.antiques).length;
  }
}

export default Antiques;
