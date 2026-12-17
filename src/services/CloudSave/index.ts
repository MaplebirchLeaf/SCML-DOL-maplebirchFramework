import maplebirch from '../../core';
import { Translations } from '../../constants';
import CloudSave from './CloudSave';
import styles from './CloudSave.css?raw';
import cn from './CN.yaml?raw';
import en from './EN.yaml?raw';

export * from './CloudSave';
export type * from './global';

const { services, host, infra } = maplebirch;
const cloudSave = Object.seal(new CloudSave(host.sugarcube, key => maplebirch.t(key), host.modLoader.lodash, infra.diagnostics));
Object.assign(services, { cloudSave });
services.gui.localKeys.push(CloudSave.PANEL_STORAGE_KEY);
services.addonPlugin.styles.push(styles);
Translations.CN.push(cn);
Translations.EN.push(en);
