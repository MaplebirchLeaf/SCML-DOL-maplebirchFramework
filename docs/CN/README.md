# 秋枫白桦 · 模组制作指南

[项目首页](../../README.md) · [English](../EN/README.md) · [5.7 接口变更](changes-5.7.md)

适用于 **DoL 0.5.14.x** 与 **秋枫白桦框架 5.7.x**。脚本接口以 `maplebirch` 为根对象。例如，`npc.profile` 的完整写法是 `maplebirch.npc.profile`。

## 入门与升级

| 指南                           | 内容                                   |
| ------------------------------ | -------------------------------------- |
| [快速开始](bedroom.md)         | 模组文件、加载顺序、选项开关与存档验证 |
| [综合示例](library.md)         | 组合日程条件、人物记忆和一次性剧情事件 |
| [5.7 接口变更](changes-5.7.md) | 根据旧接口查找新名称、参数和执行时机   |

[框架](#框架) · [页面与文本](#页面与文本) · [动态事件](#动态事件) · [NPC](#npc) · [角色外观](#角色外观) · [战斗](#战斗) · [音频](#音频) · [原版数据](#原版数据) · [开发工具](#开发工具) · [可选服务](#可选服务) · [示例约定](#示例约定)

## 框架

| 指南                                 | 主要入口               | 常用章节                                                                                                                                                                                                                 |
| ------------------------------------ | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [模组加载与 boot.json](core/boot.md) | `addonPlugin[].params` | [基本结构](core/boot.md#基本结构) · [script](core/boot.md#script) · [module](core/boot.md#module) · [framework](core/boot.md#framework) · [npc](core/boot.md#npc)                                                        |
| [模块与生命周期](core/modules.md)    | `maplebirch.define`    | [注册模块](core/modules.md#注册模块) · [生命周期方法](core/modules.md#生命周期方法) · [依赖规则](core/modules.md#依赖规则) · [加载诊断](core/modules.md#加载诊断) · [清除框架本地数据](core/modules.md#清除框架本地数据) |
| [事件与存档](core/events.md)         | `maplebirch.on`        | [事件监听](core/events.md#事件监听) · [框架事件表](core/events.md#框架事件表) · [存档与读档](core/events.md#存档与读档) · [扩展 V.player](core/events.md#扩展-vplayer)                                                   |
| [模组存档迁移](tool/migration.md)    | `tool.migration`       | [字段迁移示例](tool/migration.md#字段迁移示例) · [版本与执行顺序](tool/migration.md#版本与执行顺序) · [迁移工具](tool/migration.md#迁移工具) · [填充默认值](tool/migration.md#填充默认值)                                |

## 页面与文本

| 指南                                     | 主要入口       | 常用章节                                                                                                                                                                                                                              |
| ---------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [页面区域与资源接入](tool/zones.md)      | `tool.addTo`   | [常用区域](tool/zones.md#常用区域) · [widget 参数](tool/zones.md#widget-参数) · [链接区域](tool/zones.md#链接区域) · [资源与诊断](tool/zones.md#资源与诊断)                                                                           |
| [SugarCube 宏与文本输出](tool/macros.md) | `tool.macro`   | [内置宏](tool/macros.md#内置宏) · [maplebirchReplace](tool/macros.md#maplebirchreplace) · [自定义宏](tool/macros.md#自定义宏) · [原版宏的前后处理](tool/macros.md#原版宏的前后处理) · [文本构建与输出](tool/macros.md#文本构建与输出) |
| [翻译与语言切换](tool/language.md)       | `maplebirch.t` | [boot.json 导入](tool/language.md#bootjson-导入) · [翻译文件](tool/language.md#翻译文件) · [切换语言](tool/language.md#切换语言) · [Twee 中的译文](tool/language.md#twee-中的译文)                                                    |

## 动态事件

| 指南                                 | 主要入口          | 常用章节                                                                                                                                                                                              |
| ------------------------------------ | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [剧情事件](dynamic/state.md)         | `dynamic.State`   | [触发条件与状态更新](dynamic/state.md#触发条件与状态更新) · [配置字段](dynamic/state.md#配置字段) · [替换正文与保留出口](dynamic/state.md#替换正文与保留出口) · [页尾事件](dynamic/state.md#页尾事件) |
| [时间事件](dynamic/time.md)          | `dynamic.Time`    | [经过时间与跨越边界](dynamic/time.md#经过时间与跨越边界) · [累计时间与余量](dynamic/time.md#累计时间与余量) · [日期与周期条件](dynamic/time.md#日期与周期条件) · [时间回退](dynamic/time.md#时间回退) |
| [天气事件](dynamic/time.md#天气事件) | `dynamic.Weather` | [天气匹配字段](dynamic/time.md#天气匹配字段) · [激活状态与存档](dynamic/time.md#激活状态与存档) · [天气渲染](dynamic/time.md#天气渲染) · [自定义天气与日期例外](dynamic/time.md#自定义天气与日期例外) |

## NPC

| 指南                                                      | 主要入口       | 常用章节                                                                                                                                                                                                                          |
| --------------------------------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [NPC 资料与登记](npc/profile.md)                          | `npc.profile`  | [人物资料提示](npc/profile.md#人物资料提示) · [普通 NPC 的保存与读取](npc/profile.md#普通-npc-的保存与读取) · [种族与默认属性](npc/profile.md#种族与默认属性) · [已命名 NPC 的登记与出场](npc/profile.md#已命名-npc-的登记与出场) |
| [已命名 NPC 配置](npc/profile.md#已命名-npc-的登记与出场) | `npc.add`      | [人物资料字段](npc/profile.md#人物资料字段) · [怀孕与周期](npc/profile.md#怀孕与周期) · [家庭日常](npc/profile.md#家庭日常) · [原版记忆、牵手与恋爱槽](npc/profile.md#原版记忆牵手与恋爱槽)                                       |
| [NPC 日程](npc/schedule.md)                               | `npc.Schedule` | [普通 NPC 的日程](npc/schedule.md#普通-npc-的日程) · [已命名 NPC 的日程](npc/schedule.md#已命名-npc-的日程) · [覆盖原版日程](npc/schedule.md#覆盖原版日程) · [日期查询方法](npc/schedule.md#日期查询方法)                         |
| [NPC 记忆](npc/memory.md)                                 | `npc.memory`   | [记忆宏](npc/memory.md#记忆宏) · [原版标记与模组记录](npc/memory.md#原版标记与模组记录) · [查询与保存](npc/memory.md#查询与保存)                                                                                                  |
| [人物关系与社交数值](npc/social.md)                       | `npc.social`   | [人物关系](npc/social.md#人物关系) · [自定义社交数值](npc/social.md#自定义社交数值) · [数值与排列字段](npc/social.md#数值与排列字段)                                                                                              |
| [NPC 立绘与外观](npc/sidebar.md)                          | `npc.Sidebar`  | [静态立绘](npc/sidebar.md#静态立绘) · [画师分层模型](npc/sidebar.md#画师分层模型) · [人物外观配置](npc/sidebar.md#人物外观配置) · [导入与导出](npc/sidebar.md#导入与导出) · [NPC 转化](npc/sidebar.md#npc-转化)                   |
| [NPC 服装与衣柜](npc/clothes.md)                          | `npc.Clothes`  | [原版互动套装](npc/clothes.md#原版互动套装) · [玩家模型衣柜](npc/clothes.md#玩家模型衣柜) · [规则匹配与当前服装](npc/clothes.md#规则匹配与当前服装) · [地点与穿着条件](npc/clothes.md#地点与穿着条件)                             |

## 角色外观

| 指南                               | 主要入口              | 常用章节                                                                                                                                                                                                           |
| ---------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [主画布与外观资源](char/model.md)  | `char.use`            | [主画布图层](char/model.md#主画布图层) · [渲染回调](char/model.md#渲染回调) · [共用色板](char/model.md#共用色板) · [脸型与仪态资源](char/model.md#脸型与仪态资源) · [衣物与装备部位](char/model.md#衣物与装备部位) |
| [角色转化](char/transformation.md) | `char.transformation` | [动物转化共存](char/transformation.md#动物转化共存) · [自定义转化](char/transformation.md#自定义转化) · [配置字段](char/transformation.md#配置字段) · [选项提示](char/transformation.md#选项提示)                  |

## 战斗

| 指南                        | 主要入口 | 常用章节                                                                                                                                      |
| --------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| [战斗动作与同伴](combat.md) | `combat` | [战斗动作](combat.md#战斗动作) · [原版警告颜色](combat.md#原版警告颜色) · [同伴行动](combat.md#同伴行动) · [回合与存档](combat.md#回合与存档) |

## 音频

| 指南                 | 主要入口 | 常用章节                                                                                                                                                                  |
| -------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [音频播放](audio.md) | `audio`  | [音频资源](audio.md#音频资源) · [音乐播放](audio.md#音乐播放) · [环境音](audio.md#环境音) · [音效与语音](audio.md#音效与语音) · [播放状态与进度](audio.md#播放状态与进度) |

## 原版数据

| 指南                                     | 主要入口                 | 常用章节                                                                                                                                                                                        |
| ---------------------------------------- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [数据扩展与小贴士](patch/catalog.md)     | `tool.patch`             | [小贴士](patch/catalog.md#小贴士) · [自定义数据接口](patch/catalog.md#自定义数据接口) · [执行阶段](patch/catalog.md#执行阶段)                                                                   |
| [地点、住房与古董](patch/places.md)      | `tool.patch.location`    | [地点与住房](patch/places.md#地点与住房) · [地点图片](patch/places.md#地点图片) · [古董](patch/places.md#古董)                                                                                  |
| [物品与消费](patch/items.md)             | `tool.patch.foodstuff`   | [数据入口](patch/items.md#数据入口) · [食材与菜谱](patch/items.md#食材与菜谱) · [购买与消耗](patch/items.md#购买与消耗) · [渔获与鱼饵](patch/items.md#渔获与鱼饵) · [药柜](patch/items.md#药柜) |
| [特质、成就与成就加成](patch/rewards.md) | `tool.patch.feats`       | [特质](patch/rewards.md#特质) · [成就](patch/rewards.md#成就) · [成就加成](patch/rewards.md#成就加成)                                                                                           |
| [身体文字与图案](patch/markings.md)      | `tool.patch.bodywriting` | [配置字段](patch/markings.md#配置字段) · [文字纹身](patch/markings.md#文字纹身) · [图案纹身](patch/markings.md#图案纹身) · [显示条件与特殊内容](patch/markings.md#显示条件与特殊内容)           |

## 开发工具

| 指南                           | 主要入口    | 常用章节                                                                                                                                                                                                                        |
| ------------------------------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [通用工具函数](tool/values.md) | `utils`     | [函数索引](tool/values.md#函数索引) · [merge / append / cover](tool/values.md#merge--append--cover) · [contains](tool/values.md#contains) · [字节与 Base64](tool/values.md#字节与-base64) · [全局函数](tool/values.md#全局函数) |
| [随机数与种子](tool/random.md) | `tool.rand` | [随机工具选择](tool/random.md#随机工具选择) · [生成器接口](tool/random.md#生成器接口) · [回退与恢复](tool/random.md#回退与恢复) · [保存生成器状态](tool/random.md#保存生成器状态)                                               |
| [数值计算](tool/numpy.md)      | `numpy`     | [数组与坐标轴](tool/numpy.md#数组与坐标轴) · [统计与曲线](tool/numpy.md#统计与曲线) · [矩阵](tool/numpy.md#矩阵) · [随机分布与读档](tool/numpy.md#随机分布与读档)                                                               |

## 可选服务

| 指南                            | 主要入口   | 常用章节                                                                                                                                                            |
| ------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [云存档与模组授权](services.md) | `services` | [云存档](services.md#云存档) · [部署 Worker](services.md#部署-worker) · [加密模组授权](services.md#加密模组授权) · [有效期与失效处理](services.md#有效期与失效处理) |

## 示例约定

| 示例写法                      | 使用位置                        | 说明                                             |
| ----------------------------- | ------------------------------- | ------------------------------------------------ |
| `maplebirch.*`                | `params.script` 指定的脚本      | TypeScript 先编译为 JavaScript                   |
| `<<widget>>`、`<<link>>`      | `tweeFileList` 指定的 Twee 文件 | 可复用的 widget 定义放在带 `[widget]` 标签的段落 |
| `V.myMod`、`$myMod`           | 脚本、Twee                      | 同一个存档变量，初始化时只补缺失字段             |
| `T.value`、`_value`           | 脚本、Twee                      | 当前段落的临时变量                               |
| `setup`                       | 运行时配置                      | 每次重载时重新创建，玩家进度写入 `V`             |
| `Time`、`C.npc`、`<<person>>` | DoL 原版接口                    | 在对应的游戏数据就绪后使用                       |

`myMod`、`SchoolNote` 和 `LibraryClerk` 是示例标识。替换时保持脚本、Twee 和配置文件中的拼写一致。
