import maplebirch from '../../core';
import { Translations } from '../../constants';
import CredentialVault from './CredentialVault';
import cn from './CN.yaml?raw';
import en from './EN.yaml?raw';

export * from './CredentialVault';
export type * from './global';

const { services, host, infra } = maplebirch;
const credentialVault = Object.seal(new CredentialVault(services.indexedDB, host.modLoader, infra.events, infra.diagnostics, key => maplebirch.t(key)));
Object.assign(services, { credentialVault });
Object.assign(services.addonPlugin, { loadCrypt: credentialVault.loadCrypt.bind(credentialVault) });
Translations.CN.push(cn);
Translations.EN.push(en);
