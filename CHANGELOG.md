##### (v.5.7.10更新日志):

- 修复部分图包在 DoLX 中使侧栏人物消失、进入战斗后立绘不再刷新的问题。匿名 NPC 和具名 NPC 均可正常裁切和翻转。
- 修复 DoLX 中 NPC 名称提示为空的问题。匿名 NPC 的提示沿用正文中的称呼。

**English**

- Fixed an issue with some image packs in DoLX that could blank the sidebar or freeze portraits during combat. Cropping and mirroring now work for both named and unnamed NPCs.
- Fixed empty NPC tooltips in DoLX. Unnamed NPCs now use their in-story descriptions.

##### (v.5.7.9更新日志):

- PC桌宠沿用PC模型的服装图层，修复 DoLX 围巾和手臂遮挡报错。同一帧内多次刷新桌宠时只绘制一次。
- 浏览器限制跨域图片读取时，NPC 立绘保留基础遮罩和镜像。修复切换立绘时沿用上一张图的裁剪范围的问题。

**English**

- Player pets now use the player model’s clothing layers, fixing scarf and arm rendering in DoLX. Multiple pet updates in a frame now trigger a single redraw.
- NPC portraits retain their basic mask and mirroring when the browser blocks pixel access. Switching portraits now updates the crop to match the current model.

##### (v.5.7.8更新日志):

- 音乐改为播放时加载，最多缓存三首曲目，减少大型音频包的内存占用。
- 修复立绘数量较多时无法导出外观设置的问题，限制侧栏立绘的缓存占用。

**English**

- Load music on demand and cache up to three tracks to limit memory use with large audio packs.
- Fix appearance exports with large portrait collections and limit sidebar portrait cache usage.

##### (v.5.7.7更新日志):

- 导入的立绘和脸型图片改为按需加载，减少启动时的内存占用。已导入的图片无需重新导入。

**English**

- Load imported portraits and face images on demand to reduce memory use at startup. Previously imported images still work.

##### (v.5.7.6更新日志):

- 修复 DoLX 载入未使用框架的存档后，无法打开「模组设置」的问题。
- 修复回退或前进到旧进度时缺少框架设置的问题。重置或恢复设置后，立绘立即刷新。
- 修复 DoLX 的 NPC 立绘缺少嘴型的问题。导入其他脸型或清除框架数据时，保留 DoLX 自带的仪态。

**English**

- Fix Mod Settings failing to open after loading a DoLX save made without the framework.
- Restore missing framework settings when going back or forward through history. Refresh portraits immediately after resetting or restoring settings.
- Fix missing mouths on NPC portraits in DoLX. Keep built-in DoLX demeanours when importing another face style or clearing framework data.

##### (v.5.7.5更新日志):

- 镜子里的「奇美拉」选项按转化分组。修复部分选项缺失、立绘未及时刷新的问题。
- 修正多对翅膀的隐藏判定。解除一种兽化时，保留其他形态赋予的特质。
- 修复部分画风下 NPC 全身立绘混入脸部特写的问题。两名 NPC 的侧栏立绘可分别水平翻转。
- 支持直接导入只含 `img/` 的立绘 ZIP。没有立绘时也能导出具名 NPC 目录模板。
- 补全「知识特质」标题的翻译，更新中英文制作指南与贡献指南。

**升级提示**：此前手动导入的脸型和仪态需要重新导入。随模组安装的图片不受影响。

**English**

- Group Chimera options by transformation in the mirror. Restore missing options and refresh the portrait when a selection changes.
- Fix how hidden wings are handled with multiple pairs. Removing one animal form now preserves traits granted by other forms.
- Fix parts of the face close-up appearing on full-body NPC portraits with some art packs. You can now mirror each sidebar NPC independently.
- Import portrait ZIPs containing only `img/`. Export a folder template for named NPCs even without any portraits installed.
- Add the missing translation for the Knowledge Traits heading and update the modding and contributing guides in both languages.

**Update note**: Reimport any face styles and demeanours you previously imported by hand. Images installed with mods are unaffected.

##### (v.5.7.4更新日志):

- 修复部分存档缺少脸红、泪水或发长数据时，无法打开具名 NPC 设置的问题。
- 修复发色渐变数值越界导致模组设置无法打开的问题。立绘与特写均改用百分比滑块。
- 优化普通 NPC 的服装配色、上下装和鞋履搭配，按季节选择替代衣物。具名 NPC 未匹配到衣柜模板时，改用已有立绘。

**English**

- Fix Named NPC Settings failing to open when a save lacks blush, tear or hair length values.
- Fix out-of-range hair gradients blocking Mod Settings. Both portrait and close-up gradients now use percentage sliders.
- Improve outfit and shoe coordination for ordinary NPCs and account for the season when choosing replacement clothing. Named NPCs fall back to existing portraits when no wardrobe template matches.

##### (v.5.7.3更新日志):

- 修复新建或覆盖套装时漏存副手等新增部位的物品，导致换装时无法还原的问题。
- 修复部分模组衣物未在商店显示、无效特性产生空图标的问题。读档时会清除失效的商店筛选条件。
- 修复读档时因其他套装失效而导致 NPC 重新换装的问题。

**English**

- Fix items in extra slots, such as the off-hand, being left out when creating or overwriting outfits.
- Fix missing modded clothing in shops and blank icons for undefined traits. Loading a save now clears invalid shop filters.
- Fix NPCs changing clothes on load when another outfit is no longer available.

##### (v.5.7.2更新日志):

- 侧栏和桌宠支持黑狼、巨鹰、夜魔及部分普通魔物的人形，沿用当前穿着。植物人（`plant`）不再默认使用玩家模型。

**English**

- Show the humanoid forms of Black Wolf, Great Hawk, Night Monster and some ordinary monsters in the sidebar and as floating pets, preserving their outfits. Plant people (`plant`) no longer use the player model by default.

##### (v.5.7.1更新日志):

- 优化 NPC 发型和服装的随机搭配，修复长发和部分衣物显示异常、普通 NPC 再次出场时外观变化的问题。

**English**

- Improve random NPC hairstyles and outfits, fix display issues with long hair and some clothing, and preserve the appearance of returning ordinary NPCs.

##### (v.5.7.0更新日志):

**玩家**

- 「清除框架本地数据」会一并清理当前进度的框架变量、本机设置和框架数据库。已有存档保持不变。返回原版前，请手动导出清理后的进度。
- 适配 DoL 0.5.14.x。修复开新档时部分模组选项缺失的问题。镜子只显示已达到转化等级要求且已启用的部位。
- 悬停或轻点人物称呼可查看资料。具名 NPC 可以单独设置脸型、仪态、肤色、发色、瞳色和妆容。普通 NPC 也能使用玩家模型。
- 外观设置支持导入和导出。导入脸型图片包（ZIP）后，玩家和 NPC 都能选用新增的脸型和仪态。
- 查询人物日程时只读取当前人物的安排。侧栏换装和衣柜操作使用新版原版接口。

**模组作者**

- 从 5.6.x 升级时，请先对照 [5.7 接口变更](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework/blob/main/docs/CN/guide/upgrade-5.7.md)。使用新版接口的模组请将框架依赖和 `modVersion` 都设为 `>=5.7.0`。
- 用 `:variable` 的宏名区分开局与读档，在 `:options` 中区分重置与恢复。状态、时间、天气事件分别由 `dynamic.State`、`dynamic.Time`、`dynamic.Weather` 管理。
- 人物资料直接读写 `C.npc[name]`。日程按声明顺序匹配，`schedule.current` 同时返回地点和活动。旧存档中模组自有字段的迁移由模组负责。
- 用 `tool.patch.location.add` 登记地点和住房，原版 `<<location>>` 处理区域与室内外。
- 用 `tool.patch.foodstuff` 登记商品和菜谱，`consume` 按库存扣除食材。玩家和 NPC 可通过 `char.colours` 共用色板。
- 普通人物可通过 `per:` 标识使用日程、记忆和关系。填写 `birth` 后，资料按游戏日期显示周岁。
- 用 `maplebirch.numpy` 处理多维数组、矩阵运算、统计和随机分布。
- 时间事件支持日期和周期条件。剧情、时间和天气事件的冷却，以及累计时间的余量随存档保存。
- 模块注册时可声明 `protected: true`，让模组的必需入口始终启用。其他模块仍可单独开关。
- 分离通用核心、DoL 适配和游戏类型声明。自定义构建可分别选用 CloudSave 和 CredentialVault。默认构建包含两项服务，加载加密模组需要 CredentialVault。

**English**

- **Clear local framework data** clears framework variables from the current game, local settings and the framework database. Existing saves stay intact. Export the current game manually before returning to vanilla.
- Updated for DoL 0.5.14.x. Restored missing mod options on new games. The mirror now shows only enabled parts whose transformation level requirements are met.
- Hover over or tap a character’s description to view their profile. Each named NPC has individual face, demeanour, skin, hair colour, eye colour and makeup settings. The player model also supports ordinary NPCs.
- Import and export appearance settings. Import a ZIP file of face images to add face styles and demeanours for both the player and NPCs.
- Schedule lookups now query one NPC at a time. Sidebar outfits and wardrobe actions use the updated game APIs.

**For mod authors**

- Review the [5.7 API changes](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework/blob/main/docs/EN/guide/upgrade-5.7.md) when upgrading from 5.6.x. Mods using these APIs should set both the framework dependency and `modVersion` to `>=5.7.0`.
- Check the macro name passed to `:variable` to distinguish a new game from a load. Use `:options` for reset and restore actions. Register events through `dynamic.State`, `dynamic.Time` and `dynamic.Weather`.
- Read and write named NPC data through `C.npc[name]`. Schedules match in declaration order, and `schedule.current` returns both location and activity. Mods handle migration of their own save fields.
- Add locations and housing with `tool.patch.location.add`. The native `<<location>>` macro handles areas and indoor status.
- Define shop items and recipes with `tool.patch.foodstuff` and spend ingredients with `consume`. Player and NPC settings share palettes through `char.colours`.
- Persistent NPCs can use schedules, memories and relationships through `per:` IDs. Set `birth` to show age in completed years.
- Use `maplebirch.numpy` for multidimensional arrays, matrix operations, statistics and random distributions.
- Time events support dates and recurring intervals. Saves retain event cooldowns and partial accumulated intervals.
- Register a required module with `protected: true` to keep it enabled while players control optional modules independently.
- The core, DoL adapter and game declarations are now separate. Custom builds can select CloudSave and CredentialVault independently. Both are enabled by default. Encrypted mods require CredentialVault.

