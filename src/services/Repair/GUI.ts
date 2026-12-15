// ./src/services/Repair/GUI.ts

import { Languages } from '../../constants';
import type { default as Repair, RepairMemory } from './Repair';
import type Translator from '../Translator';
import type { RepairConnectionInput } from './Connection';
import type { RepairOverlay, RepairRecipe } from './Recipe';

// prettier-ignore
const Config = {
  Repair           : {
    Title          : ['Repair assistant', '修复助手'],
    Connection     : ['Settings', '配置'],
    Summary        : ['Summary', '结论'],
    Evidence       : ['Evidence', '依据'],
    Expand         : ['Expand', '展开'],
    Collapse       : ['Collapse', '收起'],
    EmptyAnalysis  : ['Not analyzed', '尚未分析'],
    ConfigSaved    : ['Saved', '已保存'],
    ConfigUnsaved  : ['Unsaved', '未保存'],
    ApiType        : ['API type', '接口类型'],
    FetchModels    : ['Fetch models', '获取模型'],
    ManualModel    : ['Manual entry', '手动填写'],
    SelectModel    : ['Select a model', '选择模型'],
    ApiUrl         : ['API URL', 'API URL'],
    ApiKey         : ['API Key', 'API Key'],
    Model          : ['Model', '模型'],
    Notice         : ['Settings and key saved locally. API fees may apply.', '配置与 Key 本地保存，API 可能收费。'],
    Save           : ['Save', '保存'],
    Test           : ['Test', '测试'],
    Analyze        : ['Analyze', '分析'],
    AnalyzeNotice  : ['Analyze sends diagnostics, related source and selected state fields to your configured model API. Full saves are excluded.', '点击分析后，会向你配置的模型接口发送诊断、相关源码和选定的变量片段。完整存档不会发送。'],
    Preview        : ['Repair preview', '修复预览'],
    Before         : ['Before', '修改前'],
    After          : ['After', '修改后'],
    Reload         : ['Reload, retest, then confirm.', '重载后复测，再确认修复。'],
    Memory         : ['Memory', '记忆'],
    EmptyMemory    : ['No repairs', '暂无记录'],
    Enable         : ['Enable', '启用'],
    Disable        : ['Disable', '停用'],
    Delete         : ['Delete', '删除'],
    Confirm        : ['Confirm fix', '确认修复'],
    States         : {
      pending : ['Pending reload', '待重载'],
      trial   : ['Unverified', '待复测'],
      active  : ['Verified', '已验证'],
      disabled: ['Disabled', '已停用'],
      stale   : ['Outdated', '已失效'],
      failed  : ['Failed', '失败']
    },
    Close          : ['Close', '关闭']
  },
  RepairStatus     : {
    analyzing      : ['Analyzing…', '分析中…'],
    completed      : ['Done', '已完成'],
    insufficient   : ['No repair', '无可用修复'],
    analysisTimeout: ['Analysis timeout (15min)', '分析超时（15 分钟）'],
    loadingModels  : ['Fetching models…', '获取模型…'],
    success        : ['Connected', '连接成功'],
    configuration  : ['Check URL and model', '检查地址与模型'],
    unauthorized   : ['Invalid API key', 'Key 无效'],
    model          : ['Check model and API', '检查模型与接口'],
    context        : ['Context limit exceeded', '上下文超限'],
    rateLimit      : ['Rate limit or low quota', '限流或额度不足'],
    server         : ['API error', 'API 服务错误'],
    response       : ['Invalid response', '响应无效'],
    truncated      : ['Output truncated', '输出截断'],
    oversized      : ['Response too large', '响应过大'],
    timeout        : ['Connection timeout (20s)', '连接超时（20 秒）'],
    network        : ['Check network and CORS', '检查网络与跨域'],
    testing        : ['Connecting…', '连接中…'],
    saving         : ['Saving…', '保存中…'],
    reload         : ['Reload to apply', '重载后生效'],
    storage        : ['Storage error', '数据读写失败'],
    preflight      : ['Validation failed', '修复校验失败'],
    saveFailed     : ['Save failed', '保存失败'],
    cancelled      : ['Cancelled', '已取消']
  }
};

type RepairStatus = keyof typeof Config.RepairStatus;

export default class RepairGUI {
  private static readonly ANALYSIS_TIMEOUT = 900000;

  public readonly text = Config.Repair;
  public readonly connection: RepairConnectionInput;
  public tab: 'analysis' | 'connection' | 'memory' = 'analysis';
  public busy = false;
  public models: string[] = [];
  public manualModel = true;
  public status: string[] = [];
  public reason = '';
  public proposal?: RepairRecipe;
  public overlays: RepairOverlay[] = [];
  public memories: RepairMemory[] = [];
  private controller?: AbortController;
  private dialog?: HTMLDialogElement;
  private destroyed = false;

  public constructor(
    private readonly repair: Repair,
    private readonly translator: Translator,
    private readonly refresh: () => void
  ) {
    this.connection = repair.connection;
  }

