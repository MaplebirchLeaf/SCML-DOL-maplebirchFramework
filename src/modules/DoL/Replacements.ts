import { widgets } from '../../utils';
import TransformationMirror from '@/twee/TransformationMirror.twee?raw';
import NPCHairStyleOptions from '@/twee/NPCHairStyleOptions.twee?raw';
import Options from '@/twee/Options.twee?raw';
import Cheats from '@/twee/Cheats.twee?raw';
import CloudSave from '@/twee/CloudSave.twee?raw';

const specialWidget = widgets(CloudSave, TransformationMirror, NPCHairStyleOptions);

// prettier-ignore
const defaultData = {
  Init   : '<<run maplebirch.tool.zone.storyInit()>>',
  Header : '',
  Footer : '<div id="maplebirch-character-pet"></div><div id="maplebirch-npc-pet-first"></div><div id="maplebirch-npc-pet-second"></div><<maplebirchFrameworkVersions>>',
  Information : '<<maplebirchFrameworkInfo>>',
  Options: widgets(Options),
  Cheats: widgets(Cheats),
  NPCinit   : `<<run maplebirch.npc.vanillaInit(_nam)>>`,
  NPCinject : `<<run maplebirch.npc.vanillaInject(_nam, _npcno)>>`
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
  'Widgets Wardrobe': [
    { src: '<<set _eIndextemNames to []>>', applybefore: '<<run _equip.pushUnique(...maplebirch.tool.patch.clothes.slots)>>\n', expected: 1 },
  ],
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
      srcmatch: /(<<widget "featsPointsMenuButtons">>(?:(?!<<\/widget>>)[\s\S])*?<<switch )(_type)(>>)/,
      to: '$1$2$3<<case `maplebirch.tool.patch.featBoosts.has($2) ? $2 : undefined`>><<= maplebirch.tool.patch.featBoosts.text($2, "upgrade")>>',
      expected: 1
    }
  ],
  MuseumAntiques: [
    { src: '<</widget>>\n\n<<widget "museumPaintingText">>', applybefore: '\t<<run maplebirch.tool.patch.antiques.inject(_museumAntiqueText)>>\n', expected: 1 }
  ],
  'Widgets Museum': [
    { src: '<</widget>>\n\n<<widget "museumtalk">>', applybefore: '\t<<for _maplebirch_antique range Object.keys(maplebirch.tool.patch.antiques.data)>>\n\t\t<<if $museumAntiques.antiques[_maplebirch_antique] is "found">><<museumAntiqueStatus _maplebirch_antique "talk">><</if>>\n\t<</for>>\n', expected: 1 }
  ],
  'Widgets Tips': [
    { src: '<</widget>>\n\n<<widget "printTipsList">>', applybefore: '\t<<run maplebirch.tool.patch.tips.inject(setup.tipsList)>>\n', expected: 1 }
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
  overlayReplace: [
    { src: '</div>\n\t<<closeButton>>\n<</widget>>\n\n<<widget "titleSaves">>', applybefore: '\t<<lanButton "mods settings" "title">>\n\t\t\t<<toggleTab>>\n\t\t\t<<replace #customOverlayContent>><<maplebirchOptions>><</replace>>\n\t\t<</lanButton>>\n\t' },
    { src: '</div>\n\t<<closeButton>>\n<</widget>>\n\n<<widget "titleOptions">>', applybefore: '\t<<lanButton "mods cheats" "title">>\n\t\t\t<<toggleTab>>\n\t\t\t<<replace #cheatsShown>><<maplebirchCheats>><</replace>>\n\t\t\t<<run $("#customOverlayContent").scrollTop(0);>>\n\t\t<</lanButton>>\n\t' },
    { src: '</div>\n\t<<closeButton>>\n<</widget>>\n\n<<widget "titleFeats">>', applybefore: '\t<<lanButton "mods statistics" "title">>\n\t\t\t<<toggleTab>>\n\t\t\t<<replace #customOverlayContent>><<maplebirchStatistics>><</replace>>\n\t\t<</lanButton>>\n\t' },
    { src: '</div>\n\t<<closeButton>>\n<</widget>>\n\n<<widget "titleBlackjackHelp">>', applybefore: '\t<<lanButton "cloud save" "title">>\n\t\t\t<<toggleTab>>\n\t\t\t<<replace #customOverlayContent>><<maplebirchCloudSave>><</replace>>\n\t\t<</lanButton>>\n\t' }
  ],
  'Options Overlay': [
    { src: '<</widget>>\n\n<<widget "setFont">>', applybefore: '\t<<maplebirchInformation>>\n' }
  ],
  npcNamed: [
    { src: '<</widget>>\n\n<<widget "npcNamedUpdate">>', applybefore: '\t<<run maplebirch.npc.injectModNPCs()>>\n' }
  ],
  Social: [
    { src: 'T.importantNPCs = T.importantNpcOrder', applybefore: 'maplebirch.npc.vanillaNPCConfig(T.npcConfig);\n\t\t\t\t' },
    { src: '<<relation-box-simple _policeBoxConfig>>', applybefore: '<<silently>><<maplebirchReputationModify>><</silently>>\n\t\t\t', expected: 1 },
    { src: '<<relation-box-wolves>>', applyafter: '\n\n\t\t<<maplebirchReputation>>' },
    { src: '<</silently>>\n\n\t\t\t<<relation-box-simple _sexFameBoxConfig>>', applybefore: '\t<<maplebirchFameModify>>\n\t\t\t' },
    { src: '<<relation-box-simple _overallFameBoxConfig>>', applyafter: '\n\n\t\t\t<<maplebirchFame>>' },
    { src: '\t</div>\n\t<br>', applybefore: '\t<<maplebirchStatusSocial>>\n\t' }
  ],
  'Widgets Named Npcs': [
    { srcmatch: /\t\t\t<<NPC_CN_NAME _npc>>|\t\t\t_npc/, to: '\t\t<<if maplebirch.npc.data.has(_npc) && maplebirch.SugarCube.Macro.has(_npc+"relationshiptext")>>\n\t\t\t<<= maplebirch.auto(_npc)>><<= "<<"+_npc+"relationshiptext>>">>\n\t\t<<else>>\n\t\t\t<<= maplebirch.auto(_npc)>>' },
    { src: '<</if>>\n\t<</switch>>\n<</widget>>', to: '<</if>>\n\t\t<</if>>\n\t<</switch>>\n<</widget>>' },
    { src: '<</if>>\n<</widget>>\n\n<<widget "initNNPCClothes">>', applybefore: '\t<<maplebirchNPCinit _nam>>\n\t' },
    { src: '<</widget>>\n\n<<widget "npcrelationship">>', applybefore: '\t<<maplebirchNPCinject _nam _npcno>>\n' },
  ],
  'Widgets Settings': [
    { srcmatch: /\[(?:setup\.NPC_CN_NAME\()?_sortedNPCList\[\$_\w+\](?:\))?\]/, to: '[maplebirch.auto(_sortedNPCList[$_i])]' },
    { srcmatch: /<<run delete _npcList\["(?:象牙怨灵|Ivory Wraith)"\]>>/, to: '<<run delete _npcList[maplebirch.auto("Ivory Wraith")]>>' },
    { srcmatch: /(?:<<NPC_CN_NAME \$NPCName\[_npcId\]\.nam>>——<span style="text-transform: capitalize;"><<print[\s\S]*?>><\/span>|\$NPCName\[_npcId\]\.nam the <span style="text-transform: capitalize;">\$NPCName\[_npcId\]\.title<\/span>|<<NPC_CN_NAME \$NPCName\[_npcId\]\.nam>>——<span style="text-transform: capitalize;"><<print setup\.NPC_CN_TITLE\(\$NPCName\[_npcId\]\.title\)>><\/span>)/, to: '<<= maplebirch.auto($NPCName[_npcId].nam) + (lanSwitch(" the ","——"))>><span style="text-transform: capitalize;"><<= maplebirch.auto($NPCName[_npcId].title)>></span>' },
    { srcmatchgroup: /\[(?:setup\.NPC_CN_NAME\()?_sortedNPCList\[_sortedId](?:\))?\]/g, to: '[maplebirch.auto(_sortedNPCList[_sortedId])]' },
    { srcmatch: /<label>\s*<<radiobutton\s+"\$NPCName\[_npcId\]\.pronoun"\s+"m"\s+autocheck>>[\s\S]*?<\/label>/, applyafter: ' | <label><<radiobutton "$NPCName[_npcId].pronoun" "n" autocheck>><<= maplebirch.t("neutral").convert("title")>></label>' },
    { srcmatch: /<<if \$debug>>(\s*\|\s*<label>\s*<<radiovar "\$NPCName\[_npcId\]\.gender" "h">><<nnpcGenderSetByHand _npcId>><<\/radiovar>>[\s\S]*?<\/label>)<<\/if>>/, to: '$1 | <label><<radiovar "$NPCName[_npcId].gender" "n">><<nnpcGenderSetByHand _npcId>><</radiovar>><<= maplebirch.t("neither").convert("title")>></label>', expected: 1 },
    { src: '</span>\n\t\t\t<</if>>\n\t\t</div>', applyafter: '\n\t\t<div id="maplebirchNPCHairStyleOptions" class="settingsToggleItemWide"><<maplebirchNPCHairStyleOptions>></div>' },
  ],
  Widgets: [
    { src: 'T.getStatConfig = function(stat) {', applybefore: 'maplebirch.npc.applyStatDefaults(statDefaults);\n\t\t\t' },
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
    { src: '<<set _askValues to Object.values(_askActions)>>', applyafter: '\n\t\t<<set _askValues = Object.values(maplebirch.combat.CombatAction.patchOptions(_askActions, "ask"))>>' }
  ],
  'Widgets Struggle': [
    { src: '<<widget "struggle_effects">>', applyafter: '\n\t<<maplebirchCombatAction "Struggle" "leftaction" "rightaction" "feetaction" "mouthaction">>' }
  ],
  'Widgets Swarm Effects': [
    { src: '<<widget "swarmeffects">>', applyafter: '\n\t<<maplebirchCombatAction "Swarm" "leftaction" "rightaction" "feetaction">>' }
  ],
  'Widgets Vore Effects': [
    { src: '<<widget "voreeffects">>', applyafter: '\n\t<<maplebirchCombatAction "Vore" "leftaction" "rightaction">>' }
  ],
  'Machine Effects': [
    { src: '<<widget "machine_effects">>', applyafter: '\n\t<<maplebirchCombatAction "Machine" "leftaction" "rightaction" "feetaction">>' }
  ],
  'Widgets Tentacles': [
    { src: '<<widget "effectstentacles">>', applyafter: '\n\t<<maplebirchCombatAction "Tentacle" "leftaction" "rightaction" "feetaction" "mouthaction" "penisaction" "vaginaaction" "anusaction" "chestaction">>' }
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