##### (v.5.6.7更新日志):

- 修复红晕图层被列为脸部仪态的问题。重新打开 NPC 侧栏设置时，保留已选的脸部类型和仪态。

**English**

- Fix blush overlays appearing as face demeanours, and preserve face style and demeanour selections when reopening NPC sidebar settings.

##### (v.5.6.6更新日志):

- 优化了一些内容。

**English**

- Minor improvements.

##### (v.5.6.5更新日志):

- 新增服装目录、补丁、套装与扩展装备位的配置接口。扩展装备位接入原版衣柜、试穿和存读档。
- 整理食材与成就的注册，以及成就加成接入原版购买、退款和新周目的方式。
- 对应 DoL 0.5.13.8。

**English**

- Add configuration for clothing catalogues, patches, outfits, and additional equipment slots. Additional slots integrate with wardrobes, previews, and saved games.
- Streamline foodstuff and feat registration, and feat boost integration with purchases, refunds, and new games.
- Targets DoL 0.5.13.8.

##### (v.5.6.4更新日志):

- 修复 DoLX 中贝利等人解锁后仍未出现在恋人名单里的问题。原版和其他模组各自的解锁条件仍然生效。
- 从标题画面直接读档时，模组也能收到第一次读档通知。

**English**

- Fixed unlocked DoLX characters such as Bailey missing from the love interest list. Vanilla and mod-specific unlocks still apply.
- Mods now receive the first load notification when you open a save from the title screen.

##### (v.5.6.3更新日志):

- 发布对应 DoL 0.5.13.8 的框架包，跟进原版的雀斑图层、具名 NPC 和钓鱼接口。
- 保留原版及 DoLX 生成的发色滤镜和装备遮罩。普通立绘与特写的渐变位置不同时，先合成原版遮罩，再按各自的区域裁切。
- 支持模组定义成就、带连字符的弹窗标题宏，以及从框架设置复制诊断报告。
- 统一宏定义与包装的入口，补充具名 NPC 战斗对白和反应的回退分派。

**English**

- Target DoL 0.5.13.8 with updates for native freckles layers, named NPCs and fishing APIs.
- Preserve hair colour filters and equipment masks from vanilla and DoLX. When standing art and close-ups use different gradient stops, compose the native masks before clipping each view.
- Support mod-defined achievements, hyphenated overlay title macros and copying diagnostics from framework settings.
- Align macro definition and wrapping APIs, and add fallback dispatch for named NPC combat dialogue and reactions.

##### (v.5.6.2更新日志):

- 冻结场景与回放中的战斗保留同伴援助，继续沿用原版快照恢复现实属性，以及按回合去重和遭遇结束清理。

**English**

- Keep companion assistance available in frozen and replayed combat, retaining native snapshot restoration, once-per-turn settlement and encounter cleanup.

##### (v.5.6.1更新日志):

- 战斗同伴收束为自动协助，移除通用治疗菜单；角色专属主动动作使用现有 CombatAction 接口。
- 精简同伴内部状态，保留生命、眩晕、重复结算与存读档保护，以及原版遭遇结束时的清理。
- 补全中英文接口文档与配置示例，增加文档链接、表格及代码示例检查。

**English**

- Focus combat companions on automatic assistance and remove the generic treatment menu. Character-specific active actions use the existing CombatAction interface.
- Simplify companion state while retaining health, stun, settlement and save/load guards, with cleanup through native encounter endings.
- Expand bilingual API documentation and configuration examples, with checks for documentation links, tables and code examples.

##### (v.5.6.0更新日志):

- 新增战斗同伴接口，支持独立生命、眩晕、援助、治疗与提前退场，沿用原版动作和遭遇结束流程。
- 宏注册与包装支持 sugarcube、storyinit、storyready 三个时机，保留原版宏上下文并减少重复监听。
- 修复双语文本切换语言时丢失 widget 参数，以及从标题页读档后重复执行段落正文的问题。
- 重复接入时间处理器时保留原版函数，避免递归调用。
- 成就加成接入原版 V 币购买、退款与新周目结算，支持独立 JSON 或 YAML 配置。
- 修复无效 NPC 日程区间可能导致浏览器卡死的问题，并保留转化升级前已设置的部位外观。
- 整理中英文接口文档和配置示例，统一钓点配置名称为 locations。

**English**

- Add combat companions with independent health, stun, assistance, treatment and individual departure, using native actions and encounter cleanup.
- Support sugarcube, storyinit and storyready phases for macro definitions and wrappers while preserving native contexts and reducing repeated listeners.
- Preserve widget arguments when switching bilingual text and avoid executing passage content twice after loading a save from the title screen.
- Retain native time handlers across repeated installation to prevent recursive calls.
- Integrate feat boosts with native V-coin purchases, refunds and new-game application, with separate JSON or YAML configuration.
- Prevent invalid NPC schedule ranges from freezing the browser and preserve transformation part choices across level changes.
- Revise bilingual API documentation and configuration examples, using locations for fishing-location configuration.

##### (v.5.5.7更新日志):

- 修复反复切换语言后，链接和按钮文字不再更新的问题。
- 双语段落与下拉选择保留各自的临时变量，避免重绘时串用其它人物或选项的数据。
- 链接后区域放在完整选项与提示之后，避免场景图挤入选项行。

**English**

- Keep link and button labels updating after repeated language changes.
- Preserve local variables in bilingual passages and listboxes so redraws retain the correct character and selection.
- Place the after-link zone below complete options and hints, keeping scene artwork out of option rows.

##### (v.5.5.6更新日志):

- 保留自定义 NPC 的完整描述，初始化、旧存档转换与重新载入时不再丢失。
- 社交页按当前进度重新判断主要与特殊关系，修复动态条件被当作固定开启的问题。
- 在恢复旧存档衣物前注册默认套装，避免中性 NPC 的套装被误删后触发换装报错。
- 恢复仍有效的旧衣物时保留原有裸露状态，避免半裸或全裸的人物被重新标记为穿着整齐。
- 复核 NPC 索引、重复注入与存档加载顺序，保留原有人物关系和其它模组数据。

**English**

- Preserve custom NPC full descriptions during initialization, old-save conversion and reloads.
- Re-evaluate important and special relationships from current progress when opening the social page, instead of treating dynamic conditions as permanently enabled.
- Register default outfits before recovering saved clothing so neutral NPC outfits are not mistaken for missing sets and cause clothing-generation errors.
- Preserve exposure state when restoring valid saved outfits so partially or fully undressed NPCs are not incorrectly marked as clothed.
- Verify NPC indices, repeated injection and save-loading order while preserving existing relationships and other mods' data.

##### (v.5.5.5更新日志):

- 整理 NPC 初始化、模块加载与事件监听，合并重复流程，保留存档索引与原有事件顺序。
- 修复转化达到最高等级时尝试授予未注册成就的问题。
- 清理已停用的测试入口，统一源码检查、类型构建与打包验证流程。

**English**

- Simplify NPC initialization, module loading and event listeners while preserving saved indices and event order.
- Avoid trying to award an unregistered achievement when a transformation reaches its final level.
- Remove retired test entry points and align source checks, type builds and package verification.

##### (v.5.5.4更新日志):

- NPC 转化可单独设置点数上限，保留最高等级后的成长，并在读档时保留暂未加载模组的转化数据。
- 修复已注册食材在读档后缺少定义的问题，补全食谱数组并保留原有配方、库存与解锁记录。
- 补充 NPC 转化、衣物与食材的中英文文档，以及点数上限、解除恢复和重复初始化的回归验证。

**English**

- Allow NPC transformations to set an independent point cap, retaining growth beyond the final level and saved transformations belonging to temporarily unloaded mods.
- Restore missing registered food definitions after loading, fill recipe collections and preserve existing recipes, inventory and unlocks.
- Update bilingual NPC transformation, clothing and food documentation, with regression coverage for point caps, restoration and repeated initialization.

##### (v.5.5.3更新日志):

- 严格按存档人物记录生成 NPC 索引，保留缺项与重复记录的位置，避免名单错位导致初见和对话失效。
- 分开维护已保存的人物索引与注册目录，补建缺失 NPC 时保留已有人物的身份和关系进度。
- 修复旧存档带空格的 NPC 名称错误阻止正式人物初始化的问题。

**English**

- Build named NPC indices directly from saved records, preserving positions even when records are missing or duplicated so introductions and conversations address the correct character.
- Keep saved indices separate from the registration catalog and fill missing NPCs without changing existing identities or relationships.
- Fix whitespace-distinct saved NPC names incorrectly preventing canonical characters from being initialized.

##### (v.5.5.2更新日志):

- NPC 名单索引跟随存档中的人物记录，避免初遇初始化落到其它人物身上。
- 新增 NPC 初遇后读档只补缺失注册字段，保留已保存的头衔、外貌与关系进度。
- 模组设置识别已加载的整合包，在预初始化期间立即应用冲突模块的禁用结果。

**English**

- Keep named NPC indices aligned with saved records so first-meeting initialization selects the correct character.
- Fill missing registration fields after a custom NPC's first meeting without overwriting saved titles, appearance or relationship progress.
- Include loaded bundled mods in module settings and apply conflict exclusions during the current pre-initialization phase.

##### (v.5.5.1更新日志):

- 修复链接区域插入时将原版选项图标与链接拆开的问题，保留链接前的连续图标及空白。

**English**

- Keep leading option icons beside their links when inserting LinkZone content.

##### (v.5.5.0更新日志):

- 整理双语链接的跳转处理与全局类型声明，保留强制事件优先级和铁人模式行为。
- 统一音乐歌单初始化与按需加载的音轨筛选，环境音、音效和语音仍独立处理。

**English**

- Simplify bilingual link navigation and global declarations while preserving forced-event priority and Ironman behaviour.
- Share track selection between initial and on-demand music playlists, keeping ambience, effects and voices separate.

##### (v.5.4.15更新日志):

- 修复模组双语链接未优先跳转强制事件的问题，避免误执行原选项动作或覆盖事件跳转。
- 修复铁人模式下模组链接动作的状态写入，并保留跳转前的页面与侧栏滚动位置。

**English**

- Make forced events take priority when using bilingual mod links, preventing unintended option effects or lost event navigation.
- Restore Ironman-compatible mod link actions and preserve page and sidebar scroll positions during navigation.

