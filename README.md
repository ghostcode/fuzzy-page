# Fuzzy Page

一个用滑块控制页面遮罩透明度的 Chrome 扩展。遮罩支持鼠标穿透，页面仍可正常点击、输入和滚动。

## 功能

- **黑 / 白遮罩**：默认黑色，可在弹窗中切换
- **透明度滑块**：0–100%，拖动时所有标签页实时生效
- **四档预设**：轻微 10% / 适中 30% / 重度 60% / 极强 90%
- **完全穿透**：`pointer-events: none`，不阻挡任何页面交互
- **自动保存**：设置存于 `chrome.storage.local`，跨标签页同步
- **效果预览**：弹窗内即时展示当前遮罩的颜色与透明度

## 技术栈

| 层 | 技术 |
|---|---|
| 弹窗 | Vue 3.5 `<script setup>` + TypeScript |
| 构建 | Vite 8 + `@vitejs/plugin-vue` |
| 内容脚本 | TypeScript，esbuild 打包为 IIFE（MV3 内容脚本不支持 ESM） |
| 扩展规范 | Manifest V3 |
| 存储 | `chrome.storage.local` |

## 安装

1. 打开 `chrome://extensions`
2. 开启右上角「开发者模式」
3. 点击「加载已解压的扩展程序」
4. 选择本项目的 `dist/` 目录

`dist/` 是已构建好的产物，无需额外编译即可加载。

## 开发

```bash
npm install          # 安装依赖
npm run dev          # 弹窗本地开发预览
npm run typecheck    # TypeScript 类型检查
npm run build        # 生产构建，输出到 dist/
```

`npm run build` 依次完成：生成 PNG 图标 → Vite 构建弹窗 → esbuild 打包内容脚本。

## 实现原理

内容脚本在页面根节点下注入一层 `position: fixed` 的全屏遮罩，通过修改它的 `background` 与 `opacity` 改变视觉淡化程度。遮罩设置了 `pointer-events: none`，因此不会拦截鼠标事件；同时不改页面自身的样式或布局，滚动与 `position: fixed` 元素行为保持原样。

设置写入 `chrome.storage.local`，内容脚本监听 `onChanged` 实时响应。选择 `local` 而非 `sync`，是因为滑块拖动会产生高频写入，而 `sync` 有写入频率配额。

## 目录结构

```
├── public/
│   ├── manifest.json          # MV3 配置
│   └── icons/                 # 生成的 PNG 图标
├── scripts/
│   ├── build-scripts.mjs      # 内容脚本打包
│   └── generate-icons.mjs     # 图标生成
├── src/
│   ├── content/index.ts       # 遮罩注入与实时更新
│   ├── popup/                 # Vue 弹窗界面
│   └── shared/types.ts        # 共享类型与存储键
├── index.html                 # 弹窗入口
└── dist/                      # 构建产物（可直接加载）
```

## 已知限制

- `chrome://` 页面（新标签页、设置页等）受 Chrome 安全策略限制，内容脚本无法注入
- 黑色遮罩调到 100% 时页面全黑，虽然仍可穿透点击但看不见内容，点扩展图标调回即可
- TypeScript 固定在 6.0.3：vue-tsc 依赖的 Volar 尚不支持 7.x
