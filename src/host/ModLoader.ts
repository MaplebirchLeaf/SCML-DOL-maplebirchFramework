// ./src/host/ModLoader.ts

import type { Gui } from '@scml/types/Mod_LoaderGui/Gui';
import type { SC2DataManager } from '@scml/types/sugarcube-2-ModLoader/SC2DataManager';
import Diagnostics, { type PatchResult } from '../infra/Diagnostics';
import Resources from './Resources';

export type Replacement = [RegExp, string];
type TwineAssetMode = 'append' | 'replace' | 'patch' | 'extend';

export interface SourcePatch {
  src?: string;
  srcmatch?: RegExp;
  srcmatchgroup?: RegExp;
  to?: string;
  applyafter?: string;
  applybefore?: string;
  expected?: number;
}

export interface SourcePatchResult extends Pick<PatchResult, 'pattern' | 'matches' | 'applied' | 'status' | 'expected' | 'error'> {
  content: string;
}

export class ModLoader {
  public static applySourcePatch(source: string, patch: SourcePatch): SourcePatchResult {
    const pattern = patch.src || patch.srcmatch || patch.srcmatchgroup;
    const result: SourcePatchResult = { content: source, pattern: String(pattern ?? ''), matches: 0, applied: 0, status: 'invalid', expected: patch.expected };
    if ([patch.src, patch.srcmatch, patch.srcmatchgroup].filter(value => value !== undefined).length !== 1) return result;
    if ([patch.to, patch.applyafter, patch.applybefore].filter(value => value !== undefined).length !== 1) return result;
    if (!pattern) return result;
    if (patch.expected !== undefined && (!Number.isSafeInteger(patch.expected) || patch.expected < 0)) return result;
    try {
      const escaped = typeof pattern === 'string' ? pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : pattern.source;
      const flags = typeof pattern === 'string' ? '' : pattern.flags;
      const candidates = new RegExp(escaped, flags.includes('g') ? flags : `${flags}g`);
      result.matches = source.match(candidates)?.length ?? 0;
      if (patch.expected !== undefined && result.matches !== patch.expected) return { ...result, status: 'mismatch' };
      if (result.matches === 0) return { ...result, status: 'unmatched' };
      const all = pattern === patch.srcmatchgroup || flags.includes('g');
      const matcher = all ? candidates : new RegExp(escaped, flags);
      result.content =
        patch.to !== undefined ? source.replace(matcher, patch.to) : source.replace(matcher, match => (patch.applyafter !== undefined ? match + patch.applyafter : patch.applybefore + match));
      result.applied = all ? result.matches : 1;
      result.status = 'applied';
    } catch (error) {
      result.status = 'error';
      result.error = Diagnostics.message(error);
    }
    return result;
  }

  private static normalizeName(name: string): string {
    return name
      .trim()
      .replace(/[\\/]+/g, '\\')
      .toLowerCase();
  }

  private static findAsset(text: string, kind: string, targetName: string, mode: TwineAssetMode) {
    const regex = new RegExp(`^\\/\\*[ \\t]*${kind}[ \\t]+#(\\d+):[ \\t]*"([^"]+)"[ \\t]*\\*\\/[ \\t]*$`, 'gm');
    let maxId = 0;
    let exact: RegExpExecArray | undefined;
    const target = this.normalizeName(targetName);
    const file = mode === 'patch' || mode === 'extend' ? target.slice(target.lastIndexOf('\\') + 1) : '';
    let short: RegExpExecArray | null | undefined;
    for (const match of text.matchAll(regex)) {
      const name = this.normalizeName(match[2]);
      if (name === target) {
        exact = match;
        break;
      }
      if (name === file) short = short === undefined ? match : null;
      maxId = Math.max(maxId, Number(match[1]));
    }
    const match = exact ?? short;
    if (!match) return { found: null, maxId };
    const contentStart = match.index + match[0].length;
    regex.lastIndex = contentStart;
    const end = regex.exec(text)?.index ?? text.length;
    return { found: { start: match.index, contentStart, end, id: Number(match[1]), name: match[2] }, maxId };
  }

  public static getLodash(): ReturnType<ReturnType<SC2DataManager['getModUtils']>['getLodash']> {
    return window.modSC2DataManager.getModUtils().getLodash();
  }

  public readonly diagnostics = new Diagnostics(this);
  public readonly resources: Resources;

  public constructor(
    public readonly modSC2DataManager: SC2DataManager,
    public readonly modLoaderGui: Gui
  ) {
    this.resources = new Resources(modSC2DataManager, (path, error) => this.diagnostics.write(`图片资源读取失败: ${path}`, 'WARN', 'resources', error));
  }