  public get connectionSaved(): boolean {
    return this.repair.connectionSaved;
  }

  public async open(trigger: HTMLElement): Promise<void> {
    if (this.destroyed) return;
    const dialog = trigger.closest('#maplebirch')?.querySelector<HTMLDialogElement>('dialog#maplebirch-repair');
    if (!dialog || dialog.open) return;
    this.dialog = dialog;
    dialog.onclose = () => this.controller?.abort('cancelled');
    dialog.showModal();
    if (!this.connection.apiUrl || !this.connection.model) this.tab = 'connection';
    try {
      await this.refreshMemory();
      if (this.repair.storageError) this.status = Config.RepairStatus.storage;
    } catch {
      this.status = Config.RepairStatus.storage;
    } finally {
      if (!this.destroyed) this.refresh();
    }
  }

  public close(): void {
    this.controller?.abort('cancelled');
    this.dialog?.close();
  }

  public destroy(): void {
    this.destroyed = true;
    this.close();
  }

  public changeApi(): void {
    this.models = [];
    this.manualModel = true;
    this.connection.model = '';
    this.proposal = undefined;
    this.overlays = [];
    this.status = [];
    this.reason = '';
  }

  public fetchModels(): Promise<void> {
    return this.run(
      'loadingModels',
      async signal => {
        const response = await this.repair.fetchModels(signal);
        if (!signal.aborted && !this.destroyed) {
          this.models = response.models;
          this.manualModel = !response.models.length;
        }
        return response.result === 'success' ? 'completed' : response.result;
      },
      'configuration',
      20000
    );
  }

  public saveConnection(): Promise<void> {
    return this.run('saving', () => this.repair.saveConnection(), 'saveFailed');
  }

  public testConnection(): Promise<void> {
    return this.run('testing', signal => this.repair.test(signal), 'configuration', 20000);
  }

  public analyze(): Promise<void> {
    return this.run(
      'analyzing',
      async signal => {
        this.proposal = undefined;
        this.overlays = [];
        const response = await this.repair.analyze(signal, this.translator.language);
        if (!signal.aborted && !this.destroyed) {
          this.reason = response.reason || '';
          if (response.result === 'success') {
            this.proposal = response.recipe;
            this.overlays = response.overlays ?? [];
          }
        }
        return response.result === 'success' ? (response.recipe?.outcome === 'insufficient-context' ? 'insufficient' : 'completed') : response.result;
      },
      'preflight',
      RepairGUI.ANALYSIS_TIMEOUT
    );
  }

  public stage(): Promise<void> {
    return this.run(
      'saving',
      async () => {
        await this.repair.stage();
        await this.refreshMemory();
        this.proposal = undefined;
        this.overlays = [];
        this.tab = 'memory';
        return 'reload';
      },
      'saveFailed'
    );
  }

  public toggle(memory: RepairMemory): Promise<void> {
    return this.updateMemory(() => this.repair.setEnabled(memory.id, !memory.enabled));
  }

  public remove(memory: RepairMemory): Promise<void> {
    return this.updateMemory(() => this.repair.remove(memory.id));
  }

  public confirm(memory: RepairMemory): Promise<void> {
    return this.updateMemory(() => this.repair.confirm(memory.id), 'completed');
  }

  public state(memory: RepairMemory): string {
    return Config.Repair.States[memory.state][Languages.indexOf(this.translator.language)];
  }

  private async refreshMemory(): Promise<void> {
    this.memories = await this.repair.list();
  }

  private updateMemory(task: () => Promise<void>, result: RepairStatus = 'reload'): Promise<void> {
    return this.run(
      'saving',
      async () => {
        await task();
        await this.refreshMemory();
        return result;
      },
      'storage'
    );
  }

  private async run(status: RepairStatus, task: (signal: AbortSignal) => Promise<RepairStatus | void>, failure: RepairStatus, timeout?: number): Promise<void> {
    if (this.destroyed || this.busy) return;
    this.busy = true;
    this.reason = '';
    this.status = Config.RepairStatus[status];
    const controller = (this.controller = new AbortController());
    const timer = timeout ? setTimeout(() => controller.abort(), timeout) : undefined;
    try {
      const result = await task(controller.signal);
      this.status = Config.RepairStatus[result ?? 'completed'];
    } catch {
      this.repair.write(`Repair GUI action failed: ${status}`, 'WARN');
      if (status === 'analyzing') this.reason = 'Repair analysis failed';
      this.status = Config.RepairStatus[this.repair.storageError ? 'storage' : failure];
    } finally {
      if (controller.signal.aborted) {
        this.reason = '';
        this.status = Config.RepairStatus[controller.signal.reason === 'cancelled' ? 'cancelled' : timeout === RepairGUI.ANALYSIS_TIMEOUT ? 'analysisTimeout' : 'timeout'];
      }
      clearTimeout(timer);
      this.controller = undefined;
      this.busy = false;
      if (!this.destroyed) this.refresh();
    }
  }
}
