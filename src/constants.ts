import commonCN from '@/assets/translations/CN/Common.yaml?raw';
import commonEN from '@/assets/translations/EN/Common.yaml?raw';

export type LanguageCode = (typeof Languages)[number];

export const version = window.modUtils.getMod('maplebirch')!.version;
export const Languages = ['EN', 'CN'] as const;

// prettier-ignore
export const Config = {
  Title            : ['Maplebirch Framework', '秋枫白桦框架'],
  EnableDebug      : ['Enable debug mode', '启用调试模式'],
  DisableDebug     : ['Disable debug mode', '关闭调试模式'],
  DebugOn          : ['Debug mode is on', '调试模式已启用'],
  DebugOff         : ['Debug mode is off', '调试模式已关闭'],
  Languages        : [['EN', 'English'], ['CN', 'Chinese']] as [string, string][],
  LanguageSelection: ['Framework language', '框架语言'],
  EnableModule     : ['Enable selected module', '启用所选模块'],
  DisableModule    : ['Disable selected module', '停用所选模块'],
  EnableScript     : ['Enable selected script', '启用所选脚本'],
  DisableScript    : ['Disable selected script', '停用所选脚本'],
  ClearIndexedDB   : ['Clear local framework data', '清除框架本地数据'],
  ClearWarning     : ['Delete the framework database on this device? This removes module settings, repair history, API keys and cached mod credentials. Game saves are kept.', '确定清除本机的框架数据库吗？模块设置、修复记录、接口密钥和缓存的模组凭证将被删除。游戏存档会保留。'],
  Cleared          : ['Database cleared. Reload the game.', '数据库已清除，请重新加载游戏。'],
  ClearFailed      : ['Could not clear the database. Close other game tabs and try again.', '清除失败，请关闭其他游戏页面后重试。'],
  CopyDiagnostics  : ['Copy diagnostics', '复制诊断信息'],
  Copied           : ['Diagnostics copied.', '已复制诊断信息。'],
  CopyFailed       : ['Could not copy. Check clipboard permissions.', '复制失败，请检查剪贴板权限。']
};

export enum ModuleState {
  REGISTERED,
  MOUNTED,
  ERROR,
  EXPOSED,
  DISABLED
}

export const Translations: Record<LanguageCode, string[]> = {
  CN: [commonCN],
  EN: [commonEN]
};