##### (v.5.4.14更新日志):

- 修复自动生成人物描述在切换语言后仍保留旧语言的问题，保留自定义描述与人物原有属性。
- 修复衣物状态变化后人物描述未按实际尺寸显示的问题，并保留读档后的描述缓存。

**English**

- Refresh generated NPC descriptions when switching languages while preserving custom descriptions and character attributes.
- Keep generated descriptions consistent with actual sizes after clothing-state changes, including after loading a save.

##### (v.5.4.13更新日志):

- 修复开始页设置与 NPC 侧栏的初始化时序，补齐缺失默认值并保留已有设置。
- 增加 PC、NPC 桌宠共用的锁定开关，修复排队渲染读取过期设置的问题。
- 整理转化与兼容层的衔接，保留原版及其它模组拥有的数据。
- 为新增或覆盖的地点补齐天气默认值，避免雾效、雨效读取缺项。
- 自定义 NPC 状态名称随语言正确显示，保留模组对人物头衔的控制。

**English**

- Fix title-screen options and NPC sidebar initialization, filling missing defaults while retaining saved preferences.
- Add a shared lock option for PC and NPC pets, and prevent queued renders from using stale settings.
- Refine transformation and compatibility integration while preserving data owned by vanilla or other mods.
- Supply weather defaults for added or replaced locations, preventing missing-field errors in fog and rain effects.
- Translate custom NPC stat labels correctly while leaving character titles under the registering mod's control.

##### (v.5.4.12更新日志):

- 兼容层重构与增强：新增 New World、DoLX 全面兼容层，重构 DoLP 适配模块。
- 修复 New World 在新开档 Start2 页面渲染立绘时因转化属性未定义导致的 `wings_colour` 报错崩溃，自动补全 23 种新转化的属性包与滤镜默认色彩。
- Character 模块引入 `'before'` 生命周期钩子，实现核心模块与特定 Mod 的彻底解耦，在原版预处理前自动执行环境守卫。
- 整理优化测试体系：将兼容性测试细化拆分为 DoLP、DoLX、NewWorld 独立测试套件，全面清除类型断言与冗余判断。

**English**

- Compat Layer Refactoring & Expansion: Add full compatibility for New World and DoLX, refactor DoLP integration.
- Fix New World crash on fresh game Start2 passage caused by undefined transformation properties (`wings_colour`), automatically pre-populating property bags and default colors for all 23 transformations.
- Introduce `'before'` lifecycle hook in Character module, decoupling core logic from third-party mods while guarding host variables prior to model preprocessing.
- Test Suite Optimization: Modularize compat tests into dedicated suites for DoLP, DoLX, and NewWorld, eliminating loose type assertions.

##### (v.5.4.11更新日志):

- 在 storyready 阶段补齐框架与模组选项，修复开始页滑块默认值未定义、无法读取 character 配置的报错，保留已有设置。

**English**

- Fill framework and mod option defaults on storyready. Fix undefined slider defaults and missing character settings on the title screen while retaining existing preferences.

##### (v.5.4.10更新日志):

- 增加可供模组启用的动物转化共存条件，让原版与自定义动物转化共同成长，并停止相互抑制与自然衰退。
- 共存效果仍遵守各自的成长门槛，未启用时保留原版规则。

**English**

- Add opt-in animal transformation coexistence for native and registered forms, with concurrent growth and protection from mutual suppression and natural decay.
- Preserve individual growth requirements and the default rules when coexistence is inactive.

##### (v.5.4.9更新日志):

- 支持地点与天气环境音分层、独立音效通道，音量和播放开关分别管理。
- lanLink 与 lanButton 支持解析标签中的显示宏，切换语言时保留原人物上下文，点击内容仍在点击时执行。
- 框架在初始化、读档和历史回溯时补齐缺失选项，保留玩家已有设置。
- 修复 Header 空回调引起的未定义输出，补齐中英文原版的三组宏名差异。
- 头发特写图层继承原模型配置，并保留其它模组注册的原版转化状态。

**English**

- Add layered location and weather ambience with a separate effects channel and independent controls.
- Parse display macros in lanLink and lanButton labels while retaining the original character context across language changes and keeping click handlers deferred.
- Fill missing options before initialization, loaded scenes and historical moments without replacing player settings.
- Fix undefined output from void Header callbacks and bridge three native widget naming differences between English and Chinese.
- Inherit native hair layer settings for close-ups and preserve native transformation state registered by other mods.

##### (v.5.4.8更新日志):

- 修正社交栏状态格数的少一格问题，设置明确为最少预留格数，已有状态超过设置时仍全部显示。
- 修复多行状态格的边框，移除每次点击按钮时无效的延迟样式刷新。
- 整理中文文档与注释中的标点。

**English**

- Fix social stat padding reserving one fewer slot than configured. Clarify that the setting reserves a minimum and never hides additional existing stats.
- Correct borders across multiple stat rows and remove redundant delayed style updates on button clicks.
- Clean up punctuation in Chinese documentation and comments.

##### (v.5.4.7更新日志):

- 修复 PC 桌宠头发不显示：遮罩扩展按图层属性合并，保留原始图片来源、显示条件、染色与动画配置。
- 补充三个头发图层的回归检查，验证遮罩覆盖不会修改原始图层。

**English**

- Fix missing PC pet hair by merging mask overrides into each layer while preserving native image sources, visibility, filters and animation.
- Add regression coverage for all three hair layers and verify that mask overrides leave the original layer unchanged.

##### (v.5.4.6更新日志):

- 修复 NPC 头发、转化、头饰和污渍的复合遮罩，侧栏裁切可与帽子、手持物、怪兽服及局部遮罩同时生效。
- PC 立绘与特写保留各自的发色渐变，戴帽、撑伞时不再取消特写分区，补齐后发和桌宠的多遮罩处理。
- PC 桌宠支持显式指定的角色预处理器，主模型处理器和分区图层仍按各自目标运行。
- 补充遮罩与桌宠回归检查，并用原版渲染器验证两帧裁切结果。

**English**

- Combine NPC hair, transformation, headwear and fluid masks with sidebar clipping, retaining hats, handheld items, costumes and local masks together.
- Keep separate hair gradients for the PC model and close-up while wearing hats or holding umbrellas. Cover back hair and pet mask combinations as well.
- Run explicitly targeted character processors for the PC pet while retaining model-specific processor and layer selection.
- Add mask and pet regression coverage and verify both sprite frames with the native renderer.

##### (v.5.4.5更新日志):

- 修复环境音的 Blob 加载被原版内容安全策略（CSP）拦截、反复报错且无法播放的问题，改为读取音频包后在内存中解码。
- 保留环境音循环、渐变、音量、恢复和场景切换，无需修改游戏 CSP。
- 补充无 Blob 请求的回归检查，并使用实际发行代码在原版 CSP 下验证雨声与雷雨。

**English**

- Fix ambience failing to load under the game's Content Security Policy (CSP). Decode audio pack bytes in memory instead of requesting Blob URLs.
- Retain looping, fades, volume, recovery and scene transitions without changing the game's CSP.
- Add regression coverage without Blob requests and verify rain and thunderstorms using emitted release code under the original CSP.

##### (v.5.4.4更新日志):

- 修复环境音被浏览器拦截或意外中断后无法恢复的问题，解锁后重试当前音轨。
- 等待音频解锁时复用同一播放请求，避免连续翻页叠播或积压音量渐变，切换场景、关闭后不再恢复旧音轨。
- 补充同曲恢复、浏览器解锁、音量调整和场景切换的回归检查。

**English**

- Recover the current ambience after browser playback restrictions or an unexpected interruption.
- Reuse a pending playback request while waiting for audio unlock, preventing duplicate loops and queued fades during repeated page changes. Do not revive old tracks after a scene change or stop.
- Add regression coverage for loop recovery, audio unlock, volume changes and scene transitions.

##### (v.5.4.3更新日志):

- 扩展 AI Repair 的多目标方案：源码支持替换、插入与删除，变量支持 `set / delete / rename / copy / merge / fill`。从错误日志和相关当前源码的明确静态路径自动发现诊断相关存档字段，取消作者路径、schema 与所属模组登记门槛，不区分游戏原版与模组变量，服务层通过宿主读取实际值，不绑定 DoL 变量名。
- 新增受限 AST 源码修复，唯一定位表达式、语句与代码块，只修改原始源码的局部区间并重新解析。Twee 仅处理内嵌 JS，保留未修改区域格式，拒绝歧义、无效语法、动态执行与网络加载等禁止操作。
- 支持 TweeReplacer 正文表达式迁移，修正旧条件与赋值右侧，同时保留继承源码、剧情文本与状态对象，回放时重新核对临时变量初始化。
- 复用指纹、目标绑定、Overlay、回滚与修复记忆流程，多目标方案先完整校验再应用，重载后复测并手动确认。已保存方案无需再次请求 AI，目标或权限变化后停用，不修改原始 ZIP 或已安装模组包。
- 分析等待延长至 15 分钟，支持取消，区分上下文超限、输出截断与响应错误，并保留一次受限纠错反馈。API 与存储失败不影响框架正常加载。
- 补齐中英文 README 的 AI 修复说明，整理测试目录并让 CI 运行全量测试，覆盖 AST 定位、危险代码拒绝、内嵌 JS、多目标回滚与记忆重放。
- 音乐新增独立的模组音量倍率，保留总音量和静音控制，环境音重新选择当前曲目时取消旧加载请求，避免延迟音轨覆盖新场景。
- NPC 尺寸描述超出描述表时保留原有身体数据，侧栏结合遭遇性奋值与角色欲望选择状态图层。
- 空白或仅含注释的 LinkZone 不再产生空区域，实际文本与元素仍正常显示。

**English**

