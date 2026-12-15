import type CloudSave from './CloudSave';

declare global {
  interface Window {
    LZString?: { compressToBase64(value: string): string };
  }

  interface MaplebirchServices {
    readonly cloudSave: CloudSave;
  }
}
