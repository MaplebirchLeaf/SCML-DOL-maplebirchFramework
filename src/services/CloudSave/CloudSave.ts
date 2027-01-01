import Diagnostics from '../../infra/Diagnostics';
import type { default as SugarCube, SaveCompression, SaveDatabase, SaveDetails, SaveState } from '../../host/SugarCube';
import type { StateMoment } from '../../types/twine-sugarcube';
import panel from './CloudSave.twee?raw';
import { widgets } from '../../utils/string';
import { clone } from '../../utils/object';

type CloudSaveSlot = number;

type PanelAction = 'connectRemote' | 'uploadSlot' | 'downloadSlot' | 'refreshRemoteList' | 'deleteRemoteSlot' | 'exportCurrentCode' | 'exportSlotCode' | 'uploadCode' | 'downloadCode' | 'importCode';

interface CloudSaveConfig {
  endpoint: string;
  token: string;
  remember?: boolean;
}

interface CloudSaveRecord {
  slot: CloudSaveSlot;
  details: SaveDetails | null;
  save: SaveState;
  exportedAt: number;
  gameId?: string;
}

interface CloudSaveCodeRecord {
  code: string;
  exportedAt: number;
  gameId?: string;
}

interface CloudSaveRemoteItem {
  slot: CloudSaveSlot;
  updatedAt: number;
  details?: SaveDetails | null;
  payload?: CloudSaveRecord;
}

interface CloudSaveRemoteCode {
  updatedAt: number;
  payload?: CloudSaveCodeRecord;
}

interface CloudSaveTools {
  isPlainObject(value: unknown): value is Record<string, unknown>;
  isFinite(value: unknown): boolean;
  isInteger(value: unknown): boolean;
  inRange(value: number, start: number, end: number): boolean;
}

export class CloudSave {
  public static readonly PANEL_STORAGE_KEY = 'maplebirch.cloudSave.panel';
  private static readonly REQUEST_TIMEOUT = 15_000;
  public readonly widget = widgets(panel);
  public database?: () => SaveDatabase | undefined;
  public compression?: () => SaveCompression | undefined;
  private config: CloudSaveConfig | null = null;
  private mountFrame: number | null = null;
  private busy = false;
  private remoteIds?: Map<number, string>;

  public constructor(
    readonly sugarcube: SugarCube,
    readonly translate: (key: string) => string,
    readonly tools: CloudSaveTools,
    readonly diagnostics: Diagnostics
  ) {}

  public configure(config: CloudSaveConfig): this {
    const endpoint = config.endpoint.trim().replace(/\/+$/, '');
    const token = config.token.trim();
    if (this.config?.endpoint !== endpoint || this.config.token !== token) this.remoteIds = undefined;
    this.config = { endpoint, token, remember: config.remember ?? false };
    return this;
  }

  public async connect(): Promise<void> {
    await this.listRemote();
  }

  public async exportSlot(slot: CloudSaveSlot): Promise<CloudSaveRecord> {
    this.validateSlot(slot);
    const [item, details] = await Promise.all([this.saveDB.getItem(slot), this.saveDB.getSaveDetails()]);
    if (!item?.data) throw new Error(this.translate('cloud.save.error.local'));
    return {
      slot,
      details: details?.find(item => item.slot === slot)?.data ?? null,
      save: item.data,
      exportedAt: Date.now(),
      gameId: this.sugarcube.runtime?.Story?.domId
    };
  }

  public async importSlot(record: CloudSaveRecord, targetSlot: CloudSaveSlot = record.slot): Promise<boolean> {
    this.validateRecord(record);
    this.validateSlot(targetSlot);
    const result = await this.saveDB.setItem(targetSlot, this.normalizeSave(record.save), {
      ...record.details,
      date: Date.now()
    });
    await this.saveDB.getSaveDetails();
    return result !== false;
  }

  public async upload(slot: CloudSaveSlot): Promise<CloudSaveRemoteItem> {
    const item: CloudSaveRemoteItem = {
      slot,
      updatedAt: Date.now(),
      payload: await this.exportSlot(slot)
    };

    await this.request(`/saves/${slot}`, {
      method: 'PUT',
      body: JSON.stringify(item)
    });

    return {
      slot,
      updatedAt: item.updatedAt,
      details: item.payload?.details
    };
  }

