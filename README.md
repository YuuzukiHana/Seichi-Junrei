# Seichi-Junrei · 日本冬夏双季圣地巡礼与经典远行手账

[打开旅行手账](https://yuuzukihana.github.io/Seichi-Junrei/)

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](./LICENSE)

打开首页即可浏览巡礼地图。搜索地名或作品，点地图标记查看介绍、打开 Google Maps 导航或用照片制作出框画。冬夏各有 30 天参考行程，在「改出发日」中分别选择日期。行程按新日期计算，季节活动、交通与票价仍以各自资料的有效期为准。

- 联网时使用 [OpenStreetMap](https://www.openstreetmap.org/copyright) 街道图，无需配置地图密钥。弱网和离线时显示本地简图。日本主要铁路及车站可供定位，较详细道路集中在东京与北海道北部。
- 在「使用指南」中选「从稚内去宗谷岬」，或从两部作品的卡片进入第 28 天，查看往返站点和班次。[查看时刻表依据、地图署名与许可](./docs/soya-route.md)
- 每个新标签页首次打开会播放可跳过的电车窗景。启用系统减少动态效果后直接显示地图。

## 核心特性

- **双季 60 天可编排行程工作室**：支持拖拽排序、跨日移动、TSP 最优路线重算、本地持久化与可恢复备份、Compact Wire v1 压缩分享链接与多段二维码回退、ICS 日历与 Google Earth KML 导出。
- **全量实景 POI 与作品索引墙**：覆盖 89 部动漫/文学/音乐巡礼作品与 503 条地点记录（492 处独立地点，11 个兼容别名），支持非破坏性物理实体去重与同址邻近机位切换。
- **冬夏 × 昼夜四态电影美学 + OLED 极夜模式**：配备开场车窗预加载、雪花/萤火虫环境画布、10 套地域车站朱印收集册与 **20 项巡礼百宝箱工具**（含圣地巡礼贴图出框画工坊、音乐圣地专馆、快捷打车与 8 平台分享、铁道靠窗时刻表等）。
- **圣地巡礼贴图出框画工坊**收录 89 个分类、2,748 张透明 WebP 贴图及对应缩略图。从地图点位进入时会置顶关联作品，也可以跨作品搜索角色。拍照或导入照片后，连续点选可叠加多张贴图，支持跨作品、重复添加和本地多选。点画面或下方缩略图选中一张，再拖动、双指缩放、旋转或单独调色。「前移」「后移」可调整遮挡顺序。支持 8 套调色预设与高清 PNG/WebP 导出。
- **网页离线使用**请先联网打开首页的「离线包」。等地图、行程及全部工具显示「已保存」，即可离线重开，直接使用 6 个页面和 20 项工具。基础包包含贴图目录和每个分类的一张原图与缩略图。不支持离线重开的浏览器会显示「仅当前页」。
- **完整贴图库**可在首页「离线包」或出框画工坊中点击「下载全部贴图」。等进度达到 2,748 / 2,748 张后即可断网选图、编辑和导出。全库连同缩略图约 205 MiB，下载时请保留页面。暂停、断网或关闭后可继续下载，已校验的分包会保留。请使用同一浏览器和网站地址，清理网站数据或浏览器释放存储空间后需重新保存。实时街道图、外部导航和第三方服务需要联网。
- **纯本地隐私优先**：所有照片拼图、出框画合成、游记手账与行程数据均在本机完成，照片与行程保留在本机。在线底图、字体和外部导航会向对应服务发出请求。

## 开发与验证（Node.js 24）

```bash
npm ci
npm run dev            # 启动本地开发服务器
npm run typecheck      # TypeScript 严格类型检查
npm run validate:data  # 校验全量 503 POI、89 作品与双季 60 天数据契约
npm test               # 运行 Vitest 单元与回归测试
npm run build          # 构建 GitHub Pages 静态产物（base: /Seichi-Junrei/）
npm run preview        # 本地预览生产构建页面
```

- 目标部署仓库：`YuuzukiHana/Seichi-Junrei`（GitHub Pages 预览地址：`https://yuuzukihana.github.io/Seichi-Junrei/`）
- Android 版使用独立的相对路径构建，随包提供全部 2,748 张离线贴图和缩略图。系统相册或文档选择器负责导出，分享行程时使用公开预览网址。联网更新策略见 [更新说明](./docs/github-ota-update-plan.md)。

## Android 发行版

Android 8.0 及以上系统可以安装。新建工程副本后先运行 `npm ci` 与 `npm run cap:sync`，再从 `android` 目录运行 `./gradlew :app:assembleRelease`。Windows 可运行 `gradlew.bat :app:assembleRelease`。需要 Android SDK 37、Build Tools 36 和兼容的 JDK。发布前使用自己的发行密钥签署 APK。只有同一把密钥签署的新版才能覆盖安装。

网页资源从 [稳定通道](https://yuuzukihana.github.io/Seichi-Junrei/updates/release-manifest.json) 自动检查。移动网络和 Wi-Fi 均可下载签名更新，下一次冷启动才载入。首次内置版本只校验清单，不重复下载。完整资源更新约 213 MiB，下载时请留意流量。发布方法与失败回退见 [Android 更新说明](./scripts/OTA.md)。

## 许可协议（License）

本项目源码采用 **MIT + NO CLAUDE License (`MITNC-1.0`)**（`SPDX-License-Identifier: LicenseRef-MITNC-1.0`），属于 **Source-Available License**（非 OSI 开源协议）。

- 除协议第 2 条定义的受排除方（Anthropic, PBC 及其关联实体、自动化爬虫、训练/评测管线及相关模型产品）外，其余任何个人或实体均享有与 MIT 相同的自由使用、复制、修改、合并、发布、分发、再许可与商业使用权利，且保留文本与数据挖掘（TDM）权利声明。
- 完整权威条款见仓库根目录 [LICENSE](./LICENSE)（原文同步自上游冻结版本 `the-shop/mitnc` `v1.0`）。
- `public/stickers/` 下的压缩贴图资源仅随个人巡礼手账用于非商业预览与离线体验，其对应原作角色版权归原版权方所有。
