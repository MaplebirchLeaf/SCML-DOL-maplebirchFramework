import maplebirch from './main';

export { maplebirch as default };
export * from './main';
export * from './services/CredentialVault';
export * from './services/CloudSave';
export * from './services/Repair';
export * from './modules/DoL';

Object.seal(maplebirch.services.addonPlugin);
Object.freeze(maplebirch.services);