  public async download(slot: CloudSaveSlot, targetSlot: CloudSaveSlot = slot): Promise<boolean> {
    this.validateSlot(slot);
    this.validateSlot(targetSlot);
    const response = await this.request<unknown>(`/saves/${slot}`, {}, true);
    if (response === null) throw new Error(this.translate('cloud.save.error.remote'));
    if (!this.tools.isPlainObject(response)) this.invalidResponse();
    const item = response as Partial<CloudSaveRemoteItem>;
    if (item.slot !== slot || !this.tools.isFinite(item.updatedAt)) this.invalidResponse();
    const payload = item.payload;
    this.validateRecord(payload);
    if (payload.slot !== item.slot) this.invalidResponse();
    return this.importSlot(payload, targetSlot);
  }

  public async listRemote(): Promise<CloudSaveRemoteItem[]> {
    const response = await this.request<unknown>('/saves');
    if (!Array.isArray(response)) this.invalidResponse();
    for (const value of response) {
      if (!this.tools.isPlainObject(value)) this.invalidResponse();
      const item = value as Partial<CloudSaveRemoteItem>;
      if (!this.isSlot(item.slot) || !this.tools.isFinite(item.updatedAt)) this.invalidResponse();
      if (item.details != null && !this.tools.isPlainObject(item.details)) this.invalidResponse();
    }
    return response as CloudSaveRemoteItem[];
  }

  public async deleteRemote(slot: CloudSaveSlot): Promise<void> {
    this.validateSlot(slot);
    await this.request(`/saves/${slot}`, {
      method: 'DELETE'
    });
  }

  public exportCode(): string {
    const { Save } = this.sugarcube.require();
    if (typeof Save.serialize !== 'function') throw new Error(this.translate('cloud.save.error.code.tools'));
    const compression = this.compression?.();
    const compressed = compression?.isCompressionEnabled?.() === true;
    if (compressed) compression.disableCompression?.();
    try {
      return Save.serialize();
    } finally {
      if (compressed) compression.enableCompression?.();
    }
  }

  public async exportSlotCode(slot: CloudSaveSlot): Promise<string> {
    const record = await this.exportSlot(slot);
    const lz = window.LZString;
    const { Config, State, Story } = this.sugarcube.require();
    if (!lz?.compressToBase64 || !Story.domId || !Config.saves?.id) throw new Error(this.translate('cloud.save.error.code.tools'));
    const { history, ...state } = this.normalizeSave(record.save);
    const save = {
      id: Config.saves.id,
      state: { ...state, delta: State.deltaEncode(history) },
      idx: record.details?.idx ?? State.qc,
      ...(record.details?.metadata ? { metadata: record.details.metadata } : {}),
      ...(Config.saves.version ? { version: Config.saves.version } : {})
    };
    const data = lz.compressToBase64(JSON.stringify(save));
    return (
      data +
      lz.compressToBase64(
        JSON.stringify({
          [Story.domId]: data.length
        })
      )
    );
  }

  public importCode(code: string): boolean {
    const { Save } = this.sugarcube.require();
    if (typeof Save.deserialize !== 'function') throw new Error(this.translate('cloud.save.error.code.tools'));
    return Save.deserialize(code) !== null;
  }

  public async uploadCode(code = this.exportCode()): Promise<CloudSaveRemoteCode> {
    const item: CloudSaveRemoteCode = {
      updatedAt: Date.now(),
      payload: {
        code,
        exportedAt: Date.now(),
        gameId: this.sugarcube.runtime?.Story?.domId
      }
    };

    await this.request('/save-code', {
      method: 'PUT',
      body: JSON.stringify(item)
    });

    return {
      updatedAt: item.updatedAt
    };
  }

