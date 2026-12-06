import yaml from 'js-yaml';

export function dataParser(path: string): ((text: string) => unknown) | undefined {
  if (/\.json$/i.test(path)) return JSON.parse;
  if (/\.ya?ml$/i.test(path)) return yaml.load;
}
