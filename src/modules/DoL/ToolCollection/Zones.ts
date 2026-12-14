import { widgets } from '../../../utils';
import TransformationMirror from '../twee/TransformationMirror.twee?raw';
import NPCHairStyleOptions from '../twee/NPCHairStyleOptions.twee?raw';
import Options from '../twee/Options.twee?raw';
import Cheats from '../twee/Cheats.twee?raw';
import CloudSave from '../twee/CloudSave.twee?raw';

// prettier-ignore
export const zones = [
  'Information', 'Options', 'Cheats', 'Statistics', 'CloudSave',
  'Journal', 'CaptionDescription', 'StatusBar', 'MenuBig', 'MenuSmall',
  'CaptionAfterDescription', 'HintMobile', 'MobileStats', 'CharaDescription', 'DegreesBonusDisplay',
  'DegreesBox', 'SkillsBonusDisplay', 'SkillsBox', 'SubjectBoxBonusDisplay', 'SchoolSubjectsBox',
  'SchoolMarksText', 'WeaponBox', 'ReputationModify', 'Reputation', 'FameModify',
  'Fame', 'StatusSocial', 'NPCinit', 'NPCinject',
] as const;

const specialWidget = widgets(CloudSave, TransformationMirror, NPCHairStyleOptions);

// prettier-ignore
const defaultData = {
  Init   : '<<run maplebirch.trigger(":storyinit")>>',
  Header : '',
  Footer : '<div id="maplebirch-character-pet"></div><div id="maplebirch-npc-pet-first"></div><div id="maplebirch-npc-pet-second"></div><<maplebirchFrameworkVersions>>',
  Information : '<<maplebirchFrameworkInfo>>',
  Options: widgets(Options),
  Cheats: widgets(Cheats)
}

// prettier-ignore
const locationPassage = {
  Start: [
    { src: '<</dialog>>', applybefore: '\t<<onclose>><<maplebirchFrameworkNotice>>\n\t\t' },
  ],
  StoryCaption: [
    { src: '<<questmarker>>', applyafter: '\n\t\t<<maplebirchCaptionDescription>>' },
    { src: '<<allurecaption>>', applybefore: '<<maplebirchStatusBar>>\n\t\t\t' },
    { srcmatch: /<<button [^>]+>>\s*<<overlayReplace "social">>\s*<<\/button>>/, applyafter: '\n\t\t\t<<maplebirchMenuBig>>', expected: 1 },
    { srcmatch: /<<button [^>]+>>\s*<<overlayReplace "gameFeats">>\s*<<\/button>>\s*<\/div>/, applyafter: '\n\t\t\t<div class="sidebarButtonSplit"><<maplebirchMenuSmall>></div>', expected: 1 },
    { src: '<<goo>>', applybefore: '<<maplebirchCaptionAfterDescription>>\n\t\t' },
    { src: '<<if $options.sidebarStats isnot "disabled">>', applybefore: '<<maplebirchHintMobile>>\n\t\t\t' },
    { src: '<<mobileStats>>', applyafter: '\n\t\t\t\t<<maplebirchMobileStats>>' },
  ]
}