  public replace(content: string, replacements: Replacement[], label = 'replace'): string {
    const unmatched: number[] = [];
    let result = content;
    for (let i = 0; i < replacements.length; i++) {
      const [regex, replacement] = replacements[i];
      const { content: next, ...report } = ModLoader.applySourcePatch(result, { srcmatch: regex, to: replacement });
      this.diagnostics.recordPatch({ kind: 'source', target: label, index: i + 1, ...report });
      if (report.status !== 'applied') unmatched.push(i + 1);
      result = next;
    }
    if (unmatched.length) this.diagnostics.write(`${label}: 以下正则未匹配到内容 - ${unmatched.join(',')}`, 'WARN');
    return result;
  }

  public defineTwineAsset(type: 'script' | 'style', name: string, content: string | ((current: string) => string), mode: TwineAssetMode = 'append'): void {
    const story = document.getElementsByTagName('tw-storydata')[0];
    const node = story?.getElementsByTagName(type)[0];
    if (!node) {
      this.diagnostics.recordPatch({ kind: type, target: name, index: 0, pattern: name, matches: 0, applied: 0, status: 'missing', error: 'Twine asset container not found' });
      return;
    }
    const text = node.textContent ?? '';
    const kind = type === 'script' ? 'twine-user-script' : 'twine-user-stylesheet';
    const { found, maxId } = ModLoader.findAsset(text, kind, name, mode);
    if (found && mode === 'append') return;
    if (!found && mode === 'extend') return;
    if (!found && mode === 'patch') {
      this.diagnostics.recordPatch({ kind: type, target: name, index: 0, pattern: name, matches: 0, applied: 0, status: 'missing', error: 'Twine asset not found' });
      this.diagnostics.write(`Twine asset patch: 未找到资产 ${name}，已跳过追加以避免重复脚本`, 'WARN');
      return;
    }
    const current = found
      ? text
          .slice(found.contentStart, found.end)
          .replace(/^\r?\n/, '')
          .replace(/\r?\n$/, '')
      : '';
    const next = typeof content === 'function' ? content(current) : content;
    const normalized = next.replace(/^\r?\n/, '').replace(/\r?\n$/, '');
    if (found) {
      node.textContent = text.slice(0, found.start) + `/* ${kind} #${found.id}: "${found.name}" */\n${normalized}\n` + text.slice(found.end);
      this.diagnostics.recordPatch({ kind: type, target: name, index: 0, pattern: name, matches: 1, applied: 1, status: 'applied' });
      return;
    }
    const separator = !text ? '' : text.endsWith('\n') ? '\n' : '\n\n';
    node.textContent = text + separator + `/* ${kind} #${maxId + 1}: "${name}" */\n` + normalized;
  }

  public async disabled(modNames: string | string[], reload = true): Promise<boolean> {
    const controller = this.loadController;
    const [enabledModsRaw = [], disabledModsRaw = []] = await Promise.all([controller.listModIndexDB(), controller.loadHiddenModList()]);
    const enabledMods = [...new Set(enabledModsRaw.map(name => name.trim()).filter(Boolean))];
    const disabledMods = [...new Set(disabledModsRaw.map(name => name.trim()).filter(Boolean))];
    const enabledSet = new Set(enabledMods);
    const disabledSet = new Set(disabledMods);
    const targets = new Set((Array.isArray(modNames) ? modNames : [modNames]).map(name => name.trim()).filter(name => name && enabledSet.has(name)));
    if (targets.size === 0) return false;
    const nextEnabledMods = enabledMods.filter(modName => !targets.has(modName));
    const nextDisabledMods = [...disabledMods, ...[...targets].filter(modName => !disabledSet.has(modName))];
    if (nextEnabledMods.length === enabledMods.length && nextDisabledMods.length === disabledMods.length) return false;
    await Promise.all([controller.overwriteModIndexDBModList(nextEnabledMods), controller.overwriteModIndexDBHiddenModList(nextDisabledMods)]);
    if (reload) location.reload();
    return true;
  }

  public get modUtils(): ReturnType<SC2DataManager['getModUtils']> {
    return this.modSC2DataManager.getModUtils();
  }

  public get modLoader(): ReturnType<SC2DataManager['getModLoader']> {
    return this.modSC2DataManager.getModLoader();
  }

  public get loadController(): ReturnType<SC2DataManager['getModLoadController']> {
    return this.modSC2DataManager.getModLoadController();
  }

  public get dependence(): ReturnType<SC2DataManager['getDependenceChecker']> {
    return this.modSC2DataManager.getDependenceChecker();
  }

  public get conflict(): ReturnType<SC2DataManager['getConflictResult']> {
    return this.modSC2DataManager.getConflictResult();
  }

  public get lodash(): ReturnType<ReturnType<SC2DataManager['getModUtils']>['getLodash']> {
    return this.modUtils.getLodash();
  }
}

export default ModLoader;
