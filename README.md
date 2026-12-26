# Seichi-Junrei · 日本 2027 冬夏双季圣地巡礼与经典远行手账

[打开旅行手账](https://yuuzukihana.github.io/Seichi-Junrei/)

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](./LICENSE)

面向 **2027 冬季（1/22–2/20）与夏季（7/18–8/16）共 60 天** 的日本动漫圣地巡礼、音乐圣地（神椿 / 夜鹿 / 可惜夜）、日本四海观海、名校与经典地标纯静态交互式单页应用（React 18 + TypeScript + Vite + Tailwind CSS + Leaflet + Zustand + PWA）。

## 核心特性

- **双季 60 天可编排行程工作室**：支持拖拽排序、跨日移动、TSP 最优路线重算、本地持久化与可恢复备份、Compact Wire v1 压缩分享链接与多段二维码回退、ICS 日历与 Google Earth KML 导出。
- **全量实景 POI 与作品索引墙**：覆盖 89 部动漫/文学/音乐巡礼作品与 500 处实景坐标点位，支持非破坏性物理实体去重与同址邻近机位切换。
- **冬夏 × 昼夜四态电影美学 + OLED 极夜模式**：配备开场车窗预加载、雪花/萤火虫环境画布、10 套地域车站朱印收集册与 **20 项按需懒加载**的「巡礼百宝箱」工具（含圣地巡礼贴图出框画工坊、音乐圣地专馆、快捷打车与 8 平台分享、铁道靠窗时刻表等）。
- **圣地巡礼贴图出框画工坊**收录 89 个分类、2,748 张透明 WebP 贴图及对应缩略图。从地图点位进入时会置顶关联作品，也可以跨作品搜索角色。支持本机拍照或相册导入、4 层前后遮挡、8 套调色预设、三通道独立调整和高清 PNG/WebP 导出。
- **网页离线使用**时可复用已缓存的贴图。网页版按需加载，首次打开贴图库需要联网。出发前请先点选需要的贴图，让浏览器缓存高清图。仅浏览缩略图不会下载高清图，浏览器清理缓存后需重新加载。
- **纯本地隐私优先**：所有照片拼图、出框画合成、游记手账与行程数据均在本机完成，零云端上传。

## 开发与验证（Node.js 24）

```bash
npm ci
npm run dev            # 启动本地开发服务器
npm run typecheck      # TypeScript 严格类型检查
npm run validate:data  # 校验全量 500 POI、89 作品与双季 60 天数据契约
npm test               # 运行 Vitest 单元与回归测试
npm run build          # 构建 GitHub Pages 静态产物（base: /Seichi-Junrei/）
npm run preview        # 本地预览生产构建页面
```

- 目标部署仓库：`YuuzukiHana/Seichi-Junrei`（GitHub Pages 预览地址：`https://yuuzukihana.github.io/Seichi-Junrei/`）
- 未来 Android APK 联网自动更新架构方案见 [docs/github-ota-update-plan.md](./docs/github-ota-update-plan.md)（当前仅保留方案与纯逻辑决策引擎，尚未接入自动下载，APK 封装另行授权）。

## 许可协议（License）

本项目源码采用 **MIT + NO CLAUDE License (`MITNC-1.0`)**（`SPDX-License-Identifier: LicenseRef-MITNC-1.0`），属于 **Source-Available License**（非 OSI 开源协议）。

- 除协议第 2 条定义的受排除方（Anthropic, PBC 及其关联实体、自动化爬虫、训练/评测管线及相关模型产品）外，其余任何个人或实体均享有与 MIT 相同的自由使用、复制、修改、合并、发布、分发、再许可与商业使用权利，且保留文本与数据挖掘（TDM）权利声明。
- 完整权威条款见仓库根目录 [LICENSE](./LICENSE)（原文同步自上游冻结版本 `the-shop/mitnc` `v1.0`）。
- `public/stickers/` 下的压缩贴图资源仅随个人巡礼手账用于非商业预览与离线体验，其对应原作角色版权归原版权方所有。