- Extend AI Repair proposals across multiple source targets and state repairs. Source operations support replacement, insertion and deletion; state operations support `set / delete / rename / copy / merge / fill`. Automatically discover diagnosis-related save fields from explicit static paths in error logs and related current source, removing author path, schema and ownership registration requirements without distinguishing game and mod variables. Actual values come from the host rather than DoL-specific variable names.
- Add constrained AST repair with unique expression, statement and block selection, local source edits and reparsing. Twee support is limited to embedded JS, preserving untouched formatting. Reject ambiguous targets, invalid syntax, dynamic execution, network loading and other prohibited operations.
- Support TweeReplacer body expression migrations for obsolete conditions and assignment RHS values, retaining inherited source, narrative and state shape, with initialization checks during replay.
- Reuse fingerprints, target bindings, Overlays, rollback and repair memories. Validate every target before application, then reload, retest and confirm. Replay saved proposals without calling AI; changed targets or permissions disable old repairs. Original ZIPs and installed mod packages remain unchanged.
- Increase analysis timeout to 15 minutes and support cancellation. Distinguish context limits, truncated output and invalid responses, retaining one constrained correction attempt. API and storage failures do not block normal framework loading.
- Add bilingual README guidance, organize test suites and run all tests in CI. Cover AST selection, prohibited code, embedded JS, multi-target rollback and memory replay.
- Add per-mod music volume while preserving master volume and mute. Cancel stale ambience loads when the current loop is selected again, preventing delayed audio from replacing the latest scene.
- Preserve NPC anatomy when a size exceeds the description table. Include encounter arousal and NPC lust when selecting sidebar state layers.
- Hide empty or comment-only LinkZones while retaining real text and elements.

##### (v.5.4.2更新日志):

- 修复玩家变量尚未初始化时的时间启动异常：非负或尚未确定的时间戳沿用原版 `fromTimestamp`，仅负时间戳进入框架的扩展日期处理。
- 补充 Start 建立玩家变量之前与之后的时间初始化回归检查，保留公元前日期支持。

**English**

- Preserve native `fromTimestamp` handling for nonnegative or not-yet-initialized timestamps during startup. Only negative timestamps use the extended date handling.
- Add time initialization coverage before and after Start creates player variables, while retaining BCE date support.

##### (v.5.4.1更新日志):

- 修复游戏启动时尚无当前段落，却执行了限定段落的状态事件。段落包含、排除和正则条件现在均等待有效段落，未限定段落的初始化事件保持可用。
- PC 桌宠保留原版手持道具及其前后、配色图层，恢复钓到的鱼、正在使用的鱼竿和其它手持道具。
- 补充 gate、append 的启动与正常进页检查，以及原版道具图层检查。

**English**

- Skip passage-scoped state events until a current passage exists, including inclusion, exclusion and regular-expression filters. Unscoped initialization events remain available.
- Preserve native carried prop layers, accessories and underarm splits in the PC pet, restoring caught fish, active fishing rods and other carried props.
- Add startup and normal-passage checks for gates and appends, plus native prop layer coverage.

##### (v.5.4.0更新日志):

- 新增可选的 AI 修复服务，使用用户配置的服务分析补丁失败，提供受限修复方案、审核与验证，保留修复记录。
- 修复方案支持基于当前源码证据调整补丁锚点与路径，覆盖 ReplacePatcher 与 TweeReplacer 绑定，应用及重放时重新核对实际源码，避免使用过期证据。
- 收束段落包装逻辑，统一转化镜子的接入方式，保留原版时间样式与其它模组已应用的修改。
- 修复 NPC 无效状态值与桌面宠物初始化期间的图层读取问题。
- 补充修复绑定、路径更名、补丁上下文、重放与生命周期回归检查。

**English**

- Add an optional AI repair service using user-configured providers to investigate patch failures, propose constrained repairs, support review and verification, and retain repair records.
- Support patch anchor and path corrections grounded in current source evidence, including ReplacePatcher and TweeReplacer bindings. Recheck live sources when applying or replaying repairs to avoid stale evidence.
- Share passage wrapping and align transformation mirror integration while preserving native time styling and changes already applied by other mods.
- Fix invalid NPC stats and layer access during desktop pet initialization.
- Add regression coverage for repair bindings, path renames, patch context, replay and lifecycle handling.

##### (v.5.2.3更新日志):

- 云存档删除操作增加确认步骤，显示待删除槽位与存档日期，避免直接删除远端存档。
- 取消删除会恢复原列表并将焦点返回删除按钮，确认后才执行原有远端删除流程。
- 远端列表沿用原版存档布局：独立的 gold 名称、右侧单行描述和下方小号 teal 日期，删除确认保留完整摘要与存档、上传时间。
- 移动端下载、删除按钮在存档行内竖直居中，删除确认使用独立按钮布局，避免原版固定左边距导致偏移与溢出。
- Worker 将列表摘要保存在 R2 对象元数据中，列出槽位时无需下载完整存档，并补齐分页。更新 Worker 后重新上传旧槽位可补齐摘要。
- 同步中英文文案、部署说明与云存档回归检查。

**English**

- Ask for confirmation before deleting a cloud save, showing the selected slot and save date.
- Cancel restores the original list and returns focus to the Delete button. The existing remote deletion runs only after confirmation.
- Follow the native save layout with a separate gold name, a single-line description and a small teal date below. Keep the full summary and both saved and uploaded dates in deletion confirmation.
- Vertically center Download and Delete within each mobile save row and contain confirmation buttons in their own layout, avoiding the native fixed left margin and overflow.
- Store listing summaries in R2 object metadata and handle pagination without downloading full saves. Redeploy the Worker and re-upload older slots to populate their summaries.
- Update Chinese and English labels, deployment documentation and cloud save regression checks.

##### (v.5.2.2更新日志):

- 修复动态名称特质的替换匹配，保留原版条目位置与其它模组的特质。隐藏特质的名称函数不再提前执行，避免尚未初始化的数据引发报错。
- 修复仅修改角色图层显示条件时覆盖原版图片来源函数的问题，保留原版路径计算、接收对象与副作用。
- 修复 DoLP 转化增长处理器及衰退、抑制条件未合并到框架的问题，恢复兔、熊与水龙等转化的增长和衰退。
- 修复触手挣扎战斗中单选按钮表覆盖独立手部动作的问题，保留拉扯等动作。完整列表和被模组移除的动作继续按有效选项恢复默认值。
- 修复自定义 NPC 态度文本未使用的问题，社交卡片现在正确检查 NPC 注册表并调用对应文本宏。
- 时间事件 `onBefore` 修改的 `data.passed` 现在会应用到本次时间推进。原版日程、天气结算与后续事件使用同一耗时，零秒有效，无效值保留原始耗时。
- 补充角色图层、战斗动作、转化、特质和时间推进的回归检查，同步更新中英文接口文档。

**English**

- Fix replacement matching for traits with dynamic names while preserving native positions and other mods' traits. Hidden name functions are no longer evaluated before their data is ready.
- Preserve the native image source function, receiver and side effects when a character layer registration changes only its visibility condition.
- Fix merging of DoLP transformation growth handlers, decay conditions and suppression conditions, restoring growth and decay for rabbit, bear, water dragon and other supported transformations.
- Preserve separately rendered hand actions, including pulling, in tentacle struggle radio controls. Complete lists and actions removed by mods still restore a valid default.
- Fix custom NPC attitude text lookup so social cards check the NPC registry and call the registered text macro.
- Apply changes to `data.passed` made by `onBefore` time events. Native schedules, weather settlement and subsequent events use the same duration. Zero is valid, while invalid values retain the original duration.
- Add regression coverage for character layers, combat actions, transformations, traits and time advancement, and update the Chinese and English API documentation.

##### (v.5.2.1更新日志):

- 转化镜子补丁从五处收束为三处，模组融合选项直接读取框架配置，移除对原版镜子临时变量和融合条件的依赖。
- 限定转化镜子的接入位置，避免 X-Change 中重复插入模组选项。核对原版、DoLP 与 X-Change 的源码匹配。
- 模组转化卡片沿用原版半宽布局，转化与融合选项放在图层调整之前。

##### (v.5.2.0更新日志):

- 多语言宏 `lanLink`、`lanButton` 与静态 `lanListbox` 的文本数组改为 `[EN, CN]`，按当前语言直接选择，空文本回退到另一项。旧的分段数组写法已移除，需要改为两项完整文本。省略静态选项值时使用英文标签作为稳定值。
- `npc.add()` 支持合并同名 NPC 的显式数据与配置，修复重复注册报错和原版 NPC 修改被跳过的问题。保留未指定的存档字段，避免刷新时反复重置数据。
- NPC 自定义属性在构建社交卡片时读取当前角色的数值、名称、图标、颜色与条件回调，沿用原版资格检查和正值显示规则。衣装恢复统一接入 NPC 注入阶段，移除重复的变量事件回调。
- `CustomLinkZone` 支持负数索引，`-1` 为最后一个原有可见链接，`-2` 为倒数第二个。新插入的链接不参与计数，内容仍插在目标链接之前。
- 特质配置新增 `replace`，支持通过名称或正则表达式替换原版条目，减少修改特质所需的源码补丁。
- 框架保留时，卸载或停用模组会暂存缺失定义的古董状态与提示，清理失效引用并同步博物馆计数，重新加载定义后恢复。NPC 缺失衣装集合时调用原版逻辑恢复，保留仍有效的衣装。
- 畸变战斗接入触手类自定义动作处理。侧栏菜单补丁改用原版功能入口定位，适应不同缩进与布局，镜子不再重复修改已适用或不存在的面部变体判断。
- 释放已消费的补丁与宏初始化数据，天气初始化异常时保留尚未处理的条目，移除无用的面部图片路径缓存。同步更新中英文接口文档与相关回归检查。

##### (v.5.1.3更新日志):

- 统一侧栏、作弊页与转化镜子的自定义转化图标渲染。转化条目的 icon getter 支持 UI 图片路径和分层图标内容，使毛发染色与固定色饰物可按原版方式组合。

##### (v.5.1.2更新日志):

- DoLP 具名 NPC 立绘的显示判断改为读取框架 NPC 侧边栏开关，不再依赖可被桌宠渲染改写的 `nnpc.show`。关闭框架 NPC 侧边栏时，DoLP 立绘继续按原有特效及 `show_nnpc` 条件显示。

##### (v.5.1.1更新日志):

- 修复加密模组解密后动态注册模块时错过 `:indexedDB` 事件、导致模组存储缺失的问题。晚加载的模块现在也能注册 IndexedDB 存储，读取会等待结构升级完成。
- 数据库缺少已注册的存储或索引时，通过提高 IndexedDB 版本补建，保留已有设置和模组数据，打开比框架声明版本更高的数据库时不再直接清空。此项修正也适用于 DoL 0.5.11.9 分支。

##### (v.5.1.0更新日志):

