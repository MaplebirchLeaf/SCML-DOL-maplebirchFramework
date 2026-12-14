import maplebirch from '../../../core';
import { clamp, clone } from '../../../utils';
import type { NPCBase, PronounCode } from '../NPC';
import type { NPCPregnancyState } from './Roster';
import type { LanguageCode } from '../../../constants';

const bodyDefaults = { hair_sides_length: 200, hair_fringe_length: 200 };

export interface NPCData extends NPCBase {
  nam: string;
  gender?: 'm' | 'f' | 'h' | 'n';
  pronoun?: PronounCode;
  title?: string;
  insecurity?: string;
  chastity?: { penis: string; vagina: string; anus: string };
  virginity?: Record<string, boolean>;
  hair_side_type?: string;
  hair_fringe_type?: string;
  hair_position?: string;
  hair_sides_length?: number;
  hair_fringe_length?: number;
  eyeColour?: string;
  hairColour?: string;
  bottomsize?: number;
  skincolour?: number;
  init?: number;
  intro?: number;
  penis?: string;
  penissize?: number;
  penisdesc?: string;
  vagina?: string;
  breastsize?: number;
  breastdesc?: string;
  ballssize?: number;
  outfits?: string[];
  pregnancy?: NPCPregnancyState | null;
  pregnancyAvoidance?: number;
}

const insecurity = ['weak', 'looks', 'ethics', 'skill'] as const;
const eyeColour = ['purple', 'dark blue', 'light blue', 'amber', 'hazel', 'green', 'red', 'pink', 'grey', 'light grey', 'lime green'] as const;
const hairColour = ['red', 'black', 'brown', 'lightbrown', 'blond', 'platinumblond', 'strawberryblond', 'ginger'] as const;

// prettier-ignore
const virginityTypes = {
    anal       : true,
    oral       : true,
    penile     : true,
    vaginal    : true,
    temple     : false,
    kiss       : true
  } as const;

// prettier-ignore
const pronounsMap = {
    m: {
      CN: { he: '他', his: '他的', hers: '他的', him: '他', himself: '他自己', man: '男人', boy: '男孩', men: '男人们' },
      EN: { he: 'he', his: 'his', hers: 'his', him: 'him', himself: 'himself', man: 'man', boy: 'boy', men: 'men' }
    },
    f: {
      CN: { he: '她', his: '她的', hers: '她的', him: '她', himself: '她自己', man: '女人', boy: '女孩', men: '女人们' },
      EN: { he: 'she', his: 'her', hers: 'hers', him: 'her', himself: 'herself', man: 'woman', boy: 'girl', men: 'women' }
    },
    i: {
      CN: { he: '它', his: '它的', hers: '它的', him: '它', himself: '它自己', man: '那个东西', boy: '小家伙', men: '它们' },
      EN: { he: 'it', his: 'its', hers: 'its', him: 'it', himself: 'itself', man: 'thing', boy: 'little one', men: 'them' }
    },
    n: {
      CN: { he: '他', his: '他的', hers: '他的', him: '他', himself: '他自己', man: '人', boy: '孩子', men: '人们' },
      EN: { he: 'one', his: 'the', hers: 'theirs', him: 'them', himself: 'themself', man: 'person', boy: 'kid', men: 'people' }
    },
    t: {
      CN: { he: '他们', his: '他们的', hers: '他们的', him: '他们', himself: '他们自己', man: '人', boy: '孩子们', men: '大家' },
      EN: { he: 'they', his: 'their', hers: 'theirs', him: 'them', himself: 'themselves', man: 'people', boy: 'kids', men: 'everyone' }
    }
  } as const;

// prettier-ignore
const bodyPartMap = {
    penis: {
      CN: [['细小阴茎','废物阴茎','可怜阴茎','小小阴茎','迷你阴茎','微型阴茎'],'阴茎',['厚重肉棒','笨重肉棒','大号肉棒','粗大肉棒','狰狞肉棒','肥厚肉棒'],['硕大肉棒','庞大肉棒','巨大肉棒','极大肉棒','超大肉棒','宏伟肉棒']],
      EN: [['tiny penis','pathetic cock','little penis','small penis','mini penis','micro penis'],'penis',['thick cock','hefty cock','big cock','large cock','veiny cock','meaty cock'],['massive cock','huge cock','humongous cock','immense cock','gigantic cock','enormous cock']]
    },
    breast: {
      CN: ['乳头', '微隆的', '小巧的', '偏小的', '坚挺的', '适中的', '饱满的', '硕大的', '丰腴的', '高耸的', '巨大的', '庞大的', '宏伟的'],
      EN: ['nipple', 'budding', 'tiny', 'small', 'pert', 'modest', 'full', 'large', 'ample', 'massive', 'huge', 'gigantic', 'enormous']
    },
    bottom: {
      CN: ['纤巧的', '苗条的', '适中的', '软弹的', '柔软的', '圆润的', '丰满的', '硕大的', '巨大的'],
      EN: ['slender', 'slim', 'modest', 'cushioned', 'soft', 'round', 'plump', 'large', 'huge']
    },
    balls: {
      CN: [['未发育的', '极小的'], ['小巧的', '玲珑的'], '', ['饱满的', '有弹性的'], ['硕大的', '沉重的', '肥硕的'], ['巨大的', '夸张的', '宏伟的']],
      EN: [['undeveloped', 'tiny'], ['dainty', 'compact'], '', ['full', 'resilient'], ['large', 'heavy', 'massive'], ['huge', 'exaggerated', 'enormous']]
    }
  } as const;

