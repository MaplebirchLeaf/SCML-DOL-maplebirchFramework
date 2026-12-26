# 身体涂鸦

[指南目录](../README.md) · [English](../../EN/data/markings.md)

`maplebirch.tool.patch.bodywriting` 向原版 `setup.bodywriting` 添加文字或图案。登记后使用固定键查询，显示名称可以单独翻译。

[配置字段](#配置字段) · [文字涂鸦](#文字涂鸦) · [图案涂鸦](#图案涂鸦) · [显示条件与特殊内容](#显示条件与特殊内容) · [boot.json 配置](#bootjson-配置)

## 快速示例

**`framework.js`**

```javascript
maplebirch.tool.patch.bodywriting.add('my_mod_mark', {
  writing: 'My Mark',
  writ_cn: '我的标记',
  type: 'text'
});
```

`writing` 是文字，`writ_cn` 提供中文显示。`my_mod_mark` 在两种语言中保持一致。

## 文字与图案涂鸦

静态配置写入 `addonPlugin[].params.framework`。参见[完整 JSON 与 YAML 示例](overview.md)。

### 登记接口

```javascript
maplebirch.tool.patch.bodywriting.add(key, config);
```

删除条目使用 `maplebirch.tool.patch.bodywriting.delete(key)`。注册操作在初始化时统一应用，也可调用 `maplebirch.tool.patch.bodywriting.apply()` 手动应用。

删除时会同步移除 `setup.bodywriting_namebyindex` 中的索引映射。

#### 基本示例

```javascript
maplebirch.tool.patch.bodywriting.add('my_mod_mark', {
  writing: 'My Mark',
  writ_cn: '我的标记',
  type: 'text',
  gender: 'n',
  lewd: 0
});
```

`key` 是涂鸦的唯一标识，建议带模组名前缀。框架会将它写入配置对象和 `setup.bodywriting_namebyindex` 映射；同键配置会更新已有条目。

> [!NOTE]
> `writing` 与 `writ_cn` 是原版分别使用的英文字段和中文字段，属于纯数据配置，不需要包裹语言宏。

### 配置字段

| 字段       | 类型                          | 必填 | 默认值 | 说明/示例                  |
| ---------- | ----------------------------- | ---- | ------ | -------------------------- |
| `writing`  | string                        | 否   | -      | 英文名称                   |
| `writ_cn`  | string                        | 否   | -      | 中文名称                   |
| `type`     | `'text'` / `'object'`         | 否   | `text` | `text` 或 `object`         |
| `arrow`    | 0 / 1                         | 否   | `0`    | 是否带箭头标记，`0` 或 `1` |
| `special`  | string                        | 否   | `none` | 特殊标记                   |
| `gender`   | `'n'` / `'f'` / `'m'` / `'h'` | 否   | `n`    | 适用性别                   |
| `lewd`     | 0 / 1                         | 否   | `0`    | 是否色情内容，`0` 或 `1`   |
| `degree`   | number                        | 否   | `0`    | 程度/强度                  |
| `featSkip` | boolean                       | 否   | `true` | 是否跳过特征检查           |
| `sprites`  | string[]                      | 否   | -      | 使用的精灵图名称数组       |
| `index`    | number                        | 否   | 自动   | 涂鸦索引，不填时自动生成   |

`gender` 可用值：

| 值  | 说明 |
| :-- | :--- |
| `n` | 通用 |
| `f` | 女性 |
| `m` | 男性 |
| `h` | 双性 |

> [!WARNING]
> 新增条目未指定 `index` 时，框架会自动使用当前最大索引之后的值；更新已有条目时沿用原索引。若显式指定了已被其他条目占用的 `index`，会在 `apply()` 时抛出错误。

### 文字涂鸦

```javascript
maplebirch.tool.patch.bodywriting.add('my_mod_rune_text', {
  writing: 'Rune',
  writ_cn: '符文',
  type: 'text',
  gender: 'n',
  degree: 1
});
```

### 图案涂鸦

```javascript
maplebirch.tool.patch.bodywriting.add('my_mod_phoenix', {
  writing: 'Phoenix',
  writ_cn: '凤凰',
  type: 'object',
  gender: 'n',
  sprites: ['phoenix_left', 'phoenix_right'],
  degree: 3
});
```

> [!IMPORTANT]
> `sprites` 中填写的名称只负责引用图案标识，模组必须自行提供对应的纹身图案资源。

### 显示条件与特殊内容

```javascript
maplebirch.tool.patch.bodywriting.add('my_mod_magic_mark', {
  writing: 'Magic Mark',
  writ_cn: '魔法标记',
  type: 'text',
  special: 'magic',
  gender: 'n',
  lewd: 0,
  degree: 2
});
```

如果需要走原版特征检查，把 `featSkip` 设为 `false`：

```javascript
maplebirch.tool.patch.bodywriting.add('my_mod_restricted_mark', {
  writing: 'Restricted Mark',
  writ_cn: '受限标记',
  featSkip: false
});
```

### boot.json 配置

对象映射写法，_推荐用于一次注册多个条目_：

```json
{
  "framework": {
    "bodywriting": {
      "my_mod_rune_text": {
        "writing": "Rune",
        "writ_cn": "符文",
        "type": "text",
        "gender": "n",
        "degree": 1
      },
      "my_mod_phoenix": {
        "writing": "Phoenix",
        "writ_cn": "凤凰",
        "type": "object",
        "gender": "n",
        "sprites": ["phoenix_left", "phoenix_right"],
        "degree": 3
      }
    }
  }
}
```

也可以引用 `.json`、`.yaml` 或 `.yml` 文件：

```json
{
  "framework": {
    "bodywriting": "data/bodywriting.yaml"
  }
}
```

数组写法也支持，但每一项必须带 `key`：

```yaml
- key: my_mod_rune_text
  writing: Rune
  writ_cn: 符文
  type: text
  gender: n
  degree: 1
- key: my_mod_phoenix
  writing: Phoenix
  writ_cn: 凤凰
  type: object
  gender: n
  sprites:
    - phoenix_left
    - phoenix_right
  degree: 3
```

## 配置与 API 速查

| 字段          | 类型            | 必填 | 默认值 | 说明/示例         |
| ------------- | --------------- | ---- | ------ | ----------------- |
| `bodywriting` | 键值对象 / 数组 | 否   | —      | `bodywriting.add` |

## 常见问题与排错

- 翻译后找不到条目？固定 ID，只本地化显示名。
- 图片不显示？核对 `type: object` 和图片资源。
- 删除后还有旧图案？核对是否运行到应用阶段。