// prettier-ignore
const widgetPassage = {
  FeatsUI: [
    {
      srcmatch: /(<<widget "featName">>)(?:(?!<<\/widget>>)[\s\S])*?<<switch _upgradeName>>/,
      to: '$&<<case `maplebirch.tool.patch.featBoosts.has(_upgradeName) ? _upgradeName : undefined`>><<run maplebirch.tool.patch.featBoosts.refresh(_upgradeName)>><span class="gold"><<= $featsBoosts.name[_upgradeName]>></span>',
      expected: 1
    },
    {
      srcmatch: /(<<widget "featsMenu">>)((?:(?!<<\/widget>>)[\s\S])*?<<switch _name>>)/,
      to: '$1<<run maplebirch.tool.patch.featBoosts.refresh(_args[0])>>$2<<case `maplebirch.tool.patch.featBoosts.has(_name) ? _name : undefined`>><<= maplebirch.tool.patch.featBoosts.text(_name, "text")>>',
      expected: 1
    },
    {
      srcmatch: /(<<widget "featsPointsMenuButtons">>(?:(?!<<\/widget>>)[\s\S])*?<<switch )(_type|_name)(>>)/,
      to: '$1$2$3<<case `maplebirch.tool.patch.featBoosts.has($2) ? $2 : undefined`>><<= maplebirch.tool.patch.featBoosts.text($2, "upgrade")>>',
      expected: 1
    }
  ],
  Characteristics: [
    { src: '<<bodywriting>>', applyafter: '\n\n\t<<maplebirchCharaDescription>>' },
    { src: '<</silently>>\n\n\t\t\t<<characteristic-box _purityConfig>>', applybefore: '\t<<maplebirchDegreesBonusDisplay>>\n\t\t\t' },
    { src: '</div>\n\n\t\t<!--Common states for skills with grades-->', applybefore: '\t<<maplebirchDegreesBox>>\n\t\t' },
    { src: '<</silently>>\n\t\t\t<<characteristic-box _skulduggeryConfig>>', applybefore: '\t<<maplebirchSkillsBonusDisplay>>\n\t\t\t' },
    { src: '<<characteristic-box _housekeepingConfig>>', applyafter: '\n\n\t\t\t<<maplebirchSkillsBox>>' },
    { src: '<</silently>>\n\n\t\t\t<<characteristic-box _scienceConfig>>', applybefore: '\t<<maplebirchSubjectBoxBonusDisplay>>\n\t\t\t' },
    { src: '</div>\n\t\t<div class="characteristic-box-extras">', applybefore: '\t<<maplebirchSchoolSubjectsBox>>\n\t\t' },
    { src: '<<characteristic-text _schoolPerformanceConfig>>', applyafter: '\n\n\t\t\t<<maplebirchSchoolMarksText>>' },
    { src: '\t\t</div>\n\t</div>', applybefore: '\t\t\t<<maplebirchWeaponBox>>\n\t\t' }
  ],
  Social: [
    { src: 'T.importantNPCs = T.importantNpcOrder', applybefore: 'maplebirch.npc.social.config(T.npcConfig);\n\t\t\t\t' },
    { src: '<<relation-box-simple _policeBoxConfig>>', applybefore: '<<silently>><<maplebirchReputationModify>><</silently>>\n\t\t\t', expected: 1 },
    { src: '<<relation-box-wolves>>', applyafter: '\n\n\t\t<<maplebirchReputation>>' },
    { src: '<</silently>>\n\n\t\t\t<<relation-box-simple _sexFameBoxConfig>>', applybefore: '\t<<maplebirchFameModify>>\n\t\t\t' },
    { src: '<<relation-box-simple _overallFameBoxConfig>>', applyafter: '\n\n\t\t\t<<maplebirchFame>>' },
    { src: '\t</div>\n\t<br>', applybefore: '\t<<maplebirchStatusSocial>>\n\t' }
  ],
  'Widgets Settings': [
    { srcmatch: /\[(?:setup\.NPC_CN_NAME\()?_sortedNPCList\[\$_\w+\](?:\))?\]/, to: '[maplebirch.auto(_sortedNPCList[$_i])]' },
    { srcmatch: /<<run delete _npcList\["(?:象牙怨灵|Ivory Wraith)"\]>>/, to: '<<run delete _npcList[maplebirch.auto("Ivory Wraith")]>>' },
    { srcmatch: /(?:<<NPC_CN_NAME \$NPCName\[_npcId\]\.nam>>——<span style="text-transform: capitalize;"><<print[\s\S]*?>><\/span>|\$NPCName\[_npcId\]\.nam the <span style="text-transform: capitalize;">\$NPCName\[_npcId\]\.title<\/span>|<<NPC_CN_NAME \$NPCName\[_npcId\]\.nam>>——<span style="text-transform: capitalize;"><<print setup\.NPC_CN_TITLE\(\$NPCName\[_npcId\]\.title\)>><\/span>)/, to: '<<= maplebirch.auto($NPCName[_npcId].nam) + (lanSwitch(" the ","——"))>><span style="text-transform: capitalize;"><<= maplebirch.auto($NPCName[_npcId].title)>></span>' },
    { srcmatchgroup: /\[(?:setup\.NPC_CN_NAME\()?_sortedNPCList\[_sortedId](?:\))?\]/g, to: '[maplebirch.auto(_sortedNPCList[_sortedId])]' },
    { srcmatch: /<label>\s*<<radiobutton\s+"\$NPCName\[_npcId\]\.pronoun"\s+"m"\s+autocheck>>[\s\S]*?<\/label>/, applyafter: ' | <label><<radiobutton "$NPCName[_npcId].pronoun" "n" autocheck>><<= maplebirch.t("neutral").convert("title")>></label>' },
    { srcmatch: /(?:<<if \$debug>>\s*)?((\|\s*<label>\s*<<radio(?:var|button) "\$NPCName\[_npcId\]\.gender" ")h("[^\n]*?>>)[^<]*<\/label>)(?:<<\/if>>)?(?=\s*<\/span>)/, to: '$1 $2n$3<<= maplebirch.t("neither").convert("title")>></label>', expected: 1 },
    { src: '</span>\n\t\t\t<</if>>\n\t\t</div>', applyafter: '\n\t\t<div id="maplebirchNPCHairStyleOptions" class="settingsToggleItem"><<maplebirchNPCHairStyleOptions>></div>' },
  ],
  Widgets: [
    { src: 'T.getStatConfig = function(stat) {', applybefore: 'maplebirch.npc.social.defaults(statDefaults);\n\t\t\t' },
    { srcmatchgroup: /\t_npcData.nam|\t<<NPC_CN_NAME _npcData.nam>>/g, to: '\t<<= maplebirch.auto(_npcData.nam)>>' },
    { srcmatchgroup: /(?:<<print\s*_npcData\.title(?:\.replace\([^)]+\))+>>|<<print setup\.NPC_CN_TITLE\(_npcData\.title\)>>|The _npcData\.title)/g, to: '<<= (lanSwitch("The ","")) + maplebirch.auto(_npcData.title)>>' },
    { srcmatchgroup: /<<for _j to \$_statCount; _j lt 3; _j\+\+>>/g, to: '<<for _j to $_statCount; _j lt ($options.maplebirch?.relationcount ?? 4); _j++>>' },
    { srcmatch: /<<widget "defiance">>(?:(?!<<\/widget>>)[\s\S])*?^[\t ]*<<set _thedamage to [^\r\n]*>>[\t ]*$/m, applyafter: '\n\t\t<<set _thedamage to maplebirch.combat.companions.damage(_thedamage)>>', expected: 1 },
  ],
  'Widgets Effects Man': [
    { src: '<<if $leftaction is "lefthandholdkeep" and $rightaction is "righthandholdkeep">>', applybefore: '<<maplebirchCombatAction "leftaction" "rightaction">>\n\t\t' },
    { src: '<<if $feetaction is "grab">>', applybefore: '<<maplebirchCombatAction "feetaction">>\n\t\t' },
    { src: '<<if $mouthaction is "rest">>', applybefore: '<<maplebirchCombatAction "mouthaction">>\n\t\t' },
    { src: '<<if $vaginaaction is "penisthighs" and $NPCList[$vaginatarget].penis is "vaginaentrance">>', applybefore: '<<maplebirchCombatAction "vaginaaction">>\n\t\t' },
    { src: '<<if $anusaction is "rest">>', applybefore: '<<maplebirchCombatAction "anusaction">>\n\t\t' },
    { src: '<<if $thighaction is "rub">>', applybefore: '<<maplebirchCombatAction "thighaction">>\n\t\t' },
    { src: '<<if $penisaction is "rest">>', applybefore: '<<maplebirchCombatAction "penisaction">>\n\t\t' },
    { src: '<<if $chestaction is "rub">>', applybefore: '<<maplebirchCombatAction "chestaction">>\n\t\t' },
  ],
  'Widgets Actions Speak': [
    { src: '<<set _askValues to Object.values(_askActions)>>', applybefore: '<<run maplebirch.combat.actions.patchOptions(_askActions, "ask")>>\n\t\t', expected: 1 }
  ],
  'Widgets Abomination': [
    { src: '<<widget "effectsabomination">>\n\t<<effectsman>>', applyafter: '\n\t<<maplebirchCombatAction "Tentacle" "leftaction" "rightaction" "feetaction" "mouthaction" "penisaction" "vaginaaction" "anusaction" "chestaction">>', expected: 1 }
  ],
  Traits: [
    { src: '<div id="traitListsSearch">', applybefore: '<<run maplebirch.tool.patch.traits.inject(_traitLists)>>\n\t' }
  ],
  'Widgets Journal': [
    { srcmatch: /<<print\s*("It is "\s*\+\s*getFormattedDate\(Time\.date\)\s*\+\s*",\s*"\s*\+\s*Time\.year\s*\+\s*"\."|"今天是"\s*\+\s*Time\.year\s*\+\s*"年"\s*\+\s*getFormattedDate\(Time\.date\)\s*\+\s*"。"|ordinalSuffixOf\(Time\.monthDay\)\s*\+\s*"\s*"\s*\+\s*Time\.monthName\.slice\(0,3\)|Time\.month\s*\+\s*"月"\s*\+\s*ordinalSuffixOf\(Time\.monthDay\)\s*\+\s*"日")\s*>>/, to: '<<= maplebirch.dynamic.Time.updateTimeLanguage("JournalTime")>>' },
    { src: '<br>\n<</widget>>', applybefore: '<br><hr>\n\t<<maplebirchJournal>>\n' },
  ],
  'Widgets Mirror': [
    { srcmatch: /(<<widget ["']mirrorTransformation["']>>(?:(?!<<\/widget>>)[\s\S])*?)(<div class="settingsToggleItemWide no-numberify">)/, to: '$1\n\t<<maplebirchTransformationMirror>>\n$2', expected: 1 },
    { srcmatch: /!\[[^\]]+\]\.every\(\s*transform\s*=>\s*T\[transform\]\.(horns|tail|wings|ears)\s+is\s+"disabled"\s*\)/g, to: "maplebirch.char.transformation.part('$1')" },
    { src: '<<tficon $_icon>>', to: '<<= maplebirch.char.transformation.icon>>' },
  ],
  'Transformation Widgets': [
    { src: '$physicalTransform isnot 1', to: '($physicalTransform isnot 1 or maplebirch.char.transformation.coexist)', expected: 1 },
    { src: '<<set $chimera = Object.keys(_defaultChimeraConfig).reduce(', applybefore: '<<run Object.assign(_defaultChimeraConfig, maplebirch.char.transformation.chimeraDefaults)>>\n\t', expected: 1 },
  ],
  'Widgets NPCs': [
    { src: '<<if $genderknown.includes($npc[_iii])>>', to: '<<if $genderknown.contains($npc)>>' },
  ]
}

export { specialWidget, defaultData, locationPassage, widgetPassage };
