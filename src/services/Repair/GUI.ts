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
    ApiUrl         : ['API URL', '接口地址'],
    ApiKey         : ['API key', '接口密钥'],
    Model          : ['Model', '模型'],
    Notice         : ['Settings and your API key are saved on this device. Your provider may charge for requests.', '连接设置和接口密钥保存在本机。服务商可能按请求收费。'],
    Save           : ['Save', '保存'],
    Test           : ['Test', '测试'],
    Analyze        : ['Analyze', '分析'],
    AnalyzeNotice  : ['Analysis sends diagnostics, relevant source code and selected save variables to the configured model API. Full saves are excluded.', '分析时将向模型接口发送诊断信息、相关源码和部分存档变量，不含完整存档。'],
    Preview        : ['Repair preview', '修复预览'],
    Before         : ['Before', '修改前'],
    After          : ['After', '修改后'],
    Reload         : ['Reload the game and repeat the original steps. Select “Confirm fix” only if the problem is gone.', '重新加载游戏并重复原来的操作。问题解决后，再点击「确认修复」。'],
    Memory         : ['Repair history', '修复记录'],
    EmptyMemory    : ['No saved repairs yet.', '尚未保存修复方案。'],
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
    insufficient   : ['No suitable fix found.', '暂未找到可行的修复方案。'],
    analysisTimeout: ['Analysis timed out after 15 minutes.', '分析超时（15 分钟）。'],
    loadingModels  : ['Fetching models…', '正在获取模型…'],
    success        : ['Connected', '连接成功'],
    configuration  : ['Check the API URL and model name.', '请检查接口地址和模型名称。'],
    unauthorized   : ['Check your API key and access permissions.', '请检查接口密钥和访问权限。'],
    model          : ['Check that the API supports this model.', '请确认接口支持该模型。'],
    context        : ['The input is too long for this model.', '分析内容超出模型可处理的长度。'],
    rateLimit      : ['Too many requests or insufficient quota.', '请求过于频繁或可用额度不足。'],
    server         : ['The API reported an error. Try again later.', '接口服务出错，请稍后重试。'],
    response       : ['Could not read the API response.', '无法解析接口返回的内容。'],
    truncated      : ['The model returned an incomplete result.', '模型未能完整返回分析结果。'],
    oversized      : ['The API response is too large.', '接口返回的内容过长。'],
    timeout        : ['Connection timed out after 20 seconds.', '连接超时（20 秒）。'],
    network        : ['Cannot connect. Check your network, API URL and browser access settings.', '无法连接，请检查网络、接口地址和浏览器访问权限。'],
    testing        : ['Connecting…', '连接中…'],
    saving         : ['Saving…', '保存中…'],
    reload         : ['Reload the game to apply changes.', '重新加载游戏后生效。'],
    storage        : ['Could not access local storage.', '无法读写本地数据。'],
    preflight      : ['The proposed fix failed validation.', '修复方案未通过校验。'],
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