- 多语言宏 `lanLink`、`lanButton` 与静态 `lanListbox` 选项支持分段文本数组，各段独立翻译，切换语言时重新组合，中文直接连接、英文以空格连接。
- 战斗动作的 `order` 改为相对原版动作列表的插入位置：非负数从开头计，负数从末尾计，默认 `-4` 位于原版倒数四项之前。原先依赖模组动作统一附在列表末尾的配置需检查顺序。修正默认动作在模组扩展动作列表后被覆盖或落到无效动作的问题。
- 模组加载阶段的一次性接入改用 `once`，避免重复触发图片筛选、补丁准备、时间脚本补丁及面部素材预载。
- 构建流程迁移到 Rslib，文本资源显式以 `?raw` 导入，类型声明随构建产物完整生成，并从 `dist/` 打包与发布。移除旧 Rspack、Rolldown 和开发服务器脚本，更新发布工作流及归档内容。

##### (v.5.0.4更新日志):

- 修复托管宏过早占用原版 widget 名称的问题：新增宏在 `:sugarcube` 注册，替换原版宏等到 `:storyready`，同时修复宏服务被冻结后无法更新就绪状态、导致事件回调失败和宏未注册的问题，并补充冻结实例的回归测试。

##### (v.5.0.2更新日志):

- 修复 IndexedDB 遇到更高数据库版本，或同版本数据库缺少已注册存储、索引时无法正常初始化的问题，按当前框架版本清空并重建数据库。**这一恢复过程会清除原数据库中的设置和模组数据。**
- 修复 DoLP 的变量初始化顺序、战斗 Ask 选项及若干双版本补丁定位。
- 移除未实际接入 SugarCube 解析过程的 `wikify` 回调接口，古董和小贴士改为有效的源码补丁，默认打包仅生成模组 ZIP，modpack 仍可按需单独生成。
- `maplebirch.tool.define/defineS` 自动等待 SugarCube 注册宏，并在故事就绪时恢复被覆盖的定义，普通宏无需模组自行监听 `:sugarcube`。补充模组列表兼容入口和相关回归测试。

##### (v.5.0.1更新日志):

- 修正全局诊断与注册表的清理边界：`Diagnostics.reset()` 清空全局诊断，`Catalog.clear()` 只清空本表，模块、钩子和补丁错误继续汇入统一诊断。
- 时间跳转与天气刷新解耦，刷新失败时恢复原日期和天气关键点。角色处理器只在匹配目标时检查变量，避免无关模型渲染触发额外检查。
- 钩子和生命周期统一使用 `execute()`，同步阶段拒绝异步回调并记录错误。公开 `window` 工具保持不可直接赋值，但允许通过属性描述符重新配置。
- **直接使用 infra 的模组需迁移**：`Diagnostics.clear()` 改为 `reset()`，`Hooks.execute()` 现同步返回结果，异步单个钩子使用 `call()`。
- `Diagnostics` 不再代理 ModLoader 的 `mod()` 与 `checkDependencies()`，依赖判断由模组加载器负责，`conflicts` 快照仍可查询和导出。

##### (v.5.0.0更新日志):

- 重构框架基础设施：`infra` 统一日志、诊断、注册、钩子、生命周期和事件行为，`services` 负责具体服务，SugarCube、ModLoader 与 DoL 宿主访问集中到 `host`。通用 Patch 与 DoL 专属补丁分离。
- **模组作者需要检查旧接口**：Core 不再直接暴露整套 `idb`、`lang`、`logger` 等服务对象，旧 `ModuleSystem`、`LanguageManager` 等类名与部分路径已移除。优先使用 `maplebirch.on/once/off/after/trigger`、`t/auto`、`define/with`、`register/get` 和 `log`，高级配置再访问 `maplebirch.services`、`maplebirch.infra` 或 `maplebirch.host`。
- 翻译服务改为 `Translator`，单个语言可按顺序导入多个文件，内置 CN/EN 文本按功能拆分。模块注册统一附带全局诊断日志，状态初始化不再通过生成的 State 宏间接触发。
- 旧版框架遇到更高版本的现有 IndexedDB 时，按数据库当前版本重新打开并校验必需存储和索引，不降级或清空数据，结构不兼容时仍明确报错。
- 补齐基础类与服务测试、NPC 怀孕等模组开发文档，类型包与模组 ZIP 收录项目双重许可证，自动校验第三方 notice 与归档内容、可重复性。

##### (v.4.4.1更新日志):

- 修正 NPC 在战斗中脱除下装后仍显示鞋子的问题。
- 修正战斗选项未提供有效战斗类型时未统一回退到 `Default` 的问题。
- 收紧 NPC 衣柜与侧边栏人模配置类型，忽略并报告无效图层，缓存衣柜和特质的字符串条件，避免渲染期间重复编译。

##### (v.4.4.0更新日志):

- `maplebirch.tool.patch` 改为注册制，扩展 API 按名称挂载到 `patch`，并支持初始化处理和 widget 执行前后钩子，缺少对应原版数据时静默跳过，古董与小贴士改用 widget 钩子接入，减少对原版源码的匹配替换。
- 新增原版 0.5.12.13 钓鱼扩展，可注册鱼类、食物鱼饵并调整现有钓点权重，继续使用原版抽取、小游戏、库存和捕获记录，`boot.json` 支持内联配置及 JSON/YAML 文件。
- `maplebirch.addon.wikify()` 新增 passage、widget 与 Wikifier 的执行前后钩子，新增资源查询与加载、依赖检查、冲突信息和补丁执行报告接口。
- HTML 工具支持向当前渲染片段追加内容并传递上下文，链接操作区分修改显示文字与替换整个链接，保留链接目标和事件时使用 `renameLink()`。
- NPC 转化配置改为按角色隔离，注册写法调整为 `Transformation.add(npcName, type, config)`，不同 NPC 可使用相同的转化 ID，`boot.json` 的 `Transformation` 同步改为按 NPC 名称分组。
- 新增 NPC 怀孕接口，可注册原版可怀孕内容、配置月经周期与生育状态、查询受孕风险和孕期进度，并在自定义剧情中调用原版受孕判定，妊娠记录、子女、每日推进和生产仍由原版处理。

##### (v.4.3.6更新日志):

- 云存档支持 `0–200` 槽位，自动识别已有存档并显示名称与保存时间，优先选中最新手动存档，`0` 为自动存档。
- 云存档新增“记住令牌”选项，修复面板初始化时机，仅在勾选后将令牌保存在当前浏览器，请勿在共用设备上启用。
- 完善云存档数据校验，增加 15 秒请求超时和重复操作保护，精简状态提示，优化移动端布局。服务地址须使用 HTTPS。
- 新增游戏小贴士注册接口 `maplebirch.tool.patch.addTips()`，支持通过 `boot.json` 或外部配置追加原版与自定义分类提示。
- 新增 `<<transform-hint "翻译键" "颜色类">>`，在选项旁显示转化名称，不增加进度，隐藏数值时不显示。
- NPC 主体头发与刘海长度可独立调整，分别使用 `hair_sides_length`、`hair_fringe_length`，旧 `hairlength` 不再使用，也不会自动转换，相关模组需更新配置。
- NPC 体液改为按部位保存 `[goo, semen]`，支持分类操作与合计读取，旧数字自动迁入 `[旧值, 0]`。直接读取部位数值的代码需改用数组下标或 `combined()`，增减接口省略类型时默认操作 `semen`，新增数据部位不附带新素材。
- 修正 NPC 战斗脱衣判定，避免误脱袜子与鞋，修复滴液遮罩在重复渲染后丢失偏移、导致动画异常间歇的问题。第二 NPC 模型默认关闭，已有设置不变。
- NPC 桌宠支持 NPC 图像与 PC 模型两种模式。
- 修复湖中遗迹血月积雪背景的配置错误，消除 `lake-ruin/[object Object]` 图片路径警告。