  public async downloadCode(): Promise<string> {
    const response = await this.request<unknown>('/save-code', {}, true);
    if (response === null) throw new Error(this.translate('cloud.save.error.code.remote'));
    if (!this.tools.isPlainObject(response)) this.invalidResponse();
    const item = response as Partial<CloudSaveRemoteCode>;
    if (!this.tools.isFinite(item.updatedAt)) this.invalidResponse();
    const payload = item.payload;
    this.validateCodeRecord(payload);
    if (!payload.code) throw new Error(this.translate('cloud.save.error.code.remote'));
    return payload.code;
  }

  public mountPanel(): void {
    if (this.mountFrame !== null) cancelAnimationFrame(this.mountFrame);
    this.mountFrame = requestAnimationFrame(() => {
      this.mountFrame = null;
      const panel = this.panel;
      if (!panel) return;
      this.remoteIds = undefined;
      const { endpoint, token, remember } = this.config ?? this.loadPanelConfig();

      this.setField(panel, 'endpoint', endpoint);
      this.setField(panel, 'token', token);

      panel.querySelector<HTMLInputElement>('[data-cloud-save-field="remember"]')!.checked = !!remember;
      panel.querySelectorAll<HTMLInputElement>('.maplebirch-cloud-save-auth input').forEach(input => (input.oninput = () => this.savePanelConfig(panel)));
      void this.populateSlotOptions(panel);

      if (!endpoint || !token) return;
      this.configure({ endpoint, token, remember });
      void this.panelAction('connectRemote');
    });
  }

  public async panelAction(action: PanelAction, target?: CloudSaveSlot): Promise<void> {
    const panel = this.panel;
    if (!panel || this.busy) return;
    const select = panel.querySelector<HTMLSelectElement>('[data-cloud-save-field="slot"]')!;
    const slot = target ?? Number(select.value);
    const code = action === 'uploadCode' || action === 'importCode' ? this.field(panel, 'code').trim() : '';
    try {
      if ((action === 'uploadSlot' || action === 'exportSlotCode') && !select.value) throw new Error(this.translate('cloud.save.error.local'));
      if (action === 'importCode' && !code) throw new Error(this.translate('cloud.save.error.code.invalid'));
      if (!this.confirmAction(action, select, slot)) return;

      panel.inert = this.busy = true;
      this.status(panel, 'cloud.save.status.working');
      switch (action) {
        case 'connectRemote':
        case 'refreshRemoteList':
        case 'uploadSlot':
        case 'deleteRemoteSlot':
          if (action === 'uploadSlot') await this.upload(slot);
          if (action === 'deleteRemoteSlot') await this.deleteRemote(slot);
          await this.refreshPanel(panel);
          break;
        case 'downloadSlot':
          if (!(await this.download(slot))) throw new Error(this.translate('cloud.save.error.download'));
          await this.populateSlotOptions(panel);
          break;
        case 'exportCurrentCode':
          this.setField(panel, 'code', this.exportCode());
          break;
        case 'exportSlotCode':
          this.setField(panel, 'code', await this.exportSlotCode(slot));
          break;
        case 'uploadCode':
          await this.uploadCode(code || this.exportCode());
          break;
        case 'downloadCode':
          this.setField(panel, 'code', await this.downloadCode());
          break;
        case 'importCode':
          if (!this.importCode(code)) throw new Error(this.translate('cloud.save.error.code.invalid'));
      }
      this.status(panel, action === 'connectRemote' ? 'cloud.save.status.connected' : 'cloud.save.status.done', true);
    } catch (error) {
      this.status(panel, Diagnostics.message(error));
    } finally {
      panel.inert = this.busy = false;
    }
  }

  private confirmAction(action: PanelAction, select: HTMLSelectElement, slot: number): boolean {
    const db = this.database?.();
    let key: string;
    switch (action) {
      case 'importCode':
        return db?.updateSettings?.('warnLoad') === false || window.confirm(this.translate('cloud.save.confirm.code.load'));
      case 'uploadCode':
        return db?.updateSettings?.('warnSave') === false || window.confirm(this.translate('cloud.save.confirm.code.upload'));
      case 'deleteRemoteSlot':
        if (db?.updateSettings?.('warnDelete') === false) return true;
        key = 'delete';
        break;
      case 'downloadSlot':
      case 'uploadSlot': {
        const local = select.querySelector<HTMLOptionElement>(`option[value="${slot}"]`);
        if (action === 'downloadSlot' && !local && !select.disabled) return true;
        if (action === 'uploadSlot' && this.remoteIds && !this.remoteIds.has(slot)) return true;
        const id = local?.dataset.saveId;
        if (id && id === this.remoteIds?.get(slot) && db?.updateSettings?.('warnSave') === false) return true;
        key = action === 'uploadSlot' ? 'upload' : 'download';
        break;
      }
      default:
        return true;
    }
    const label = slot === 0 ? this.translate('cloud.save.slot.autosave') : this.translate('cloud.save.slot.number').replace('{n}', String(slot));
    return window.confirm(this.translate('cloud.save.confirm.' + key).replace('{slot}', label));
  }

