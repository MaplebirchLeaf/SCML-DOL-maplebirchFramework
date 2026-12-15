import maplebirch from './main';

export { maplebirch as default };
export * from './main';
export * from './services/CredentialVault';
export * from './services/CloudSave';
export * from './services/Repair';
export * from './modules/DoL';

// 各入口同步装配完毕，再锁定加载器接口和服务表。
Object.seal(maplebirch.services.addonPlugin);
Object.freeze(maplebirch.services);