export class NamedNPC {
  public nam: string;
  public gender: NonNullable<NPCData['gender']>;
  public title: string;
  public description: string;
  declare public fullDescription?: string;
  public type: string;
  public adult: number;
  public teen: number;
  public age: number;
  public insecurity: string;
  public chastity: { penis: string; vagina: string; anus: string };
  public virginity: Record<string, boolean>;
  public hair_side_type: string;
  public hair_fringe_type: string;
  public hair_position: string;
  public hair_sides_length: number;
  public hair_fringe_length: number;
  public eyeColour: string;
  public hairColour: string;
  public pronoun: PronounCode;
  public pronouns: Record<string, string> = {};
  public bottomsize: number;
  declare public skincolour?: number;
  public init: number;
  public intro: number;
  public penis!: string;
  public penissize!: number;
  public penisdesc!: string;
  public vagina!: string;
  public breastsize!: number;
  public breastdesc!: string;
  public breastsdesc!: string;
  public bottomdesc!: string;
  public ballsdesc!: string;
  public ballssize!: number;
  public outfits!: string[];
  public pregnancy: NPCPregnancyState;
  declare public pregnancyAvoidance?: number;
  public descCache: Record<string, string>;

  public constructor(data: NPCData) {
    this.nam = data.nam;
    this.gender = data.gender ?? ((['m', 'f', 'h', 'n'] as const).either([0.47, 0.47, 0.05, 0.01]) as 'm' | 'f' | 'h' | 'n');
    this.title = data.title ?? 'none';
    this.description = data.description ?? this.nam;
    if (data.fullDescription !== undefined) this.fullDescription = data.fullDescription;
    this.type = data.type ?? 'human';
    this.adult = data.adult ?? 0;
    this.teen = data.teen ?? 0;
    this.age = data.age ?? 0;
    if (!this.adult && !this.teen) {
      this.adult = Math.random(1);
      this.teen = this.adult ? 0 : 1;
    }
    this.insecurity = data.insecurity ?? ([...insecurity].either() as string);
    this.chastity = typeof data.chastity === 'object' ? data.chastity : { penis: '', vagina: '', anus: '' };
    this.virginity = typeof data.virginity === 'object' ? data.virginity : { ...virginityTypes };
    this.hair_side_type = data.hair_side_type ?? 'default';
    this.hair_fringe_type = data.hair_fringe_type ?? 'default';
    this.hair_position = data.hair_position ?? 'back';
    this.hair_sides_length = typeof data.hair_sides_length === 'number' && Number.isFinite(data.hair_sides_length) ? data.hair_sides_length : bodyDefaults.hair_sides_length;
    this.hair_fringe_length = typeof data.hair_fringe_length === 'number' && Number.isFinite(data.hair_fringe_length) ? data.hair_fringe_length : bodyDefaults.hair_fringe_length;
    this.eyeColour = data.eyeColour ?? ([...eyeColour].either() as string);
    this.hairColour = data.hairColour ?? ([...hairColour].either() as string);
    this.pronoun = data.pronoun ?? (this.gender === 'm' || this.gender === 'f' || this.gender === 'n' ? this.gender : (['m', 'f'].either() as PronounCode));
    this.setPronouns();
    this.setBodyTraits(data);
    this.bottomsize = data.bottomsize ?? Math.random(4);
    this.descCache = clone(data.descCache ?? {});
    this.breastsdesc = data.breastsdesc ?? '';
    this.describeBody();
    this.pregnancy = clone(data.pregnancy ?? {});
    if (data.pregnancyAvoidance !== undefined) this.pregnancyAvoidance = data.pregnancyAvoidance;
    if (data.skincolour !== undefined) this.skincolour = data.skincolour;
    this.init = data.init ?? 0;
    this.intro = data.intro ?? 0;
  }

