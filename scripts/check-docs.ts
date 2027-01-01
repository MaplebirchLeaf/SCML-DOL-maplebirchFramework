import path from 'node:path';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { parse } from 'acorn';
import { load } from 'js-yaml';
import { marked, type Tokens } from 'marked';

const root = path.join(import.meta.dir, '..');
const errors: string[] = [];
const headings = new Map<string, Set<string>>();
const references = new Map<string, Set<string>>();
let examples = 0;

function files(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? files(file) : entry.name.endsWith('.md') ? [file] : [];
  });
}

function report(file: string, message: string): void {
  errors.push(`${path.relative(root, file)}: ${message}`);
}

function anchors(file: string): Set<string> {
  const cached = headings.get(file);
  if (cached) return cached;
  const result = new Set<string>();
  const counts = new Map<string, number>();
  for (const token of marked.lexer(readFileSync(file, 'utf8'))) {
    if (token.type !== 'heading') continue;
    const slug = token.text
      .replace(/<[^>]*>/g, '')
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}_\s-]/gu, '')
      .replace(/\s/g, '-');
    const count = counts.get(slug) ?? 0;
    counts.set(slug, count + 1);
    result.add(count ? `${slug}-${count}` : slug);
  }
  headings.set(file, result);
  return result;
}

function columns(row: string): number {
  const content = row.trim().replace(/^\|/, '').replace(/\|$/, '');
  let count = 1;
  let backslashes = 0;
  for (const char of content) {
    if (char === '|' && backslashes % 2 === 0) count++;
    backslashes = char === '\\' ? backslashes + 1 : 0;
  }
  return count;
}