  private async refreshPanel(panel: HTMLElement): Promise<void> {
    const list = panel.querySelector<HTMLElement>('[data-cloud-save-list]');
    if (!list) return;
    this.remoteIds = undefined;
    const items = await this.listRemote();
    if (panel !== this.panel) return;
    this.remoteIds = new Map(items.map(item => [item.slot, String((item.details ?? item.payload?.details)?.metadata?.saveId ?? '')]));
    if (!items.length) {
      list.textContent = this.translate('cloud.save.none');
      return;
    }
    const header = document.createElement('div');
    header.className = 'maplebirch-cloud-save-row maplebirch-cloud-save-heading';
    for (const label of ['#', this.translate('cloud.save.action.download'), this.translate('cloud.save.column.name'), this.translate('cloud.save.column.description'), '']) {
      const column = document.createElement('span');
      column.textContent = label;
      header.append(column);
    }
    list.replaceChildren(header, ...items.map(item => this.remoteRow(item)));
  }

  private remoteRow(item: CloudSaveRemoteItem): HTMLElement {
    const row = document.createElement('div');
    row.className = 'maplebirch-cloud-save-row';

    const slot = document.createElement('span');
    slot.textContent = item.slot === 0 ? 'A' : String(item.slot);
    const name = document.createElement('span');
    name.className = 'maplebirch-cloud-save-name gold';
    const metadata = (item.details ?? item.payload?.details)?.metadata;
    const saveName = typeof metadata?.saveName === 'string' ? metadata.saveName.trim() : '';
    const saveId = typeof metadata?.saveId === 'string' || typeof metadata?.saveId === 'number' ? String(metadata.saveId) : '';
    name.textContent = saveName || saveId;
    name.title = name.textContent;
    const details = this.remoteDetails(item);
    const download = document.createElement('button');
    download.type = 'button';
    download.className = 'saveMenuButton';
    download.textContent = this.translate('cloud.save.action.download');
    download.addEventListener('click', () => void this.panelAction('downloadSlot', item.slot));
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'deleteButton right saveMenuButton';
    remove.textContent = this.translate('cloud.save.action.delete');
    remove.addEventListener('click', () => void this.panelAction('deleteRemoteSlot', item.slot));
    row.append(slot, download, name, details, remove);
    return row;
  }

  private remoteDetails(item: CloudSaveRemoteItem): HTMLElement {
    const details = item.details ?? item.payload?.details;
    const summary = document.createElement('div');
    summary.className = 'maplebirch-cloud-save-details';
    const text = document.createElement('span');
    text.textContent = (typeof details?.title === 'string' && details.title.trim()) || this.translate('cloud.save.description.none');
    text.title = text.textContent;
    const savedAt = typeof details?.date === 'number' && Number.isFinite(details.date) ? details.date : undefined;
    const date = document.createElement('small');
    date.className = 'teal';
    date.textContent = new Date(savedAt ?? item.updatedAt).toLocaleString();
    const uploaded = `${this.translate('cloud.save.date.uploaded')} ${new Date(item.updatedAt).toLocaleString()}`;
    date.title = savedAt === undefined ? uploaded : `${this.translate('cloud.save.date.saved')} ${date.textContent}\n${uploaded}`;
    summary.append(text, date);
    return summary;
  }

