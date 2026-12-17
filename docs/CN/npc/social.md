# 人物关系与社交数值

[指南目录](../README.md) · [English](../../EN/npc/social.md)

用 `npc.social.relate` 记录两个人物之间的关系，用 `npc.addStats` 为已命名 NPC 添加社交数值。单次经历和对话选择可以存为[人物记忆](memory.md)。

[人物关系](#人物关系) · [自定义社交数值](#自定义社交数值) · [数值与排列字段](#数值与排列字段) · [boot.json 配置](#bootjson-配置)

## 人物关系

示例给[已保存的普通 NPC](profile.md)添加一条指向罗宾的同事关系。

```javascript
const { social } = maplebirch.npc;
const clerk = 'per:cafe:clerk';
social.relate(clerk, 'Robin', 'cafe:colleague');
const coworkers = social.relations(clerk, 'Robin').includes('cafe:colleague');
```

关系有方向，反向关系需交换前两个参数再写一次。玩家使用 `pc`。在 `relate` 末尾传入 `false` 即可解除这条关系。标签随存档保留，原版恋爱与亲子判定保持不变。

## 自定义社交数值

在 `framework.js` 中声明数值字段。示例为罗宾的社交面板添加进度条，无需重新登记人物。

```javascript
// 声明时只配置字段。原版绘制人物卡时才读取 value 和 requirements。
maplebirch.npc.addStats({
  schoolNoteHelp: {
    default: 0,
    min: 0,
    max: 100,
    position: 2,
    name: '互助',
    value: () => T.npcData.schoolNoteHelp,
    requirements: () => T.npcData.nam === 'Robin',
    minValue: 0,
    maxValue: 100,
    activeIcon: 'img/ui/sym-love.png',
    inactiveIcon: 'img/ui/sym-love-empty.png',
    color: 'teal'
  }
});
```

`addStats` 给所有已命名 NPC 声明同一个字段。`value` 读正在绘制的 `T.npcData`，`requirements` 限制哪张卡可以显示它。原版还会判断人物是否初遇、是否属于重要人物、数值是否大于零。

### 点击时更新数值

把下面的选项放进已确认罗宾在场的剧情里。记忆键首次写入返回 `true`，因此重新进入段落也只能获得一次奖励。

```twee
<<linkreplace "帮罗宾整理讲义">>
  <<if maplebirch.npc.memory("Robin").add("schoolNote:sorted")>>
    <<set C.npc.Robin.schoolNoteHelp to Math.clamp(C.npc.Robin.schoolNoteHelp + 5, 0, 100)>>
    你们把写着日期的讲义按顺序排好。
  <<else>>
    讲义已经排好了。
  <</if>>
<</linkreplace>>
```

> [!TIP]
> 在控制台检查 `C.npc.Robin.schoolNoteHelp`。仍然是 0 就回到点击分支，已经是 5 就去看 `position` 和原版社交卡条件。`min` 和 `max` 只声明范围，实际写入时由模组限幅。

## 数值与排列字段

所有配置字段在类型上均可选，实际使用时应明确提供所需数值和显示信息。

| 字段              | 用途                                                                                 |
| :---------------- | :----------------------------------------------------------------------------------- |
| `default`         | 字段为空时的默认值，省略时为 `0`                                                     |
| `min`、`max`      | 范围元数据，模组修改时可读取；不自动限制当前值                                       |
| `position`        | 加入原版重要人物的状态列表，数值索引从 `0` 开始，也支持 `'first'`、`'last'`、`false` |
| `position: false` | 不自动加入重要人物状态列表，仍登记数值定义                                           |

### 原版社交显示字段

| 字段                         | 用途                                                     |
| :--------------------------- | :------------------------------------------------------- |
| `name`                       | 显示名称                                                 |
| `value`                      | 当前显示值，通常用函数读取 `T.npcData`                   |
| `minValue`、`maxValue`       | 原版进度条的显示范围，与存储范围元数据 `min`、`max` 分开 |
| `activeIcon`、`inactiveIcon` | 完整图标路径，未指定 `inactiveIcon` 时沿用原版描边处理   |
| `color`                      | 原版进度条颜色名，如 `'teal'`                            |
| `iconOrientation`            | 原版图标排列方向，如 `'vertical'`                        |
| `requirements`               | 是否允许显示，不修改数值                                 |

`value`、`name`、图标、颜色、方向和 `requirements` 可用同步函数，在每次卡片处理时求值。判断与显示回调只读取状态，避免因重绘反复修改进度。

## boot.json 配置

静态定义可写在 `params.npc.Stats` 中。以下片段只登记一个不自动展示的数值：

```json
{
  "npc": {
    "Stats": {
      "schoolNoteHelp": {
        "min": 0,
        "max": 100,
        "default": 0,
        "position": false
      }
    }
  }
}
```

此对象放在 `maplebirchAddon` 的 `params` 中，完整结构见 [boot.json 配置](../core/boot.md)。需要动态显示时，在脚本中补充前述 `value`、图标、条件与排列配置。JSON 不能直接写函数，也不会把函数字符串当作显示回调执行。
