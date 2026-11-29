# Command Code 主题 · DSH Theme

把 [Command Code](https://commandcode.ai) 官网的视觉语言搬进 DeepSeek Harness：**纯黑画布、1px 直角细边框、Geist 字体、等宽数字、反色选中**。

- 两套主题：深色（默认）与浅色
- 只改配色、圆角、字体与细节质感，不动图标、不改布局
- 字体已内嵌，离线可用

| 深色（默认） | 浅色 |
| --- | --- |
| ![深色](docs/preview-dark.png) | ![浅色](docs/preview-light.png) |

设置 → 通用里的开关与深浅切换：

![设置行](docs/settings-dark.png)

## 安装

```powershell
# 方式一：直接从仓库装
dsh plugin --profile desktop add github:LeisureLak/dsh-cmdc-official-site-theme

# 方式二：本地目录，或打好的 tgz
dsh plugin --profile desktop add "D:\path\to\dsh-theme-commandcode"
```

装完重启 DSH，打开 **设置 → 通用**，在「字号大小」下面会多出一行 **Command Code 主题**：

- 右侧开关：启用 / 关闭（关闭后回到宿主原来的外观）
- 两个方块：切换深色 / 浅色

## 与宿主主题的关系

| 场景 | 行为 |
| --- | --- |
| 首次启用 | 自动应用深色 |
| 在本行点深色 / 浅色 | 立即切换，并记住选择 |
| 在本行关掉开关 | 回到宿主的 light / dark / system |
| 在「外观」行改主题 | 主题开着时会立刻恢复所选变体；想用宿主外观请先关本开关 |

宿主的主题偏好只认 `light` / `dark` / `system`，所以本插件把选择记在 `localStorage`。卸载后宿主自动回到内置主题。

## 设计对照

| 用途 | 深色 | 浅色 |
| --- | --- | --- |
| 画布 | `#000000` | `#ffffff` |
| 卡片 / 浮层 | `#09090b` | `#ffffff` |
| 细边框 | `#222225` | `#e4e4e7` |
| 主 / 次 / 三级文字 | `#fafafa` / `#a1a1aa` / `#8b8b93` | `#09090b` / `#52525b` / `#6b6b73` |
| 圆角 | 全部 `0px` | 全部 `0px` |

细节：Geist / Geist Mono（正文 `ss01`/`cv11`，代码 `ss02`/`ss03`）、`::selection` 反色、细直角滚动条、主按钮白底黑字（浅色相反）、发送键与「预览版」角标压成直角。

配色按 WCAG 校验过：新会话、账号菜单、设置、插件市场、对话页，深浅两套都没有低于 4.5:1 的文字；发送键启用态 19.06:1、禁用幽灵态 5.85:1。

## 开发

```powershell
npm run build   # src/theme.js + src/plugin.js → lib/client.js（内嵌字体）
npm run check   # 校验 lib/client.js 与源码一致
```

- `src/theme.js`：两套 token 表 + 细节样式表
- `src/plugin.js`：注册主题、持久化选择、设置行组件
- `lib/client.js` 是构建产物，仓库里已包含，装上即用；改源码后重新 build 再提交

只覆盖与 DSH 原生调色板不同的 token，未列出的继续沿用宿主的值，DSH 升级新增 token 时不会掉色。

## 字体许可

Geist 与 Geist Mono © Vercel，SIL Open Font License 1.1，字体文件取自 commandcode.ai 官网。
