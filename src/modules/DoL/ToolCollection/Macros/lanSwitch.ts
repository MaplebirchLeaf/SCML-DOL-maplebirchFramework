import maplebirch from '../../../../core';
import { bindLanguageUpdate, text, wiki, type MacroContext } from './helpers';

export function lanSwitch(this: void, ...lanObj: unknown[]): string;
export function lanSwitch(this: MacroContext, ...lanObj: unknown[]): HTMLElement;
export function lanSwitch(this: MacroContext | void, ...lanObj: unknown[]): string | HTMLElement {
  const { translator } = maplebirch.services;
  const [first] = lanObj;
  const value = () => {
    if (lanObj.length === 1 && typeof first === 'string' && first.includes('.') && translator.has(first)) return translator.t(first);
    if (first && typeof first === 'object' && !Array.isArray(first)) {
      const labels = first as Record<string, unknown>;
      return text(labels[translator.language] ?? labels.EN ?? labels.CN);
    }
    const labels = Array.isArray(first) ? first : lanObj;
    return text(labels[maplebirch.meta.Languages.indexOf(translator.language)] ?? labels[0]);
  };
  const context = this as MacroContext | undefined;
  if (!context?.output) return value();
  try {
    const $container = jQuery('<span style="display: contents;"></span>');
    const render = context.createShadowWrapper(() => wiki($container, value()));
    render();
    jQuery(context.output).append($container);
    bindLanguageUpdate($container, 'lanSwitch', render);
    return $container[0];
  } catch (error) {
    maplebirch.log('lanSwitch error', 'ERROR', error);
    return value();
  }
}
