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
  ClearLocalData   : ['Clear local framework data', '清除框架本地数据'],
  ClearWarning     : ['Remove framework data from the current game and this device? This deletes local settings, imported assets and cached credentials. Existing save slots and cloud saves are unchanged. Export your progress manually after clearing.', '清除当前游戏和本机的框架数据？本地设置、导入资源和缓存凭证将被删除。已有存档槽和云端存档不受影响。清除后请自行导出当前进度。'],
  Cleared          : ['Framework data cleared. Export your progress before changing passages or reloading.', '框架数据已清除。请在切换段落或刷新前手动导出当前进度。'],
  ClearFailed      : ['Some data could not be cleared. Check site storage permissions, close other game tabs and try again.', '部分数据未能清除，请检查网站存储权限，关闭其他游戏页面后重试。'],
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
