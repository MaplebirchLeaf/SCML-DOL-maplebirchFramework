import type Repair from './Repair';

declare global {
  interface MaplebirchServices {
    readonly repair: Repair;
  }
}
