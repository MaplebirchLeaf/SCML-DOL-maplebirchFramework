import maplebirch from '../../../../core';
import { bindLanguageUpdate, text, type MacroContext } from './helpers';
import { lanSwitch } from './lanSwitch';

function parseRadio(input: unknown): unknown[] | null {
  if (Array.isArray(input)) return input;
  if (typeof input !== 'string') return null;
  const source = input.trim();
  if (!source.includes('|')) return null;
  const result: Array<[string, unknown]> = [];
  for (const item of source.split('|').map(option => option.trim())) {
    if (item.startsWith('[') && item.endsWith(']')) {
      const value = item.slice(1, -1);
      result.push(['', value.includes(',') ? value.split(',') : value]);
      continue;
    }
    if (item.includes('[') && item.endsWith(']')) {
      const index = item.indexOf('[');
      const key = item.slice(0, index);
      const value = item.slice(index + 1, -1);
      result.push([key, value.includes(',') ? value.split(',') : value]);
      continue;
    }
    result.push([item, item]);
  }
  return result;
}

export function radiobuttonsfrom(this: MacroContext): HTMLElement | void {
  if (this.args.length < 2) return this.error('Missing variable name and options.');
  const payload = Array.isArray(this.payload) ? this.payload : [];
  const varPath = this.args[0];
  if (typeof varPath !== 'string' || !/^[$_]\S+/.test(varPath)) return this.error(`Variable '${varPath}' needs a sigil.`);
  const parsed = parseRadio(this.args[1]);
  if (!parsed) return this.error('Unable to parse options.');
  const separator = this.args.length > 2 ? text(this.args[2]) : ' | ';
  const content = (payload[0]?.contents || '').trim();
  const passageObj = this.passageObj;
  const labels: Array<{ element: JQuery; source: unknown }> = [];
  const $container = jQuery('<span>').addClass('radiobuttonsfrom-container');

  parsed.forEach((option, index) => {
    const $label = jQuery('<label>').addClass('radiobuttonsfrom-label d-inline-flex');
    const $temp = jQuery(document.createElement('div'));
    const [value, label] = Array.isArray(option) && option.length >= 2 ? option : [option, option];
    const optionValue = text(value);
    try {
      new maplebirch.SugarCube.Wikifier($temp[0], `<<radiobutton ${JSON.stringify(varPath)} ${JSON.stringify(optionValue)} autocheck>>`);
      if (content) {
        $temp.find('input[type="radio"]').on(
          'change.macros',
          this.createShadowWrapper(function (this: HTMLInputElement) {
            if (this.checked) maplebirch.SugarCube.Wikifier.wikifyEval(content, passageObj);
          })
        );
      }
      $temp.children().appendTo($label);
      const element = jQuery('<span>').addClass('radiobuttonsfrom-text').appendTo($label);
      labels.push({ element, source: label ?? optionValue });
      $container.append($label);
      if (index < parsed.length - 1) $container.append(document.createTextNode(separator));
    } catch (error) {
      maplebirch.log('radiobuttonsfrom: option error', 'ERROR', option, error);
    }
  });

  $container.appendTo(this.output);
  const update = () => {
    for (const { element, source } of labels) {
      const label = lanSwitch(source);
      if (/<[^>]+>/.test(label)) element.html(label);
      else element.text(label);
    }
  };
  update();
  bindLanguageUpdate($container, 'radiobuttonsfrom', update);
  return $container[0];
}