function checkSource(file: string, source: string): void {
  let fence: { char: string; length: number } | undefined;
  for (const [index, line] of source.split('\n').entries()) {
    const delimiter = line.match(/^\s{0,3}(`{3,}|~{3,})(.*)$/);
    if (delimiter) {
      const [, marker, info] = delimiter;
      if (!fence) fence = { char: marker[0], length: marker.length };
      else if (marker[0] === fence.char && marker.length >= fence.length && !info.trim()) fence = undefined;
      continue;
    }
    if (fence) continue;
    if (/^\s*(?:[-*]\s+)?\+(?=\S)|^\s*(?:<<<<<<<|=======|>>>>>>>)/.test(line)) report(file, `line ${index + 1}: leftover patch marker`);
  }
  if (fence) report(file, 'unclosed code fence');
}

function checkExample(file: string, token: Tokens.Code): void {
  const language = token.lang?.split(/\s/)[0];
  const code = token.text;
  try {
    if (language === 'json') {
      try {
        JSON.parse(code);
      } catch {
        JSON.parse(`{${code}}`);
      }
    } else if (language === 'yaml' || language === 'yml') load(code);
    else if (language === 'javascript' || language === 'js') {
      try {
        parse(token.lang === 'javascript function-body' ? `(function () {\n${code}\n})` : code, { ecmaVersion: 'latest', sourceType: 'module' });
      } catch {
        parse(`({\n${code}\n})`, { ecmaVersion: 'latest', sourceType: 'module', allowAwaitOutsideFunction: true });
      }
    } else if (language === 'typescript' || language === 'ts') new Bun.Transpiler({ loader: 'ts' }).transformSync(code);
    else return;
    examples++;
  } catch (error) {
    report(file, `invalid ${language} example (${code.split('\n')[0]}): ${String(error)}`);
  }
}

const documents = [
  ...files(path.join(root, 'docs')),
  ...readdirSync(root)
    .filter(name => name.endsWith('.md'))
    .map(name => path.join(root, name)),
  path.join(root, 'scripts/types-package/README.md')
];

function keys(file: string, pattern: RegExp, section?: RegExp): string[] {
  const source = readFileSync(path.join(root, 'src', file), 'utf8');
  const text = section ? section.exec(source)?.[1] : source;
  const values = Array.from(text?.matchAll(pattern) ?? [], match => match[1]);
  if (!values.length) throw new Error(`Cannot read reference keys from ${file}`);
  return values;
}

function fields(file: string, ...names: string[]): string[] {
  return names.flatMap(name => keys(`modules/DoL/${file}.ts`, /^ {2}(\w+)\??:/gm, new RegExp(`interface ${name}\\b[^\\n{]*\\{([\\s\\S]+?)\\n\\}`)));
}

const events = /^\s*'(:[\w:]+)':\s*\[/gm;
const zoneList = /const (?:names|zones)\s*=\s*\[([^\]]+)\]/;
const id = /['"](\w+)['"]/g;
const tables = new Map([
  [
    'ui/zones.md',
    [...keys('modules/ToolCollection/Zones.ts', id, zoneList), ...keys('modules/DoL/ToolCollection/Zones.ts', id, zoneList), ...keys('modules/DoL/Integration.ts', /zone\.data\.(\w+)\s*=/g)]
  ],
  ['core/lifecycle.md', [...keys('infra/Emitter.ts', events), ...keys('modules/DoL/global.d.ts', events)]],
  ['data/overview.md', fields('ToolCollection/Config', 'FrameworkConfig')],
  ['char/clothes.md', [...fields('Character/Clothes', 'OutfitConfig'), ...fields('Character/Clothes/Slots', 'SlotConfig')]],
  ['char/model.md', [...keys('modules/DoL/global.d.ts', /^\s*(\w+)fn\??:/gm, /interface LayerConfig\s*\{([^}]+)\}/), ...fields('Character/Pet', 'PetOptions')]],
  ['char/transformation.md', fields('Character/Transformation', 'Part', 'TransformationHooks', 'EntryOptions', 'TransformationOption')],
  ['npc/overview.md', fields('NPC', 'NPCBootConfig')],
  ['npc/named-npc.md', [...fields('NPC', 'NPCConfig'), ...fields('NPC/Social', 'SocialConfig'), ...fields('NPC/Roster', 'NPCPregnancyConfig', 'NPCPregnancyCycleConfig')]],
  ['npc/appearance.md', [...fields('NPC/Sidebar', 'NPCSidebarBootConfig'), ...fields('NPC/Transformation', 'NPCTransformationConfig')]],
  ['npc/memory-and-social.md', fields('NPC/Social', 'NPCStatConfig')],
  ['npc/schedule.md', fields('NPC/Schedule', 'ScheduleConfig', 'ScheduleEntry', 'DailyScheduleConfig', 'SpecialScheduleConfig')],
  [
    'gameplay/combat.md',
    [
      ...keys('modules/DoL/Combat/Actions.ts', id, /const actionTypes\s*=\s*\[([^\]]+)\]/),
      ...keys('modules/DoL/Combat/Actions.ts', id, /const combatTypes\s*=\s*\[([^\]]+)\]/),
      ...fields('Combat/Actions', 'ActionConfig', 'ModificationConfig')
    ]
  ],
  ['gameplay/events-time.md', [...keys('modules/DoL/Dynamic/Time.ts', id, /const eventTypes\s*=\s*\[([^\]]+)\]/), ...fields('Dynamic/Time', 'DateRule', 'TimeTravelOptions', 'TimeEventOptions')]],
  [
    'gameplay/events-weather.md',
    [...keys('modules/DoL/Dynamic/Weather.ts', /^\s*(\w+):/gm, /const weatherFields.*=\s*\{([^}]+)\}/), ...fields('Dynamic/Weather', 'WeatherEventOptions', 'WeatherTypeConfig')]
  ],
  ['gameplay/audio.md', keys('modules/Audio.ts', /this\.emit\('(\w+)'/g)]
]);

for (const file of documents) {
  const source = readFileSync(file, 'utf8');
  checkSource(file, source);
  const tokens = marked.lexer(source);
  if (file.startsWith(path.join(root, 'docs') + path.sep) && tokens.filter(token => token.type === 'heading' && token.depth === 1).length !== 1) report(file, 'expected one top-level title');
  const targets = new Set<string>();
  const topic = path.relative(path.join(root, 'docs'), file).split(path.sep).slice(1).join('/');
  const missing = new Set(tables.get(topic));
  references.set(file, targets);
  void marked.walkTokens(tokens, token => {
    if (token.type === 'code') checkExample(file, token as Tokens.Code);
    if (token.type === 'paragraph' && /^\|.*\|\s*$/m.test(token.raw)) report(file, 'table rows outside a Markdown table: ' + token.raw.split('\n')[0]);
    if (token.type === 'table') {
      const table = token as Tokens.Table;
      for (const row of table.raw.trim().split('\n')) if (columns(row) !== table.header.length) report(file, `table column mismatch: ${row}`);
      for (const row of table.rows) {
        const cell = row[topic === 'data/overview.md' ? 1 : 0];
        if (topic === 'ui/zones.md') {
          const zone = cell.text.replaceAll('`', '');
          if (!missing.delete(zone)) report(file, 'unknown or duplicate zone: ' + zone);
        } else if (missing.size && cell) {
          for (const entry of cell.tokens) if (entry.type === 'codespan') missing.delete(entry.text.replace(/\(.*\)$/, ''));
        }
      }
    }
    if (token.type !== 'link' && token.type !== 'image') return;
    const href = (token as Tokens.Link).href;
    if (!href || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(href)) return;
    const [relative, fragment] = href.split('#');
    const target = path.resolve(path.dirname(file), decodeURIComponent(relative.split('?')[0] || path.basename(file)));
    if (token.type === 'link') targets.add(target);
    if (!existsSync(target)) report(file, `missing link: ${href}`);
    else if (fragment && target.endsWith('.md') && !anchors(target).has(decodeURIComponent(fragment))) report(file, `missing heading: ${href}`);
  });
  if (missing.size) report(file, 'missing reference rows: ' + [...missing].join(', '));
}

for (const language of ['CN', 'EN']) {
  const directory = path.join(root, 'docs', language);
  const index = path.join(directory, 'README.md');
  const other = language === 'CN' ? 'EN' : 'CN';
  for (const topic of tables.keys()) if (!existsSync(path.join(directory, topic))) report(index, 'missing reference page: ' + topic);
  for (const file of files(directory)) {
    const topic = path.relative(directory, file);
    if (file !== index && !references.get(index)?.has(file)) report(index, 'topic missing from index: ' + topic);
    const translation = path.join(root, 'docs', other, topic);
    if (!references.get(file)?.has(translation)) report(file, 'missing link to ' + other + ' guide');
  }
  const readme = path.join(root, language === 'CN' ? 'README.md' : 'README.EN.md');
  if (!references.get(readme)?.has(index)) report(readme, 'missing link to the guide index');
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else console.log(`Checked ${documents.length} Markdown documents and ${examples} code examples.`);