  private loadPanelConfig(): CloudSaveConfig {
    try {
      const data = JSON.parse(localStorage.getItem(CloudSave.PANEL_STORAGE_KEY) ?? '{}');
      return {
        endpoint: typeof data.endpoint === 'string' ? data.endpoint : '',
        token: data.remember === true && typeof data.token === 'string' ? data.token : '',
        remember: data.remember === true
      };
    } catch (error) {
      this.diagnostics.write(`云存档面板设置读取失败: ${Diagnostics.message(error)}`, 'WARN', 'cloudSave');
      return { endpoint: '', token: '', remember: false };
    }
  }

  private savePanelConfig(panel: HTMLElement): void {
    const remember = panel.querySelector<HTMLInputElement>('[data-cloud-save-field="remember"]')!.checked;
    this.configure({ endpoint: this.field(panel, 'endpoint'), token: this.field(panel, 'token'), remember });
    if (!this.remoteIds) {
      panel.querySelector('[data-cloud-save-list]')!.replaceChildren();
      panel.querySelector('[data-cloud-save-status]')!.classList.remove('visible');
    }
    const { endpoint, token } = this.current;
    try {
      localStorage.setItem(CloudSave.PANEL_STORAGE_KEY, JSON.stringify({ endpoint, token: remember ? token : '', remember }));
    } catch (error) {
      this.diagnostics.write(`云存档面板设置保存失败: ${Diagnostics.message(error)}`, 'WARN', 'cloudSave');
    }
  }

