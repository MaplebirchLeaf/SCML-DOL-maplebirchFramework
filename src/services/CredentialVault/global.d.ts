import type CredentialVault from './CredentialVault';

declare global {
  interface MaplebirchServices {
    readonly credentialVault: CredentialVault;
  }

  interface MaplebirchAddon {
    readonly loadCrypt: CredentialVault['loadCrypt'];
  }
}
