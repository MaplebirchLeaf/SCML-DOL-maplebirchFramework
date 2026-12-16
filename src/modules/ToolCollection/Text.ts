import Diagnostics from '../../infra/Diagnostics';
import type ToolCollection from '../ToolCollection';
import type { ScopedLog } from '../../infra/Diagnostics';
import type { MacroContext, MacroFunction } from './Macros';

export type HtmlRoot = Element | DocumentFragment;
export interface TextContext {
  readonly macro?: MacroContext;
  readonly args?: readonly unknown[];
  readonly name?: string;
  readonly widgetName?: string;
  readonly passageTitle?: string;
  readonly [key: string]: unknown;
}

type TextContent = string | number | boolean | null | undefined;
type RawContent = TextContent | Node;

class TextStore {
  private readonly items = new Set<TextContent>();

  public push(...items: TextContent[]): void {
    for (const item of items) this.items.add(item);
  }

  public get play(): string {
    return [...this.items].join('');
  }
}

type Handler = (tools: Builder) => void;

class Builder {
  public constructor(
    readonly parent: typeof Text,
    readonly fragment: HtmlRoot,
    readonly context: TextContext
  ) {}

  public readonly auto = (text: string) => this.parent.tool.core.auto(text);

  public text(content: TextContent, style?: string): this {
    if (content == null) return this;
    const span = document.createElement('span');
    const text = String(content);
    if (style) span.className = style;
    span.textContent = `${this.auto(text)} `;
    this.fragment.appendChild(span);
    return this;
  }

  public line(content?: TextContent, style?: string): this {
    this.fragment.appendChild(document.createElement('br'));
    if (content != null) this.text(content, style);
    return this;
  }

  public wikify(content: TextContent): this {
    if (content == null) return this;
    new this.parent.tool.core.SugarCube.Wikifier(this.fragment, String(content));
    return this;
  }

  public raw(content: RawContent): this {
    if (content == null) return this;
    this.fragment.append(content instanceof Node ? content : String(content));
    return this;
  }

  public box(content: RawContent, style?: string): this {
    const box = document.createElement('div');
    if (style) box.className = style;
    if (content != null) box.append(content instanceof Node ? content : this.auto(String(content)));
    this.fragment.appendChild(box);
    return this;
  }
}

class Text {
  public static readonly Store = TextStore;
  public static readonly tool: ToolCollection;
  public static readonly log: ScopedLog;
  protected static readonly handlers: Map<string, Map<string, Handler>>;
  protected static readonly counter: { value: number };

  public static install(tool: ToolCollection): typeof Text {
    return class extends Text {
      static readonly tool = tool;
      static readonly log = tool.core.infra.diagnostics.scoped('text');
      protected static readonly handlers = new Map<string, Map<string, Handler>>();
      protected static readonly counter = { value: 0 };
    };
  }

  public static replaceText(oldText: string, newText: string, root: HtmlRoot | null = document.getElementById('passage-content')): number {
    if (!root) return 0;
    const target = this.tool.label(oldText);
    const replacement = this.tool.label(newText);
    if (!target || !root.textContent?.includes(target)) return 0;
    const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let count = 0;
    let node: Node | null;
    while ((node = walker.nextNode())) {
      if (!node.textContent?.includes(target)) continue;
      if (node.parentElement?.closest('script, style, textarea')) continue;
      const parts = node.textContent.split(target);
      count += parts.length - 1;
      node.textContent = parts.join(replacement);
    }
    return count;
  }

  public static renameLink(target: string | Element, label: string, root: HtmlRoot | null = document.getElementById('passage-content')): boolean {
    const link = this.findLink(target, root);
    if (!link) return false;
    link.textContent = this.tool.label(label);
    return true;
  }

  public static replaceLink(target: string | Element, source: string, root: HtmlRoot | null = document.getElementById('passage-content')): boolean {
    const link = this.findLink(target, root);
    if (!link?.parentNode) return false;
    const container = link.ownerDocument.createElement('span');
    try {
      new this.tool.core.SugarCube.Wikifier(container, this.tool.label(source));
      if (container.querySelector('.error')) return false;
      link.replaceWith(container);
      return true;
    } catch (error) {
      this.log('replaceLink:', 'ERROR', error);
      return false;
    }
  }

  private static findLink(target: string | Element, root: HtmlRoot | null): Element | undefined {
    if (typeof target !== 'string') return target;
    const label = this.tool.label(target);
    if (!root || !label) return;
    const selector = '.macro-link, .link-internal';
    const links = [...(root instanceof Element && root.matches(selector) ? [root] : []), ...root.querySelectorAll(selector)];
    return links.find(link => link.textContent?.includes(label));
  }

  public static add(key: string, handler: Handler, id?: string): string | false {
    if (typeof key !== 'string' || !key.trim() || typeof handler !== 'function') return false;
    let group = this.handlers.get(key);
    if (!group) this.handlers.set(key, (group = new Map()));
    const name = id || `text_${++this.counter.value}`;
    group.set(name, handler);
    return name;
  }

  public static delete(key: string, idOrHandler?: string | Handler): boolean {
    if (idOrHandler == null) return this.handlers.delete(key);
    const group = this.handlers.get(key);
    if (!group) return false;
    const before = group.size;
    if (typeof idOrHandler === 'string') group.delete(idOrHandler);
    else for (const [id, handler] of group) if (handler === idOrHandler) group.delete(id);
    if (!group.size) this.handlers.delete(key);
    return group.size < before;
  }

  public static clear(): void {
    this.handlers.clear();
  }

  public static renderFragment(keys: string | string[], context: TextContext = {}): DocumentFragment {
    const fragment = document.createDocumentFragment();
    this.renderInto(fragment, keys, context);
    return fragment;
  }

  public static renderInto(root: HtmlRoot, keys: string | string[], context: TextContext = {}): void {
    const tools = new Builder(this, root, context);
    const list = Array.isArray(keys) ? keys : keys == null ? [] : [keys];
    for (const key of list) {
      const handlers = this.handlers.get(key);
      if (!handlers) {
        this.log(`渲染片段: 未找到键值 [${key}]`, 'DEBUG');
        continue;
      }
      const current = [...handlers.values()];
      for (const fn of current) {
        try {
          fn(tools);
        } catch (error) {
          this.log(`处理器错误 [${key}]: ${Diagnostics.message(error)}`, 'ERROR', error);
        }
      }
    }
  }

  public static render(macro: MacroContext, keys: string | string[]): void {
    if (keys == null) return;
    try {
      this.renderInto(macro.output, keys, { ...macro, macro, name: macro.name, args: Array.from(macro.args) });
    } catch (error) {
      this.log(`渲染到宏输出失败: ${Diagnostics.message(error)}`, 'ERROR', error);
    }
  }

  public static makeTextOutput(options: { CSV?: boolean } = {}): MacroFunction {
    const CSV = options.CSV ?? true;
    const render = this.render.bind(this);
    return function (this: MacroContext) {
      const raw: unknown = this.args[0];
      if (typeof raw === 'string') {
        const keys = CSV
          ? raw
              .split(',')
              .map(item => item.trim())
              .filter(Boolean)
          : raw;
        render(this, keys);
      } else if (Array.isArray(raw) && raw.every((key): key is string => typeof key === 'string')) {
        render(this, raw);
      } else {
        this.error('maplebirchTextOutput requires a string or string array');
      }
    };
  }
}

export default Text;