  private async request<T = unknown>(path: string, init: RequestInit = {}, allowNotFound = false): Promise<T | null> {
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${this.token}`);
    if (init.body != null) headers.set('Content-Type', 'application/json');
    let endpoint: URL;
    try {
      endpoint = new URL(`${this.current.endpoint}/`);
    } catch {
      throw new Error(this.translate('cloud.save.error.endpoint'));
    }
    if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password || endpoint.search || endpoint.hash) {
      throw new Error(this.translate('cloud.save.error.endpoint'));
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), CloudSave.REQUEST_TIMEOUT);
    try {
      const response = await fetch(new URL(path.replace(/^\/+/, ''), endpoint), {
        ...init,
        headers,
        signal: controller.signal
      });
      if (allowNotFound && response.status === 404) return null;
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) throw new Error(this.translate('cloud.save.error.auth'));
        throw new Error(this.translate('cloud.save.error.request').replace('{status}', String(response.status)));
      }
      if (response.status === 204) return null;
      const text = await response.text();
      return text ? (JSON.parse(text) as T) : null;
    } catch (error) {
      if (controller.signal.aborted) throw new Error(this.translate('cloud.save.error.timeout'), { cause: error });
      if (error instanceof TypeError) throw new Error(this.translate('cloud.save.error.network'), { cause: error });
      if (error instanceof SyntaxError) this.invalidResponse();
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  private normalizeSave(save: SaveState): SaveState & { history: StateMoment[] } {
    const state = clone(save);
    if (!state.history && state.delta) {
      state.history = this.sugarcube.require().State.deltaDecode(state.delta);
      delete state.delta;
    }
    const history = state.history;
    if (!Array.isArray(history) || !history.length || history.some(moment => !this.tools.isPlainObject(moment) || typeof moment.title !== 'string' || !this.tools.isPlainObject(moment.variables))) {
      this.invalidResponse();
    }
    return { ...state, history };
  }

  private validateRecord(value: unknown): asserts value is CloudSaveRecord {
    if (!this.tools.isPlainObject(value)) this.invalidResponse();
    const record = value as Partial<CloudSaveRecord>;
    if (!this.isSlot(record.slot)) this.invalidResponse();
    if (!this.tools.isPlainObject(record.save) || !this.tools.isFinite(record.exportedAt)) this.invalidResponse();
    if (record.gameId !== undefined && typeof record.gameId !== 'string') this.invalidResponse();
    if (record.details != null && !this.tools.isPlainObject(record.details)) this.invalidResponse();
    this.validateGame(record.gameId);
  }

  private validateCodeRecord(value: unknown): asserts value is CloudSaveCodeRecord {
    if (!this.tools.isPlainObject(value)) this.invalidResponse();
    const record = value as Partial<CloudSaveCodeRecord>;
    if (typeof record.code !== 'string' || !this.tools.isFinite(record.exportedAt)) this.invalidResponse();
    if (record.gameId !== undefined && typeof record.gameId !== 'string') this.invalidResponse();
    this.validateGame(record.gameId);
  }

  private isSlot(value: unknown): value is CloudSaveSlot {
    return this.tools.isInteger(value) && this.tools.inRange(value as number, 0, 201);
  }

  private validateSlot(slot: CloudSaveSlot): void {
    if (!this.isSlot(slot)) throw new Error(this.translate('cloud.save.error.slot.range'));
  }

  private validateGame(gameId?: string): void {
    const current = this.sugarcube.runtime?.Story?.domId;
    if (gameId && current && gameId !== current) throw new Error(this.translate('cloud.save.error.game'));
  }

  private invalidResponse(): never {
    throw new Error(this.translate('cloud.save.error.response'));
  }

  private field(panel: HTMLElement, name: string): string {
    return panel.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(`[data-cloud-save-field="${name}"]`)?.value ?? '';
  }

  private setField(panel: HTMLElement, name: string, value: string): void {
    const field = panel.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(`[data-cloud-save-field="${name}"]`);
    if (field) field.value = value;
  }

  public async populateSlotOptions(panel = this.panel): Promise<void> {
    if (!panel) return;
    const select = panel.querySelector<HTMLSelectElement>('[data-cloud-save-field="slot"]')!;
    try {
      const slots = ((await this.saveDB.getSaveDetails()) ?? []).filter((item): item is { slot: number; data: SaveDetails } => !!item.data);
      slots.sort((a, b) => a.slot - b.slot);
      let latest = slots[0];
      for (const item of slots) {
        if (item.slot > 0 && (!latest.slot || (item.data.date ?? 0) > (latest.data.date ?? 0))) latest = item;
      }
      const selected = select.value;
      const options = slots.map(({ slot, data }) => {
        const name = slot === 0 ? this.translate('cloud.save.slot.autosave') : data.metadata?.saveName || data.title || '';
        const date = data.date ? new Date(data.date).toLocaleString() : '';
        const marker = slot === latest?.slot ? ` [${this.translate('cloud.save.slot.latest')}]` : '';
        const option = new Option(`${slot}: ${name} ${date}${marker}`, String(slot));
        if (data.metadata?.saveId != null) option.dataset.saveId = String(data.metadata.saveId);
        return option;
      });
      select.disabled = false;
      select.replaceChildren(...(options.length ? options : [new Option(this.translate('cloud.save.slot.empty'), '')]));
      if (options.length) select.value = options.some(option => option.value === selected) ? selected : String(latest?.slot ?? 0);
      panel.querySelectorAll<HTMLButtonElement>('.maplebirch-cloud-save-transfer button').forEach(button => (button.disabled = !options.length));
    } catch (error) {
      this.status(panel, Diagnostics.message(error));
    }
  }

  private status(panel: HTMLElement, message: string, success = false): void {
    const status = panel.querySelector<HTMLElement>('[data-cloud-save-status]');
    if (!status) return;
    status.textContent = message.startsWith('cloud.') ? this.translate(message) : message;
    status.classList.toggle('success', success);
    status.classList.toggle('error', !success && message !== 'cloud.save.status.working');
    status.classList.add('visible');
  }

  private get saveDB(): SaveDatabase {
    const db = this.database?.();
    if (!db || typeof db.getItem !== 'function' || typeof db.getSaveDetails !== 'function' || typeof db.setItem !== 'function') throw new Error(this.translate('cloud.save.error.database'));
    return db;
  }

  private get panel(): HTMLElement | null {
    return document.querySelector('#maplebirch-cloud-save');
  }

  private get current(): CloudSaveConfig {
    if (!this.config) throw new Error(this.translate('cloud.save.error.endpoint'));
    return this.config;
  }

  private get token(): string {
    if (!this.current.token) throw new Error(this.translate('cloud.save.error.token'));
    return this.current.token;
  }
}

export default CloudSave;

export type { CloudSaveConfig, CloudSaveRecord, CloudSaveRemoteItem, CloudSaveRemoteCode };
