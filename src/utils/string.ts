import ModLoader from '../host/ModLoader';

export type ConvertMode = 'lower' | 'upper' | 'capitalize' | 'title' | 'camel' | 'pascal' | 'snake' | 'kebab' | 'constant';

class Strings {
  private static readonly lodash = ModLoader.getLodash();
  public static convert(
    value: string,
    mode: ConvertMode = 'lower',
    options: {
      delimiter?: string;
      acronym?: boolean;
    } = {}
  ): string {
    if (typeof value !== 'string') return value;

    const { delimiter = ' ', acronym = true } = options;

    const splitWords = (source: string): string[] => {
      if (source.includes(delimiter)) {
        return source.split(delimiter);
      }

      return source
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
        .split(' ');
    };

    const words = splitWords(value).filter(word => word.length > 0);

    if (words.length === 0) {
      return '';
    }

    switch (mode) {
      case 'upper':
        return Strings.lodash.toUpper(value);

      case 'lower':
        return Strings.lodash.toLower(value);

      case 'capitalize':
        return Strings.lodash.capitalize(Strings.lodash.toLower(value));

      case 'title':
        if (!acronym) {
          return Strings.lodash.startCase(Strings.lodash.toLower(value));
        }

        return words
          .map(word => {
            if (/^[A-Z0-9]+$/.test(word) && word.length > 1) {
              return word;
            }

            return Strings.lodash.upperFirst(Strings.lodash.toLower(word));
          })
          .join(' ');

      case 'camel':
        return Strings.lodash.camelCase(value);

      case 'pascal':
        return Strings.lodash.upperFirst(Strings.lodash.camelCase(value));

      case 'snake':
        return Strings.lodash.snakeCase(value);

      case 'kebab':
        return Strings.lodash.kebabCase(value);

      case 'constant':
        return Strings.lodash.snakeCase(value).toUpperCase();

      default:
        return value;
    }
  }

  public static escapeHtmlText(value: string): string {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  public static widgets(content: string): string;
  public static widgets(...contents: string[]): string[];
  public static widgets(...rawContents: string[]): string | string[] {
    const parse = (content: string): string =>
      String(content ?? '')
        .replace(/^\uFEFF/, '')
        .replace(/\r\n?/g, '\n')
        .replace(/^::[^\n]*(?:\n[ \t]*)*/, '')
        .trim();
    const result = rawContents.map(parse);
    return result.length === 1 ? result[0] : result;
  }
}

export const { convert, escapeHtmlText, widgets } = Strings;
