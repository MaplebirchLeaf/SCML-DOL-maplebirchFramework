import maplebirch from '../../../core';
import { text } from './Macros/helpers';
import dol from '../Host';

interface OverlayOptions {
  content?: HTMLElement;
  title?: boolean;
  width?: string;
  height?: string;
}

export default class Overlay {
  public static replace(name: string, options: OverlayOptions | 'title' | 'customize' = {}): void {
    const key = text(name);
    if (!key) return;

    $.wiki(`<<overlayReplace ${JSON.stringify(key)}>>`);
    if (dol.temporary.currentOverlay !== key) return;
    if (options === 'customize') return $.wiki(`<<${key}>>`);

    const { title, width, height, content } = options === 'title' ? { title: true } : options;
    const header = title && [`title${key.convert('pascal')}`, `title-${key}`].find(macro => maplebirch.tool.macro.Macro.has(macro));
    const bar = header ? `<<${header}>>` : '<div id="overlayTabs" class="tab fontSize16 lineHeight175"><<closeButtonMobile>><br></div><<closeButton>>';
    $.wiki(`<<replace #customOverlayTitle>>${bar}<</replace>>`);
    if (width || height) {
      $('#customOverlay').css({ '--maplebirch-width': width ?? 'fit-content', '--maplebirch-height': height ?? 'fit-content' });
      $('#customOverlayTitle').append('<span class="maplebirch-sized" hidden></span>');
    }
    if (content) $('#customOverlayContent').empty().append(content);
    else $.wiki(`<<replace #customOverlayContent>><<${key}>><</replace>>`);
  }
}