  public setPronouns() {
    const lang = maplebirch.services.translator.language;
    const pronoun = (this.pronoun in pronounsMap ? this.pronoun : 'n') as PronounCode;
    this.pronouns = { ...pronounsMap[pronoun][lang] };
  }

  public setBodyTraits(data: NPCData) {
    const male = this.gender === 'm' || this.gender === 'h';
    const female = this.gender === 'f' || this.gender === 'h';
    const traits: Partial<NPCData> = male || female ? data : {};
    this.penis = traits.penis ?? (male ? 'clothed' : 'none');
    this.penissize = traits.penissize ?? (male ? Math.random(1, 3) : 0);
    this.penisdesc = traits.penisdesc ?? (male ? 'penis' : 'none');
    this.vagina = traits.vagina ?? (female ? 'clothed' : 'none');
    this.breastsize = data.breastsize ?? (this.pronoun === 'f' ? Math.random(1, 3) : 0);
    this.breastdesc = data.breastdesc ?? (this.breastsize > 0 ? 'breasts' : 'none');
    this.ballssize = traits.ballssize ?? (male ? Math.random(2, 4) : 0);
    this.outfits = Array.isArray(data.outfits) ? data.outfits : [];
    const defaultOutfit = { m: 'maleDefault', f: 'femaleDefault', h: 'hermDefault', n: 'neutralDefault' }[this.gender];
    if (defaultOutfit) this.outfits.pushUnique(defaultOutfit);
  }

  public describeBody() {
    const cache = (this.descCache ??= {});
    const lang = maplebirch.services.translator.language;
    const bottomSuffixMap = {
      CN: ['屁股', '臀部', '臀部'],
      EN: [' ass', ' bum', ' butt']
    } as const;
    const ballsSuffixMap = {
      CN: ['睾丸', '睾丸', '蛋蛋'],
      EN: ['testicles', 'balls']
    } as const;
    const pick = (value: unknown): string => (Array.isArray(value) ? (value.either() as string) : ((value ?? '') as string));
    const cached = (key: string, factory: () => string): string => (cache[key] ||= factory());
    const generated = (part: string, value: string): boolean => Object.keys(cache).some(key => key.startsWith(`${part}_`) && cache[key] === value);
    const Part = (part: keyof typeof bodyPartMap, index: number): string => pick((bodyPartMap[part][lang] ?? [])[index]);
    const Suffix = (suffixMap: Record<LanguageCode, readonly string[]>): string => pick(suffixMap[lang]);
    const Combined = (key: string, part: keyof typeof bodyPartMap, index: number, suffixMap: Record<LanguageCode, readonly string[]>): string =>
      cached(key, () => {
        const prefix = Part(part, index);
        const suffix = Suffix(suffixMap);
        return prefix ? `${prefix}${suffix}` : suffix;
      });
    if (this.penisdesc === 'penis' || generated('penis', this.penisdesc) || (!this.penisdesc && this.penis !== 'none' && this.penissize > 0)) {
      const sizeIndex = clamp(this.penissize, 1, bodyPartMap.penis[lang].length) - 1;
      this.penisdesc = cached(`penis_${lang}_${this.penissize}`, () => Part('penis', sizeIndex));
    }
    if (!this.breastdesc || ['breasts', 'none'].includes(this.breastdesc) || generated('breast', this.breastdesc)) {
      const breastIndex = clamp(this.breastsize, 1, bodyPartMap.breast[lang].length) - 1;
      this.breastdesc = cached(`breast_${lang}_${breastIndex}`, () => {
        const raw = Part('breast', breastIndex);
        if (lang === 'CN') return breastIndex === 0 ? raw : `${raw}乳房`;
        return breastIndex === 0 ? raw : `${raw} breast`;
      });
    }
    const breastDesc = this.breastdesc;
    if (!this.breastsdesc || generated('breastsdesc', this.breastsdesc))
      this.breastsdesc = cached(`breastsdesc_${lang}_${breastDesc}`, () => (lang === 'CN' ? breastDesc : breastDesc.endsWith('s') ? breastDesc : `${breastDesc}s`));
    if (this.bottomsize != null) this.bottomdesc = Combined(`bottom_${lang}_${this.bottomsize}`, 'bottom', this.bottomsize, bottomSuffixMap);
    if (this.ballssize > 0) {
      const sizeIndex = this.ballssize - 1;
      this.ballsdesc = Combined(`balls_${lang}_${this.ballssize}`, 'balls', sizeIndex, ballsSuffixMap);
    }
  }
}
