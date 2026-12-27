import maplebirch from '../../../core';
import dol from '../Host';

class ModI18N {
  public static readonly id = 'ModI18N';

  public static get active(): boolean {
    return maplebirch.modUtils.getModListNameNoAlias().includes(this.id);
  }

  public static get dateFormats() {
    return this.active ? { 'en-GB': '英(日/月/年)', 'en-US': '美(月/日/年)', 'zh-CN': '中(年/月/日)' } : { 'en-GB': 'GB(dd/mm/yyyy)', 'en-US': 'US(mm/dd/yyyy)', 'zh-CN': 'CN(yyyy/mm/dd)' };
  }

  public static install(): void {
    if (!this.active) return;
    const { translator } = maplebirch.services;
    for (const key of ['NPC_CN_NAME', 'NPC_CN_TITLE'] as const) {
      const original = dol.setup[key];
      if (typeof original !== 'function') continue;
      dol.setup[key] = (text: string) => {
        if (!text || typeof text !== 'string') return text;
        const result = original(text);
        return result === text && translator.has(text) ? translator.auto(text) : result;
      };
    }
  }
}

export default ModI18N;