感谢 [@JohnLiao501](https://github.com/JohnLiao501) 通过 [PR #13](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework/pull/13) 贡献记住令牌与面板初始化修复，并通过 [PR #14](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchFramework/pull/14) 贡献存档槽位智能选择。

##### (v.4.3.5更新日志):

- **NPC 桌宠**：NPC 侧边栏的一、二模型可作为独立可拖拽桌宠显示，两个桌宠分别保存位置，并可与玩家桌宠同时启用。玩家与 NPC 桌宠共用浮动容器基类，缩放、遮罩与刷新行为保持一致。
- **NPC 衣柜分层工具**：新增条件基础层 `wardrobe.layer()`、模板合并 `wardrobe.put()` 与安全脱衣 `wardrobe.strip()`，脱衣会恢复裸体占位槽，避免渲染器读取空槽位。
- **NPC 衣柜规则扩展**：`wardrobe.wear()` 支持服装权重随机、穿着延留以及 `dry`、`damp`、`wet`、`soaked` 整套湿度，`wardrobe.wet()` 可按场景覆盖当前湿度，并兼容原有条件参数写法。
- **DoLP 具名 NPC 兼容**：在 DoLP `StoryInit` 创建 `C.npc` 后立即替换依赖未加载 `V.NPCNameList.indexOf()` 的旧 getter，并在变量阶段持续校验，修复 NPC 日程、基层服装和动态服装连续报错。
- **NPC 兜帽遮罩**：修正侧发、刘海和长发背层的头部遮罩组合，兜帽后方头发会被服装遮罩正确挡住，同时保留刘海专用遮罩。
- **NPC 图层容错**：仅在图层实际显示时求取图片路径，并补齐 NPC 桌宠独立模型的图层注册，修复隐藏图层或空模型反复报告缺少 `src`、`z` 的问题，同时补足部分胸部衣物图层的图片判定。
- **设置界面整理**：NPC 桌宠设置接入即时刷新，统一重置链接样式，并将第二 NPC 模型设置移至相关选项附近。

##### (v.4.3.4更新日志):

- **NPC 衣柜模板接口**：新增 `wardrobe.get()`、`set()` 与 `has()`，模板读写统一克隆隔离，`wardrobe.wear()` 的地点参数支持字符串数组，便于同一套服装注册到多个地点。
- **附近 NPC 模型选择**：PC 模型模式新增第一、第二 NPC 选择框，可从当前附近的具名 NPC 中指定两个模型，重复选择时保留最后一次选择，并将另一个选择框恢复为自动。
- **克隆实现统一**：NPC 衣柜与侧边栏颜色滤镜改用框架 `clone()` 工具，避免依赖运行环境的 `structuredClone()`。

##### (v.4.3.3更新日志):

- **NPC 侧边栏双人模型**：PC 模型模式可选择同时展示最近两名 NPC，旧 NPC 相对最新 NPC 降低 300 图层，支持单独开关以及调节相对水平/垂直错位，两名 NPC 共享侧边栏设置与日晒滤镜，发色和瞳色滤镜独立。
- **NPC 侧边栏设置优化**：完善双人模式说明，并区分模型整体偏移与旧 NPC 相对间距。
- **NPC 衣柜基础层**：新增 `wardrobe.base()`，可在地点服装合并前为指定 NPC 设置基础服装，地点服装仍可覆盖同名部位，`wardrobe.modify()` 继续负责最终动态调整。
- **构建与发布流程清理**：移除容易受 Bun 模块 mock 缓存影响的内置测试与覆盖率配置，发布验证保留类型检查、代码检查、格式检查、构建及类型包生成，GitHub Actions 始终使用最新稳定版 Bun，并通过锁文件固定依赖。

##### (v.4.3.1更新日志):

- **类型声明构建迁移到 rolldown**：`tsup` → `rolldown`（`rolldown-plugin-dts`/tsgo），TypeScript 升级到 7，`types` 脚本改为 `rolldown -c`，移除不再使用的 `vite`/`wrangler`/`@vitejs/plugin-vue`/`tsup` 开发依赖，`@cloudflare/workers-types` 升级。
- **云端服务端移出仓库**：删除仓库内 `cloud-services/`（go-sql-server / admin-ui / cloudflare-webdav-worker）与 `scripts/cloudR2.ts` 及相关 npm scripts，云存档服务端改为独立维护，仓库根 `cloudflare/` 仅保留精简版 R2 Worker 示例（`worker.ts` + `wrangler.jsonc`）。
- **时间/状态/天气事件统一基类**：新增共享 `Event` 抽象基类（`id`/`priority`/`once`/`eventName`），`StateEvents`/`TimeEvents`/`WeatherEvents` 注册表迁移到统一实现，去除重复的优先级/一次性逻辑。
- NPC 侧边栏图层配置整理：图层模块回调统一为箭头函数写法并清理冗余，补充 `gwylanSchedule` 等全局类型声明。
- 类型声明包迁移为 `@scml-dol-maplebirch/types`，完善 README、发布校验与 GitHub Actions，文档索引同步移除指向已删除 cloud-services 目录的失效链接。
- **测试与发布可靠性完善**：补齐工具、服务、音频、打包与类型声明回归测试，加入 Bun 覆盖率门槛，修复测试间共享 `window` mock 相互覆盖导致 GitHub Actions 偶发读取不到 `modUtils.getMod` 的问题。

##### (v.4.2.9更新日志):

- **启动配置处理改为 hook 注册制**：删除 `AddonPluginProcess`，`AddonPlugin` 提供 `hook()` 注册与按批次的统一分发，`language`/`audio`/`framework`/`npc` 等 boot 配置由各模块自行注册处理（LanguageManager/Audio/ToolCollection 等），框架核心不再集中式调度各类型处理流程。
- twee 文本与资源处理工具从 AddonPluginProcess 迁出，集中到新模块 `src/utils/twine.ts`（`replace`/`defineTwineAsset`/`Replacement`）。
- **ModuleSystem 重写**：模块接口类型化（`dependencies`/`exposed`/生命周期钩子显式声明），生命周期改为 `run('pre'|'init'|'load'|'post')`——`pre` 阶段异步并仅在 ModLoader 准备阶段执行，`init`/`load`/`post` 在 SugarCube 同步周期内同步推进，补充后注册模块的补齐（flush）处理并保留依赖拓扑与循环检测。
- **服务层类型化与精简**：`LanguageManager` 重构（`language` 配置支持数组或对象写法、导入批处理与缓存整理），`EventEmitter` 事件表化、回调类型收敛，`Logger`/`IndexedDBService` 类型化瘦身。
- `TransformationMirror` 部件默认值改为读取转化配置，`joinEncodedPath` 内部实现简化。
- **精简原型扩展**：移除数组实例方法 `random` 与 `Array` 静态方法 `mergefn`/`appendfn`/`coverfn`，缩小全局副作用，保留 `Array` 的 `contains`/`either`、`merge`/`append`/`cover`、`Object` 全套静态方法、字符串 `contains`/`convert` 与 `Math.random`/`clamp` 扩展及 `maplebirch.utils` 全部工具函数，并同步清理类型声明。
- 重新生成 `@scml-maplebirch/types` 类型声明，同步更新中英文工具函数文档。

##### (v.4.2.8更新日志):

- **utils 工具库模块化**：将单体 `src/utils.ts` 拆分为 `src/utils/` 下按用途划分的 10 个模块（`object`/`array`/`string`/`binary`/`path`/`selector`/`image`/`prototype`/`shared`/`index`），删除旧单体文件，由 `src/utils/index.ts` 统一导出，全部调用方自动切换到新模块。
- 精简 utils 导出面：只保留实际被引用的函数与类型，移除无人使用的类型/函数导出（如 `CloneOptions`、`joinPath` 等），`TextEncoder`/`TextDecoder`、`bytesToText`、`normalizeBase64`、`trimSlashes` 等仅内部使用的实现不再对外暴露。
- 消除函数冗余：`clamp`、`widgets` 等改为单一定义多处复用，`Object`/`Array`/`String`/`Math` 原型扩展与全局类型声明集中到 `src/utils/prototype.ts`，运行时 API（`maplebirch.utils`、全局函数、原型/静态方法）保持不变。
- **框架选项注册**：`Variables` 支持 `define()` 注册模块默认选项，选项统一并入 `V.options.maplebirch`，合并前先克隆默认值避免污染，并提供独立的 Options 管理。
- **翻译文本反查优化**：`LanguageManager` 移除 `findLoadedText`/`findTextInDB` 的逐条扫描，改为预加载与写入翻译时同步维护文本反查索引，`auto()` 直接查缓存定位翻译键。
- 函数型 Zone 条目渲染由 `<<run>>` 改为 `<<=>>` 直接输出调用结果，模块管理界面调整禁用/启用按钮的排列顺序。

##### (v.4.2.7更新日志):

- 调整 **faceStyle 面部选项初始化时机**：`setup.faceStyleOptions`/`faceVariantOptions` 改为在故事就绪（storyready）时生成，确保已扫描的 `img/face` 风格与变体正确生效，并同步更新类型声明。

##### (v.4.2.6更新日志):

- **移除 Object.prototype 扩展**（issue #10）：不再向普通对象实例注册 `clone`/`equal`/`merge`/`append`/`cover`/`mergefn`/`appendfn`/`coverfn`/`contains`，避免与 DoL 原版及模组数据字段（如 `hypnosis_traits.cover`）冲突导致数值运算报错。
- 提供正式的 **`maplebirch.utils`** 工具函数命名空间作为推荐 API，保留 `Object.merge`/`append`/`cover` 与 `Array` 静态方法、数组/字符串实例方法及 `Math` 扩展。

##### (v.4.2.5更新日志):

- 修复 Widgets Mirror 转化条目在部分原版版本下的插入位置匹配问题。

##### (v.4.2.4更新日志):

- **DOLP（DOL+）转化兼容接入实际流程**：
  - DOLP 模式下转化状态清理时保留 DOLP 转化与保留特质，避免被误清理。
  - DOLP 模式下转化增长应用 adaptiveGenes 天赋加成倍率。
  - DOLP 模式下每日转化状态更新时同步组合转化（seraphim / kitsune / okami → 天使 / 狐狸 / 狼人）。

##### (v.4.2.3更新日志):

- **DOLP（DOL+）转化兼容增强**：
  - 补全 DOLP 对原版动物转化新增的部件与特质（狼/猫/鸟/狐狸：尖牙、利目、掠食动物、婚配、追击等），按名称合并进原版转化定义。
  - okami / seraphim / kitsune 特殊组合转化改为按部件激活状态动态计算，并同步原版天使/狐狸/狼人转化。
  - 新增转化增长倍率（adaptiveGenes 天赋加成）与保留特质清单。
  - 补全狼/猫/鸟/狐狸等动物转化的退化与抑制条件（项圈、饰品、怀孕等）。
  - 修复 Widgets Mirror 转化条目替换在不同原版版本下的匹配。

##### (v.4.2.2更新日志):

- `img/ui/nnpc` 与 `img/face`新增未知父目录兼容读取。

##### (v.4.2.1更新日志):

- **NPC 侧边栏** 新增 **DOL+ 素材路径兼容**：全文件扫描所有已装模组的 `img/ui/nnpc`（兼容 DOL+ 深层结构 `img/ui/nnpc/<npc>/<gender>/<skinTone>/<图片>.png` 与 snake_case/kebab-case/空格目录名），图形选择下拉可直接选用 DOL+ 肖像图，路径按 NPC 性别与肤色自动匹配。
- **faceStyle 面部功能回归**：恢复面部图片系统——模组加载后全文件扫描所有已装模组的 `img/face`，生成 `setup.faceStyleOptions`/`faceVariantOptions` 风格与变体选项（含原版 Widgets Mirror 兼容补丁），NPC 侧边栏 Face Style/Face Demeanour 选项与脸部图层恢复正常，并修复两个下拉绑定同一变量的历史问题。

##### (v.4.2.0更新日志):

- 移除 **faceStyle 面部功能**（面部图层、脸型/仪态选项及相关替换）与 **NPC 怀孕扩展**（NPC 怀孕模块、每日怀孕周期补丁），definePregnancyProperty 保留并移入 NPCUtils.ts，原版怀孕周期恢复。
- 框架版本更新为 **4.2.0**，声明兼容游戏版本升级至 **0.5.11.9**。
- **NPC 侧边栏** 肖像图层键 nnpc 更名为 nnpc_sidebar（自定义肖像图 img/ui/nnpc/<名字>/<选中项>.png 的显示与层级逻辑不变）。

##### (v.4.1.14更新日志):

- 兼容原版 **0.5.11.x** 的怪兽服遮罩路径，使 PC 与 NPC 侧边栏的侧发、刘海和长发背层在穿着 `kaiju costume` 时正确使用 `img/clothes/over-upper/kaiju/mask.png`。
- 解除框架 **NPC 怀孕扩展** 封印，恢复怀孕种族、单个 NPC 与孩子配置注册，并在故事就绪后注入原版怀孕函数及宏兼容补丁。
- 恢复框架每日 **NPC 怀孕周期** 入口，将原版 `npcPregnancyCycle()` 调用接入 `maplebirch.npc.Pregnancy.cycle()`，统一处理原版与自定义种族的周期、受孕及分娩流程。

##### (v.4.1.13更新日志):

- 修复 **Addon 插件后注册** 时模块文件不会重新加载执行的问题，避免后续注册的模块无法进入依赖图或错过初始化流程。
- 修复 **模块系统** 在 `preInit` / `mainInit` 完成后才注册模块时不会补跑初始化的问题，使动态注册模块也能按当前阶段补齐初始化。
- 修复 **加密模块凭据** 仅能通过缓存或弹窗输入的问题，支持配置直接传入密码并同步更新类型声明。

##### (v.4.1.12更新日志):

- 修复 **NPC 侧边栏** 的服装图片路径与层级派生问题，补齐独立文件名归一化逻辑，并避免灰度后缀误改导致部分衣物图片加载失败。
- 修复 **NPC 侧边栏** 后排站位、头部遮罩路径和日晒设置刷新问题，使设置变更能正确写回并即时更新侧边栏模型。
- 修复 **NamedNPC 数据初始化** 的时机问题，统一补齐服装、位置、身体数据、服装属性与初遇标记等兼容属性，降低读档或切换流程中旧数据缺字段导致的报错概率。

##### (v.4.1.11更新日志):

- 修复 **恋爱对象设置** 在新档或孤儿院开场时读取未初始化 `Gwylan` 状态导致 `<<attitudes>>` 报错的问题，并补足恋爱 NPC 列表的初始化兜底。
- 优化缺失框架追加图片时的回退处理，避免把不存在的图片继续交给原图包加载器。

##### (v.4.1.10更新日志):

- 修复 **NPC初遇** 时文本错误问题
- 添加原版在 _0.5.10.x_ 中新增 **夜魔** NPC 的数据

##### (v.4.1.9更新日志):

- 优化 **桌宠** 模型生成逻辑：桌宠仍从原版 `main` 模型派生，避免 NPC 或其它模组追加到 `main` 的图层污染桌宠，框架 PC 转化图层改为通过 `{ pet: true }` 显式同步给桌宠。
- 优化 **桌宠** 内部图层名单与环境效果过滤逻辑，减少名单维护成本，并保留原有渲染行为。
- 临时封印框架 **NPC 怀孕扩展**：不再注入怀孕宏、生成器、每日周期替换或自定义出生流程，避免与原版 `0.6` 怀孕系统改动冲突，`NamedNPC` 的基础 `pregnancy` 属性兼容处理仍保留。
- 修复动态事件中同步监听器被异步化导致的加载顺序问题，避免部分 SugarCube 宏在重载存档时偶发“宏不存在”，刷新 passage 后才恢复。

##### (v.4.1.8更新日志):

- 修复 `char.use(layers, 'combatMainPc')` 对战斗主画布缓存实例不生效的问题，优化 `CanvasModel` 图层注入流程，使缺少新增图层的缓存模型通过原版构造逻辑补全图层及默认值。
- 优化 **桌宠** 渲染与同步逻辑，减少重复克隆和不必要的渲染开销。
- 简化 **PC 转化** 图层注册逻辑，默认仅作用于 `main` 模型，避免不同画布之间混用图层规则。
- 完善 **NPC 侧边栏转化**，支持 `angel`、`fallen`、`demon`、`wolf`、`cat`、`cow`、`bird` 与 `fox` 原版转化图层，并补充位置偏移、帽子遮罩、左右裁切和鸟眼虹膜裁切。
- NPC 原版转化部位统一使用 NPC 发色滤镜，固定色素材保持原色，转化默认等级阈值调整为 `[5, 10, 15, 20, 25, 30]`。
- 优化 **NPC 转化** 状态初始化与存档兼容，自动归一化缺失或类型异常的 `build`、`level` 字段，避免旧存档转化状态失效。

##### (v.4.1.7更新日志):

- 修复 `faceStyle` 中 `basehead.png` 的图层，使其0.5.8.10遵守 `basehead.png`，0.5.9.8遵守 `base-head.png`

##### (v.4.1.6更新日志):

- 优化 **`@scml-maplebirch/types`** 类型包内容，补充并修正框架公开接口、SugarCube/全局对象与部分模块声明，便于模组项目引用。
- 修复 **桌宠** 显示与渲染问题。
- 修复 **时间旅行作弊** 跳转后的天气刷新问题，跳转后会重新结算当前天气并触发天气事件刷新，避免日蚀等特殊天空状态不生效。
- 修复原版 `0.5.10.x` 版本中部分图片路径变化导致的显示异常，更新相关路径兼容处理。
- `faceStyle` 支持通过 `img/face/<facestyle>/base-head.png` 替换 PC 头部底图，找不到时仍回退到原版 `img/body/base-head.png`。

##### (v.4.1.0更新日志):

- 修复 **DOLP 转化兼容** 相关问题，减少 NPC/PC 转化状态读取时可能出现的异常。
- 优化 `NPC转化` 与相关状态读取逻辑，修复部分转化数据未初始化或字段缺失时可能导致的强制报错。
- 优化存档读取与初始化流程，减少读档后旧变量残留、重复初始化和页面渲染异常。
- 移除旧的 `:onLoadSave` 事件，统一使用 `:onSave` 与 `:onLoad` 处理存档相关逻辑。
- 优化开局界面读档后的刷新处理，降低旧存档残留数据造成异常的概率。
- 优化 **时间旅行作弊** 的响应式 UI 布局，改善年月日时分输入框与确认按钮在不同宽度下的排列效果。

##### (v.4.0.2更新日志):

- 本次是从 `v.3.1.14` 之后累计整理的大版本更新，框架版本提升到 `4.0.0`，最高游戏版本依赖更新到 `0.5.10.8`。
- 同步类型包 **`@scml-maplebirch/types`** 到 `4.0.0`。
- 修复并重写部分 `Time` / `DateTime` 补丁逻辑，减少时间推进、时间事件和 DoLTimeWrapperAddon 之间的冲突。
- 修复 **`TimeEvent`** 兼容接口与时间事件触发逻辑，改善跨 passage 后时间回退等问题。
- 修复 IDB 版本低于已有数据库时可能卡在加载的问题，遇到版本降级错误时会重置数据库。
- 简化旧 **`简易框架`** 兼容维护，主要保留 `addto` 与 `TimeEvent` 兼容接口。
- 优化 `模块管理` 的注册、依赖执行和禁用启用逻辑。
- 在模组设置中添加 `重置框架默认设置` 按钮。
- 添加 **`食物注册`** _（0.5.9.x 以上版本可用）_ 以及 **`古董注册`** 功能。
- 将战斗按钮注册整理为 **`maplebirch.combat.CombatAction`**，支持 `display`、`value`、`color`、`difficulty`、`combatType`、`order` 等配置，并允许同一动作注册到多个动作列表。
- 新增战斗按钮文本支持：`CombatAction.effect` 可填写 Twine 文本或函数，玩家选中动作后会在原版 `effectsman` 中按 `leftaction`、`rightaction`、`mouthaction` 等动作区域显示反应文本。
- 为 `generateCombatAction`、战斗动作颜色和难度显示补充框架覆盖逻辑，使模组按钮在列表模式和单选模式下都能显示颜色、难度与文本。
- 旧的专用 **`战斗反应`**、**`战斗射精`**、`异装对话` 模块不再作为独立功能维护，后续推荐使用原版机制或新的 `CombatAction.effect` 接口。
- 修复 `NPC` 描述、性别代词和身体部位描述的部分异常。
- 优化 `NPC日程` 注册逻辑。
- 更新 `NPC衣柜` 文档示例，额外衣柜文件请使用 `loadWardrobe` 加载，并通过 `wear` 注册穿着规则。
- 修复并优化 `NPC侧边栏` 人模显示、模型遮罩和帽子相关特写问题。
- 新增/完善 **`NPC转化`**、**`NPC流体图层`** 与 **`NPC怀孕`**，为新增具名 NPC 提供轻量转化状态、侧边栏图层、怀孕种族注册、单个 NPC 覆盖配置、孩子活动文本、出生地点与转化数据等扩展能力。
- `NPC怀孕` 改为接管原版每日 NPC 怀孕周期调用点，减少与原版 `npcPregnancyCycle()` 重复执行或局部函数不可访问导致的报错。
- 补充 `V.NPCNameList`、`C.npc`、`V.per_npc` 等具名 NPC 数据关系处理，增强新增 NPC 的运行稳定性。
- 模型遮罩新增旋转角度支持。
- 优化角色侧边栏图层与转化相关逻辑，PC 转化注册可指定目标画布，便于战斗画布等非 `main` 模型扩展。
- 新增并优化 **`时间旅行作弊`**，支持按年月日时分跳转时间。
- 时间旅行作弊确认后直接刷新当前 SugarCube 页面，减少多余跳转逻辑。
- 拆分并整理 SugarCube 宏实现，保留 `<<language>>`、`<<lanSwitch>>`、`<<lanButton>>`、`<<lanLink>>`、`<<lanListbox>>`、`<<radiobuttonsfrom>>`、`<<maplebirchReplace>>` 等公开宏入口。
- 为 `<<lanButton>>`、`<<lanLink>>` 等宏完善 `class:` / `style:` 参数处理。
- 优化工具函数写法，推荐使用 `source.clone()`、`Object.merge()`、`list.contains()`、`list.either()`、`Math.clamp()` 等原型/静态接口。
- 继续保留常用工具函数挂载到 `window`，方便其它模组选用。
- 优化 `random` / `randSystem` 工具说明与部分实现细节。
- 扩展并优化 **`音频模块`**，拆分 `Track`、`Playlist`、`AudioBufferPlayer` 等内部结构，并同步更新中英文音频文档。
- 提供 **`模组加密`** 相关功能。
- 新增 **`云存档`** 客户端与服务端示例，包含 Go + SQLite 与 Cloudflare R2/WebDAV 方案。
- 云存档支持本地槽位上传、云端列表、删除、存档码上传/下载等基础能力。
- 新增 `cloud-services` 子项目文档，便于本地测试、局域网使用或 Cloudflare 部署。
- 新增可发布的 **`@scml-maplebirch/types`** 类型包，补充 `maplebirch`、`SugarCube` 与全局类型声明，便于插件项目引用。
- 修复并优化 **`类型包`** 的生成、入口导出与声明内容，减少类型引用异常。
- 优化多处模块的类型标注与公开成员声明，改善构建与类型推断表现。
- 优化 README 与 docs 入口，补齐 NPC 转化、NPC 怀孕、云存档、战斗动作、工具函数与宏文档说明。

##### (v.3.1.14更新日志):

- 修复 `NPC` 的描述异常问题
- 兼容并修复优化 `模型特写遮罩` 在戴帽子时的异常情况，如果戴帽子将取消独立渐变调整

##### (v.3.1.13更新日志):

- 加入 `number` 工具函数
- 修复 **`特质添加`** 的问题
- 将区域管理中的 **`StatsMobile`** 改为 **`MobileStats`**
- 优化 `macro` 功能中的 `statChange` 函数
- 模型遮罩新增角度旋转
- 优化 **`战斗按钮`** 的注册
- 修复 **`NPC模块`** 中性别代词的问题。

##### (v.3.1.11更新日志):

- 优化框架 `执行时机` 的问题
- 修复未安装 `ModI18N` 模组时出现的错误
- 将 `npc模块` 的挂载提前
- 优化框架变量的设置问题

##### (v.3.1.10更新日志):

- 优化NPC侧边栏的显示，使其显示最后出现的NPC
- 优化状态事件的实现
- 提供核心模块接口
- 在npc初遇与注入添加了回调
- 修复并阉割了文本片段中的文本替换函数
- 修复了 `lanSwitch` 函数的异常

##### (v.3.1.9更新日志):

- 优化模块系统功能，删除数量预测
- 粗写出框架功能说明
- 优化关于模块的禁用启用
- 将 **`README`** 打包进zip中
- 完善 **`战斗按钮`** 的类型定义

##### (v.3.1.8更新日志):

- 使用自动生成release模式
- 修复Lyra相关图片问题
- 修复变量异常问题
- 修复char模块的replace替换问题
- 优化初次加载时语言问题
- 优化修复部分bug
- 对原版0.5.8.x进行版本兼容
- 对音频模块做出了少许修改
- 尝试对以往版本做出兼容

##### (v.3.0.15更新日志):

修复npc避孕数据问题
修复音频模块播放问题

##### (v.3.0.11更新日志):

- 使用`TypeScript`重构大量代码
- 重构了音频模块的实现(可能存在大量bug)
- 更改了部分变量或函数名称、优化冗余代码
- 删除了 `Shop` 模块

##### (v.3.0.13更新日志):

- 框架模组设置改为可缩放
- 优化变量迁徙模块`fill`功能
- 优化命名npc身体部位描述

##### (v.2.73更新日志):

- 修复优化了 **`作弊集`** 详情见 [**秋枫白桦扩展**](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchExpansion)
- 优化重构了npc侧边栏(还在制作更新)
- 优化了在 **`boot.js`** 提供的js注册方式
- 优化升级了 **`<<radiobuttonsfrom>>`** 宏
- 提供了修改侧边栏 **`main画布`** 的功能
- 修复并重新使 **`转化添加`** 可修改角色画布
- 修复了 **`转化管理`** 中特殊转化的升级方式
- 在 **`NPC侧绘`** 中支持日晒功能
- 删除专有的 **npc模型** 画布
- 优化部分css
- 修复转化中图标以及getter属性问题

##### (v.2.71更新日志):

- 修复 `Degrees-of-Lewdity-v0.5.7.x` 转化的损坏，临时删除转化对侧边栏画布的注册
- 重构 **`转化管理`** 中模组转化的注册方式，不再要求需要 `widget` 宏
- 将 **`侧边栏控件`**、**`作弊集`**、**`衣柜搜索`**、**`内置音乐盒`**、**`日蚀天气`** 功能搬去了[**秋枫白桦扩展**](https://github.com/MaplebirchLeaf/SCML-DOL-maplebirchExpansion)
- 为框架提供 **`boot.js`** 中专用的js注册方式
- 优化 `角色面板` 以待后续更新
- 删除 `调试模式` 功能
- 修复 `Degrees-of-Lewdity-v0.5.7.x` 设置中 npc 显示问题
- 新增 **`combat`** 在遭遇战中添加 `Seepch` 对话功能
- 修复 `<<maplebirchReplace>>` 的部分错误
- 优化整体逻辑

##### (v2.64更新日志):

- 优化 `<<lanButton>>` 、`<<lanSwitch>>`、`<<lanLink>>`、`<<lanListbox>>`等宏，使其支持`class`与`style`的添加
- 修复 **模组添加转化** 后再卸载添加转化的模组时的数据错误保留
- 将 `音频播放器` 重新在框架中内置
- 优化 `isPossibleLoveInterest` 函数，使其支持新NPC的条件支持，默认为 `V.(npc名字小写)Seen.includes('romance')`
- 重构 语言切换 的逻辑
- 优化 `作弊集` 和 `代码作弊器` 的UI
- 修复 `lanSwitch` 函数的错误
- 在衣柜中添加的搜索功能

##### (v2.63更新日志):

- 优化 `双性及变装` 的注册逻辑
- 修复`NPC注册`怀孕相关逻辑
- 修复`转化管理`的每日衰变逻辑，提供兼容接口
- 添加为 **遭遇战斗** 中加入 **模组动作选项** 的功能
- 优化 `<<langlink>>` 等宏命名，使其与 `<<lanSwitch>>` 结构一致，为 `<<lanLink>>`
- 将`yaml解析库`转为本地，杜绝在非联网状态下无法解析的问题
- 删除 `JavaScript作弊控制台` 的权限分类功能，直接为 `window权限`

##### (v2.61更新日志):

- 删除 `V.maplebirch.combat.npclist` 相关生成逻辑在 `NPCspawn` 中
- 修改原版双性以及变装检测，需要在场NPC都知道PC性别才不触发
- 提供了一定便携的 PC `双性` 及 `变装` 时NPC战斗的对话文本接口
- 提供了NPC战斗射精文本便携注册，只需要处于 `setup.NPCNameList` 名单中且有对应的 `<<ejaculation-(npc名称小写)>>` 宏即可
- 将 `言灵作弊集存储`、`音频存储`、`多语言存储` 的IDB转为统一数据库
- 优化了部分工具函数

##### (v2.60更新日志):

- 修复 `原版0.5.6.10` 相关设置变动问题
- 新增与 `简易框架` 同时加载时 **禁用** `简易框架` 的功能

##### (v2.59更新日志):

- 优化重构了 `NPC模块` 的NPC创建方式，现在新增模组npc为实例，并拥有其它属性(**注册方式兼容就方法**)。
- 迁移了 注册NPC 原版服装库的函数位置
- 新增了 **`NPC日程表`** 的注册和修改，多用于模组NPC
- 更新兼容了原版 **`0.5.6.10`** 的转化
- 优化修改了 **`变量迁徙`** 功能
- 优化重构了 **`可控随机数`** 功能
- 优化了 **`链接区域管理工具`**
- 将 `:defineWidget` 改为 `:defineSugarcube`
- 将 `日食` 发生的时间改为了固定可预测值
- 修复 `random` 函数 `max` 时无法随机最大值的错误
- 修复 `NPC模块` 无法修改原版NPC 属性的错误
- 移除 `V.NPCName` 在 `NPC模块` 的存储
- 优化 `V.maplebirch.npc` 逻辑，将会自动清理已卸载模组npc的数据

##### (v2.58更新日志):

- 优化了定制涂鸦，可用颜色代码自选颜色
- 优化了时间事件，使其兼容简易框架的写法

##### (v2.57更新日志):

<details><summary>点击查看图片</summary>
<img width="1167" height="1026" alt="image" src="https://github.com/user-attachments/assets/5a8121df-b282-4fa5-a92c-e9aa5b81b32d" /></details>

- 添加了 **`setup.bodywriting`** 纹身涂鸦的添加方法
- 修复了 **`NPC模块`** 中的服装问题与初始化问题
- 优化了 **调试模式** 的使用体验
- 优化了 **`<<radiobuttonsfrom>>`** 宏的使用，使其支持简便数组
- 修复了 **`<<langlistbox>>`** 宏的 **`optionsfrom`** 使用方式
- 修复了 **`NPC模块`** important等函数的不支持错误，以及addStats的描述错误
- 优化了 **`maplebirch.tool.text.replaceText`** 的使用，使其匹配所有相关项
- 修复了 **状态事件** 的触发错误
- 新增了 **定制涂鸦** 功能在镜子处

##### (v2.56更新日志):

<details><summary>点击查看图片</summary>
<img width="1152" height="382" alt="image" src="https://github.com/user-attachments/assets/ea5b872c-0f4e-4449-9151-5f4509ae92aa" /></details>

- 在侧边栏控件中的 **模组内容** 中添加了言灵作弊集(为跨存档作弊集，不会随存档迁徙)
- 添加了 **`maplebirch.tool.text.replcaeText`** 与 **`maplebirch.tool.text.replcaeLink`** 便于页面渲染后动态替换修改当前页面文本或链接
- 优化了 **音频管理** 模块，将主体数据转移至 idb存储 中
- 在模组设置添加了自行选择 **社交栏NPC状态** 的显示数目
- 兼容了 0.5.6.10 的i18n汉化以及游戏版本
- 修复极容易出现超多 `maplebirchMonitor` 的弹窗警告问题

##### (v2.53更新日志):

- 更新优化了npc注册，当未选择性别时随机选择
- 添加了原版npc服装库添加方法
- 添加了 `<<language>>` 宏
- 优化了`state`和`framework`的初始化时机，使其提前至`inject_early`
- 添加了为原版增加转化的方法
- 优化侧边栏位置按钮，使其可以记住上次所在标题
- 优化音频包模组

##### (v2.52更新日志):

<details><summary>点击查看图片</summary>
<img width="1152" height="342" alt="image" src="https://github.com/user-attachments/assets/db4559d2-8056-4dcd-bed6-7b3ddfc5e068" /></details>

- 在 `addto` 区域添加了 `知名度修改区` 和 `声誉修改区`
- 为游戏内的天空盒效果和图层的修改与添加提供了较为便利写法
- 优化了日食的实现写法
- 优化更新了 `merge` 工具函数，不影响原来的使用
- `<<langbutton>>` 与 `<<langlink>>` 宏的优化，使其完全覆盖 `<<link>>` 与 `<<button>>` 宏的功能
