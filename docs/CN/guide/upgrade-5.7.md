# 5.7 接口变更

[指南目录](../README.md) · [English](../../EN/guide/upgrade-5.7.md)

已在使用 5.7.x 的模组可以先看下表。从 5.6.x 更新时，按旧名称查找后面的接口对照表。

## 5.7.6

| 需求                        | 推荐用法                                                                                 | 验证方法                                                              |
| --------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| 给新档和已有存档补字段      | 在 [`:variable`](../core/storage.md#存档与读档) 中用 `??=`                               | 载入没有这些字段的存档，再读一次保留了自定义值的存档                  |
| 只在读档后执行一次          | 在 `:variable` 回调中判断 `source === 'backComp'`                                        | DoLX 同版本读档也会收到这个值，无需再包装读档宏                       |
| 跟踪回退与前进              | 用 [`:historyupdate`](../core/lifecycle.md#历史记录) 读取 `State.length` 和 `State.size` | 回退时位置减小，前进时位置增加。新建记录和读档也会触发                |
| 重置或恢复外观选项          | 监听 `:options`，参数为 `reset` 或 `restore`                                             | 保存设置时不触发。框架已刷新侧栏，不必重复调用 `<<updatesidebarimg>>` |
| 让同一套脸型兼容原版和 DoLX | 按[脸型与仪态目录](../char/model.md#关联脸型与仪态)提供图片                              | [同时显示两名 NPC](../npc/appearance.md#双人立绘预览)，分别更换仪态   |

## 人物标识与事件 ID

| 之前的写法                                                    | 现在用什么                                                                               |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| NPC 用途的 `<<remember>>`、`<<recall>>`                       | `<<npcRemember>>`、`<<npcRecall>>…<</npcRecall>>`。脚本方法 `memory.recall(key)` 保留    |
| `npc.addSchedule(name, config)`                               | `npc.Schedule.set(name, config)` 整体替换。追加一条用 `npc.Schedule.get(name).when(...)` |
| `npc.addClothes(...sets)`                                     | `npc.Clothes.outfitSets.add(...sets)`                                                    |
| `npc.NPCNameList`                                             | `setup.NPCNameList`                                                                      |
| `bodyPartdescription()`                                       | `describeBody()`                                                                         |
| `npc.fluids.reduce(name, part, n)`                            | `npc.fluids.add(name, part, -n)`                                                         |
| `maplebirch.npc.fluids.decay`、`maplebirch.weather`、`notice` | `maplebirch:decayFluids`、`maplebirch:refreshWeather`、`maplebirch:notice`               |

> [!IMPORTANT]
> 目标为 DoL 0.5.14.x。框架不会自动迁移旧字段。`tool.migration` 是模组作者可主动使用的工具，只处理调用方交给它的数据。

## 事件与初始化

下表中的旧名称已移除。事件顺序与参数见[框架事件](../core/lifecycle.md)。

| 旧名称                                                                                        | 5.7.x                                                                                                          | 用途                                                           |
| --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `FrameworkHost`                                                                               | `Host`                                                                                                         | 实例属性仍为 `maplebirch.host`                                 |
| `FrameworkInfra`                                                                              | `Infra`                                                                                                        | 实例属性仍为 `maplebirch.infra`                                |
| `FrameworkServices`                                                                           | `Services`                                                                                                     | 实例属性仍为 `maplebirch.services`                             |
| `tool.zone.install()`                                                                         | 删除这次调用，DoL 入口会自动安装段落处理                                                                       | 用 `tool.addTo()` 向已有区域添加内容                           |
| `CoreEvents`                                                                                  | `EventMap`                                                                                                     | 从类型包导入，按事件名查询回调参数                             |
| `:addon:afterEarlyLoad`                                                                       | `:addon:early`                                                                                                 | 原版早期脚本加载完成                                           |
| `:addon:preparePatch`                                                                         | `:addon:prepare`                                                                                               | 处理模组配置前触发                                             |
| `:addon:beforePatch`                                                                          | `:addon:zones`                                                                                                 | 框架应用区域修改。需要先提交修改时用 `:import`                 |
| `:addon:patchStart`                                                                           | `:addon:patch`                                                                                                 | 开始合并游戏脚本                                               |
| `:addon:afterPatch`                                                                           | `:addon:patched`                                                                                               | 合并结束后触发                                                 |
| `:addon:afterPreload`                                                                         | `:addon:preload`                                                                                               | 预加载结束                                                     |
| `:rest-options`                                                                               | `:options`                                                                                                     | 成功重置或恢复设置后收到 `reset` 或 `restore`                  |
| `tool.zone.onInit(...)`、`tool.onInit({ init })`、`tool.onInit({ name, func })`               | `tool.onInit(fn)` 或 `tool.onInit('WidgetName')`                                                               | 函数与 `once(':storyinit', fn)` 共用队列，字符串交给 Init 区域 |
| `npc.vanillaInit`、`npc.vanillaInject`                                                        | 监听 `:npcInit`、`:npcInject`                                                                                  | 原版宏负责触发，模组无需手动调用                               |
| `DoLX.PreservedTraits`                                                                        | `DoLX.Transformations.PreservedTraits`                                                                         | 包含共享特性和 DoLX 专属特性                                   |
| `DoLX.extend`                                                                                 | `DoLX.Transformations.extend`                                                                                  | 由当前分支的清理钩子自动调用                                   |
| `DoLP.Transformations.AnimalTransforms`、`AnimalMacros`、`HistoryTransforms`、`BuildUpdaters` | `maplebirch.char.transformation` 下的 `animalTransforms`、`animalMacros`、`historyTransforms`、`buildUpdaters` | 在 `:storyready` 读取当前游戏已合并的规则                      |

已有的无参回调仍可使用。`:variable` 的第一个参数是原版宏名，`:language` 收到语言代码，`:onWeather` 在原版天气切换时收到新旧索引。

若 `once()` 和 `on()` 对同一事件使用相同函数，第二次登记会返回 `false`。

## 动态事件与数据扩展

下表用 `dynamic` 表示 `maplebirch.dynamic`，用 `patch` 表示 `maplebirch.tool.patch`。同一格中的成员共用前缀，参数顺序保持不变。

已有的 `State`、`Time`、`Weather` 管理器调用也需要把 `register` 和 `unregister` 改为 `add` 和 `remove`。

| 旧入口                                                                                | 5.7.x 入口                                                                                                          |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `dynamic.regStateEvent` / `delStateEvent`                                             | `dynamic.State.add` / `remove`                                                                                      |
| `dynamic.regTimeEvent` / `delTimeEvent`                                               | `dynamic.Time.add` / `remove`                                                                                       |
| `dynamic.regWeatherEvent` / `delWeatherEvent`                                         | `dynamic.Weather.add` / `remove`                                                                                    |
| `dynamic.trigger`                                                                     | `dynamic.State.trigger`                                                                                             |
| `dynamic.StateEvents` / `TimeEvents`                                                  | `dynamic.State.events` / `dynamic.Time.events`                                                                      |
| `dynamic.timeTravel`                                                                  | `dynamic.Time.timeTravel`                                                                                           |
| `dynamic.addWeather`                                                                  | `dynamic.Weather.addWeatherData`                                                                                    |
| `patch.addTraits` / `traitsData` / `injectTraits`                                     | `patch.traits.add` / `data` / `inject`                                                                              |
| `patch.configureLocation` / `locationData` / `applyLocation`                          | `patch.location.configure` / `data` / `apply`                                                                       |
| `patch.addBodywriting` / `deleteBodywriting` / `bodywritingData` / `applyBodywriting` | `patch.bodywriting.add` / `delete` / `data` / `apply`                                                               |
| `patch.addFish` / `addBait` / `configureFishingLocation` / `applyFishing`             | `patch.fishing.add` / `addBait` / `configure` / `apply`                                                             |
| `patch.fishData` / `fishingLocationData`                                              | `patch.fishing.data` / `locations`                                                                                  |
| 自动生成的 `foodstuff.index`                                                          | 用物品键读取 `setup.foodstuff[key]` 与 `V.foodstuff[key]`。剧情扣除用 [`patch.foodstuff.consume`](../data/items.md) |
| `npc.Sidebar.appearance.colours`                                                      | `char.colours(kind, current)`，玩家和 NPC 共用色板                                                                  |
| `patch.addFoodstuff` / `foodstuffData` / `applyFoodstuff`                             | `patch.foodstuff.add` / `data` / `apply`                                                                            |
| `patch.addAntiques` / `antiquesData` / `injectAntiques`                               | `patch.antiques.add` / `data` / `inject`                                                                            |
| `patch.addTips` / `tipsData` / `applyTips` / `injectTips`                             | `patch.tips.add` / `data` / `apply` / `inject`                                                                      |
| `patch.set` / `slot` / `slots`、`patch.clothes`                                       | [`char.clothes.set` / `slot` / `slots`](../char/clothes.md)，文件配置仍用 `params.framework.clothes`                |

- [自定义 Patch](../data/overview.md) 删除 `legacy` 配置，用 `patch.扩展名.方法名` 调用。不同扩展可以各自定义 `add`，扩展名不能与 Patch 的已有成员重名。
- [存档默认值](../core/storage.md) 放到 `:variable`。新档在开局页和确认开局后各执行一次，用 `??=` 保留玩家的选择。
- [自定义服装部位](../char/clothes.md) 使用 DoL 0.5.14.1 的 `wardrobeWearItem` 和 `wardrobeTakeOff`，移除旧版衣柜的选择变量。

## 宏与人物

> [!WARNING]
> SugarCube 自带 `<<remember>>`。仅将旧版 NPC 记忆调用改为 `<<npcRemember>>`。

| 原调用                                                                   | 5.7.x                                                                                                               |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| 宏安装阶段 `'storyinit'` 等                                              | 旧短名仍有效。最后一个参数可直接传 `:variable`、`:passageend` 或自定义事件名，遵循 [once 的时机](../ui/macros.md)。 |
| 依赖自动创建的 `V.maplebirch.player.clothing`                            | 新档省去空对象，已有数据保留。当前穿着读 `V.worn`，人物扩展在 [`:variable`](../core/storage.md) 中按需初始化。      |
| `combat.CombatAction`                                                    | [`combat.actions`](../gameplay/combat.md#战斗动作)，原有 `reg`、`modify`、`remove` 用法不变                         |
| `npc.vanillaNPCConfig`、`npc.applyStatDefaults`                          | 用 `npc.add` 创建人物，用 `npc.addStats` 添加社交属性。                                                             |
| `char.patchCanvasModel`、`char.faceStyleImagePaths`、`char.faceStyleMap` | 用 `char.use` 加图层，`char.mask` 设遮罩。脸型和仪态按 [图片目录](../char/model.md) 打包。                          |
| 用 `npcPregnancyEnabled` 判断具名 NPC                                    | 0.5.14.1 读取 `nnpcPregnancyEnabled`。人物条件与名单见 [NPC 怀孕](../npc/named-npc.md)。                            |

## 翻译键

调用 `maplebirch.t()` 或把旧键传给语言宏时，请换成对应的新键。常用的 `import`、`export`、`reset` 保持不变。

| 原键                                                                  | 5.7.x                                                |
| --------------------------------------------------------------------- | ---------------------------------------------------- |
| `reset defaults` / `save current settings` / `restore saved settings` | `settings.reset` / `settings.save` / `settings.load` |
| `traditional` / `gentle`                                              | `face.traditional` / `face.gentle`                   |
| `low ombré` / `high ombré`                                            | `hair.gradient.low` / `hair.gradient.high`           |
| `Push tail back`                                                      | `tf.tail.back`                                       |
| `male` / `female` / `neutral`                                         | `npc.male` / `npc.female` / `npc.neutral`            |
| `farmer` / `English teacher`                                          | `npc.title.farmer` / `npc.title.englishTeacher`      |
| `General Traits`                                                      | `trait.general`                                      |

> [!TIP]
> 显示原版传来的称号时，继续用 `maplebirch.auto(npc.title)`。同一个英文词有不同译法时，直接指定翻译键。例如 `npc.tone.golden` 显示「金色调」，`colour.golden` 显示「金黄」。

## DoL 0.5.14.1 接入变化

| 旧用法                                                                                 | 5.7.x 建议                                                                                                                                               |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 用 `$robinromance`、`$kylarenglish`、`$farm_stage` 等字段判断恋爱资格                  | 调用原版 `isPossibleLoveInterest(name)`。为已有 NPC 添加属性时，省略 `romance` 即可沿用原版规则                                                          |
| `$gwylanSeen` 中的 `partners`                                                          | 在 `variablesStart2` 或 `backComp` 完成后调用 `Memories.Gwylan.has("loveInterest")`                                                                      |
| 给人物追加剧情标记                                                                     | 直接用 [`<<npcRemember>>` 和 `<<npcRecall>>`](../npc/memory-and-social.md)。脚本用 `npc.memory(name).add(key)` 判断首次发生，需要次数与时间时用 `record` |
| 脚本替换 Robin、Sydney、Kylar、Bailey、Gwylan 的日程                                   | [`npc.Schedule.get(name).bind().when(...)`](../npc/schedule.md) 可读取 `date.original` 后再调整结果                                                      |
| `npc.lineage`、`npc.species`                                                           | [`npc.addType(type, config)`](../npc/overview.md)，人物只读写原版 `type`，后代使用 `species`                                                             |
| `npc.types.add`、`npc.types.apply`                                                     | `npc.addType(type, config)`、`npc.setType(person, type)`。用 `npc.types.get(type)` 查询定义。                                                            |
| `npc.type.importantNPCs` 等社交分组                                                    | `npc.groups.importantNPCs`、`npc.groups.specialNPCs`、`npc.groups.loveInterestNpcs`                                                                      |
| `npc.scene.get()`、`scene.list`                                                        | `V.NPCList[V.index]`、`V.NPCList`                                                                                                                        |
| `npc.profile(name).data`                                                               | 直接读写 `C.npc[name]`。[资料提示](../npc/overview.md)只返回当次展示数据。                                                                               |
| `npc.Pregnancy`、`params.npc.Pregnancy`                                                | [`npc.add(data, { pregnancy })`](../npc/named-npc.md)，读写原版记录                                                                                      |
| 日程 ID 和排序配置                                                                     | [`when(condition, location)`](../npc/schedule.md)，按声明顺序匹配，`remove(condition)` 删除                                                              |
| 自定义 `difficulty` 替换提示                                                           | 改为追加。新动作值可用 [`base`](../gameplay/combat.md#战斗动作) 复用原版提示                                                                             |
| `schedule.location`                                                                    | 仍返回地点字符串。需要同时读取地点和活动时用 [`schedule.current`](../npc/schedule.md)                                                                    |
| 玩家扩展字段                                                                           | 在 [`:variable`](../core/lifecycle.md) 中用 `V.player.myMod ??= {}` 补默认值                                                                             |
| `$player.virginity.handholding`                                                        | 由原版迁移到 `$player.heldHandsWith`。在剧情中调用 `<<holdHands "LibraryClerk" "romantic">>`                                                             |
| 手动改恋爱槽                                                                           | 用 `isPossibleLoveInterest` 检查资格、`isLoveInterest` 检查占槽，再用 `<<loveInterestAdd>>` 或 `<<loveInterestRemove>>`                                  |
| `V.maplebirch.npc.libraryclerk` 的 `bodydata`、`outfits`、`Seen`、`FirstSeen`          | 身体与套装查 `C.npc.LibraryClerk`。记忆查 `Memories.LibraryClerk`，其余剧情变量直接查对应的 `V` 字段                                                     |
| 同一对象的 `clothes`、`location`                                                       | `maplebirch.npc.Clothes.wardrobe.worn("LibraryClerk")` 与 `maplebirch.npc.Schedule.get("LibraryClerk").location`                                         |
| 遍历 `Object.keys(C.npc)`                                                              | 按游戏顺序列出姓名用 `setup.NPCNameList`，读取当前存档的人物数据用 `V.NPCName`。                                                                         |
| `$options.maplebirch.npcsidebar.tan`、`nnpc.tan`                                       | 角色肤色用 `C.npc[name].skincolour`（0–100）。[转化](../npc/appearance.md)中用 `nnpc.skincolour` 临时调整本次绘制。                                      |
| `$maplebirch.npc_fluid_seconds`、`npc.fluids.advance()`                                | 游戏时钟负责计时。用 `$options.maplebirch.npcsidebar.fluid_minutes` 设置间隔，默认 60 分钟。旧档累计的余秒不再使用。                                     |
| `npc.Sidebar.hair_type(type)`                                                          | `npc.Sidebar.hairStyles(type)` 返回侧发或刘海的选项。存档里的 `hair_side_type`、`hair_fringe_type` 保持不变。                                            |
| `npc.Sidebar.init`、`npc.Sidebar.config`                                               | 分别改为 `mount`、`loadAssets`。模组仍在 `boot.json` 填写 `params.npc.Sidebar.config`。                                                                  |
| `npc.social.init`、`fill`、`update`                                                    | 分别改为 `bindRelations`、`fillStats`、`collectGroups`。由框架调用，模组使用 `npc.add` 和 `npc.addStats`。                                               |
| `npc.Clothes.init()`                                                                   | 用 `npc.Clothes.outfitSets.add` 添加 NPC 套装，用 `npc.Clothes.wardrobe.load` 载入立绘衣柜。                                                             |
| `new npc.NamedNPC(manager, data)`                                                      | 构造器只接收 `data`，登记人物用 `npc.add(data, config)`                                                                                                  |
| `npc.NamedNPC` 静态辅助函数、`npc.injectModNPCs()`、`npc.data.get(name).Patch`         | 在 `preInit` 或更早调用 `npc.add`。已声明的字段保存在 `npc.data.get(name).Data`，运行时读取 `C.npc[name]`                                                |
| `transformation._transform`、`_transformationAlteration`、`_transformationStateUpdate` | 使用原版宏 `<<transform>>`、`<<transformationAlteration>>`、`<<transformationStateUpdate>>`。原版自行处理每日衰退与历史                                  |
| `$winterHint`、`$antiquemoney`                                                         | 使用 `$museum.antiqueHint`、`$antiqueMoney`。没有本周提示时，`antiqueHint` 不存在                                                                        |
| 旧商店筛选宏                                                                           | 已移除包装。0.5.14.1 的商店和衣柜共用 `getClothingTraitOptions`，可见标签须有 `setup.shopDetails` 条目                                                   |

框架在 `:storyinit` 选择一个兼容分支，顺序为 DoLX、NewWorld、DoLP。DoLX 的版本串也包含 DoLP，框架只安装 DoLX 的规则。

模组无需手动安装分支。

[事件与存档](../core/lifecycle.md) · [NPC 记忆](../npc/memory-and-social.md)
