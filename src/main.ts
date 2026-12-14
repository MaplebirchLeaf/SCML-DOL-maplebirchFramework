export { default, type MaplebirchCore, type Host, type Infra, type Services, type Extensions } from './core';

export type * from './types/global';
export type { TwineSugarCube, StateMoment } from './types/twine-sugarcube';
export * from './host/SugarCube';
export { default as Resources } from './host/Resources';
export { default as ModLoader, type SourcePatch, type SourcePatchResult } from './host/ModLoader';

export * from './infra/Logger';
export { default as Diagnostics, type DiagnosticRecord, type PatchResult, type ModConflict } from './infra/Diagnostics';
export { default as Catalog } from './infra/Catalog';
export { default as Hooks, type HookCallback } from './infra/Hooks';
export * from './infra/Lifecycle';
export * from './infra/Emitter';

export * from './services/AddonPlugin';
export * from './services/Modules';
export * from './services/IndexedDB';
export * from './services/Translator';
export * from './services/Repair';
export * from './services/GUIControl';
export { default as CredentialVault } from './services/CredentialVault';
export * from './services/CloudSave';

export { default as Audio, type AudioEventData } from './modules/Audio';
export { default as Dynamic, StateManager, type StateEventOptions } from './modules/Dynamic';
export { default as ToolCollection } from './modules/ToolCollection';
export type * from './modules/ToolCollection';

export * as utils from './utils';
