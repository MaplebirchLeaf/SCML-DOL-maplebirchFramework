import maplebirch from '../../core';
import { widgets } from '../../utils/string';
import type { RepairZone } from './Targets';
import Repair from './Repair';
import RepairGUI from './GUI';
import dialog from './Repair.twee?raw';
import styles from './Repair.css?raw';

export * from './Repair';
export type * from './global';

const { services, host, infra } = maplebirch;
const repair = Object.seal(
  new Repair(
    services.indexedDB,
    host.modLoader,
    infra.events,
    () => (maplebirch.get('tool') as { zone: RepairZone } | undefined)?.zone,
    () => host.sugarcube.runtime?.State.variables
  )
);
Object.assign(services, { repair });
services.addonPlugin.styles.push(styles);
services.gui.panels.repair = {
  button: `<button type='button' ng-click='$ctrl.repair.open($event.currentTarget)' aria-haspopup='dialog' aria-controls='maplebirch-repair' class='theme-button'>{{t($ctrl.repair.text.Title)}}</button>`,
  dialog: widgets(dialog),
  create: refresh => new RepairGUI(repair, services.translator, refresh)
};
