// .src/constants.ts

import commonCN from '@/assets/translations/CN/Common.yaml?raw';
import commonEN from '@/assets/translations/EN/Common.yaml?raw';

export type LanguageCode = (typeof Languages)[number];

export const version = window.modUtils.getMod('maplebirch')!.version;
export const Languages = ['EN', 'CN'] as const;

// prettier-ignore
export const Config = {
  Title            : ['Maplebirch Frameworks', '秋枫白桦框架'],
  DEBUGMODE        : ['DEBUG MODE', '调试模式'],
  DEBUGSTATUS      : ['DEBUG MODE STATUS', '调试模式状态'],
  EnabledSTATUS    : [' Enabled', '已启用'],
  DisabledSTATUS   : [' Disabled', '已禁用'],
  Languages        : [['EN', 'English'], ['CN', 'Chinese']] as [string, string][],
  LanguageSelection: ['Frameworks Language Selection: ', '框架语言选择：'],
  EnableModule     : ['Enable selected module', '启用选中模块'],
  DisableModule    : ['Disable selected module', '禁用选中模块'],
  EnableScript     : ['Enable selected script', '启用选中脚本'],
  DisableScript    : ['Disable selected script', '禁用选中脚本'],
  ClearIndexedDB   : ['Clear IndexedDB', '清除索引数据库'],
  CopyDiagnostics  : ['Copy diagnostics', '复制诊断']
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
