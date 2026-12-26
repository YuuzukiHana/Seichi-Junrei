# Seichi-Junrei Android 联网更新

> **1.0.0 已接入原生更新。** 以 [当前签名协议和发布步骤](../scripts/OTA.md) 与 [客户端实现](../android/app/src/main/java/io/github/seichijunrei/app/SeichiUpdates.java) 为准。稳定通道通过 GitHub Pages 提供 P-256 签名清单，客户端在任意网络检查，先验证包和原生版本，再于下次冷启动试用。普通源码提交只部署预览网页。仅发布新的已签名资源序号才会触发客户端下载。
>
> 下文保留早期设计与 [TypeScript 决策模型](../src/utils/otaUpdatePlan.ts) 的背景，其中示例字段、签名算法和原生升级提示属于早期方案。当前客户端跳过不兼容的壳版本，原生安装需要手动完成。
> - **用户已确认的三项关键策略**：目标仓库 `YuuzukiHana/Seichi-Junrei`；方案 A（2,748 张压缩 WebP 贴图及缩略图共 5,496 文件 / 205.22 MiB 随仓库公开提交，排除 2.71 GB 原始图库）；未来 APK 联网后**自动检查、全网络（Wi-Fi 与蜂窝）自动下载经校验的资源包、下次启动自动生效**，而涉及原生壳层变更的 APK 安装仍须用户本人另行确认。

---

## 1. 核心安全原则：为什么不能直接执行 GitHub 原始源码

让手机端 APK 在联网时“拉取并直接执行 GitHub `main` 分支源码（`.ts/.tsx` 或未校验脚本）”存在三类严重风险：
1. **运行时不可用**：Android WebView 无法直接执行 TypeScript/JSX，必须经过 Vite 编译、分包与资源哈希构建。
2. **安全与供应链风险**：直接拉取未签名/未校验分支代码，一旦中间人劫持、误提交断编译或仓库被篡改，可能导致白屏或恶意脚本注入。
3. **原生层不兼容**：若某次更新改了 Capacitor 原生插件（例如桌面小组件 `SeichiWidgetBridgePlugin.java`、权限清单或系统 API），仅替换网页包会导致 JS 桥接报错甚至闪退。

因此，本项目的自动更新采用**「可信构建产物 + 哈希校验 + 原子切换 + 失败自动回退 + 双层分流（Web 资源 OTA vs 原生 APK 升级）」**架构。

---

## 2. 双层更新路径划分

| 更新层级 | 包含内容 | 更新方式 | 是否需重新安装 APK |
| :--- | :--- | :--- | :--- |
| **A. Web 应用与数据资源层（OTA 热更新）** | React 前端 JS/CSS/HTML、60 天冬夏行程与预算数据、500+ POI / 89 作品索引、百宝箱工具、出框画调色与 UI、新增/修订的离线贴图 WebP 与 `manifest.json` | 联网静默检测 GitHub Releases 可信版本清单 → 后台下载校验压缩包 → 原子切换本地 bundle 目录 → 下次启动生效 | **不需要**（App 内完成） |
| **B. 原生 Android 壳层（APK 整包升级）** | Capacitor 版本升级、`SeichiTodayWidgetProvider` 桌面小组件、`SeichiWidgetBridgePlugin` 原生桥、`AndroidManifest.xml` 权限、Gradle/SDK 升级、应用图标与签名变更 | 对比清单中的 `minNativeVersionCode`：若新版要求更高原生版本，则**拒绝静默热更**，展示更新日志并引导用户从官方 GitHub Releases 下载经同一发布密钥签名的 `.apk` 安装 | **需要**（受 Android 系统签名同源校验保护） |

---

## 3. 可信发布版本链（GitHub Actions → GitHub Releases）

1. **受控触发**：仅当用户明确推送带语义化版本号的受保护 Tag（如 `v1.1.0`）或手动在 GitHub Actions 点击 `workflow_dispatch` 时，才触发正式构建，**不对普通开发提交直接推给手机端**。
2. **构建与双重产出**：
   - **GitHub Pages 静态预览站**：以 `VITE_BASE=/Seichi-Junrei/` 构建并部署预览网页；
   - **Android 离线资源 OTA 包**：以 `VITE_BASE=./` 构建纯相对路径静态包 `seichi-web-bundle-vX.Y.Z.zip`（含 `index.html`、`assets/**`、以及可选的增量贴图清单），避免子路径 404。
3. **可信清单与哈希校验文件（`release-manifest.json`）**：
   发布到固定 HTTPS 端点（例如 `https://github.com/YuuzukiHana/Seichi-Junrei/releases/latest/download/release-manifest.json` 或 `https://yuuzukihana.github.io/Seichi-Junrei/release-manifest.json`），结构示例：
   ```json
   {
     "schemaVersion": 1,
     "channel": "stable",
     "webVersion": "1.1.0",
     "minNativeVersionCode": 10000,
     "publishedAt": "2027-01-10T12:00:00Z",
     "gitCommit": "<40或64位小写十六进制Git提交ID>",
     "bundleUrl": "https://github.com/YuuzukiHana/Seichi-Junrei/releases/download/v1.1.0/seichi-web-bundle-v1.1.0.zip",
     "bundleSha256": "<64位小写SHA-256>",
     "bundleSizeBytes": 2450000,
     "stickerDelta": {
       "manifestSha256": "<64位SHA-256>",
       "deltaZipUrl": "https://github.com/YuuzukiHana/Seichi-Junrei/releases/download/v1.1.0/stickers-delta-v1.1.0.zip",
       "deltaSha256": "<64位SHA-256>"
     },
     "nativeApk": {
       "versionCode": 10000,
       "versionName": "1.0.0",
       "apkUrl": "https://github.com/YuuzukiHana/Seichi-Junrei/releases/download/v1.1.0/Seichi-Junrei-v1.0.0.apk",
       "apkSha256": "<64位SHA-256>"
     },
     "notesZh": [
       "新增京都/镰仓新圣地机位与冬季白皮书票价校准",
       "同步补充贴图库新素材"
     ]
   }
   ```
   - **进阶防篡改**：可叠加 Ed25519 公钥签名（私钥仅存 GitHub Actions Secrets，公钥硬编码在 APK 原生代码中），APK 收到 `release-manifest.json` 先验签再信任 `bundleSha256`。

---

## 4. 手机端联网自动更新、离线可用与数据保留流程

### 4.1 首次安装与无网离线可用
- **首次启动零依赖网络**：APK 安装包出厂内置完整 `public/index.html`、`assets/**` 与经质检压制的全量 `public/stickers/`（`full/*.webp` + `thumb/*.webp` + `manifest.json`）。在飞机、新干线隧道或无网环境下首次打开即可使用 60 天行程、89 部作品、500 点位与贴图出框画全功能。
- **离线静默跳过检查**：启动时若 `navigator.onLine === false` 或请求超时（设定 5 秒短超时），立即静默跳过更新检测，绝不阻塞首屏或弹出报错打扰旅途。

### 4.2 联网自动检查与后台下载
1. 启动完成且首屏可交互 3 秒后（或用户在设置页点击「检查更新」），客户端以 HTTPS 请求固定白名单域名的 `release-manifest.json`（只允许 `github.com` / `objects.githubusercontent.com` / `yuuzukihana.github.io`，拒绝任意跳转域名）。
2. 校验顺序：
   - ① 验证 `schemaVersion` 与白名单 URL；
   - ② （若启用签名）用 APK 内置公钥验证清单 Ed25519 签名；
   - ③ 比较 `webVersion` 与当前已激活版本，若无新版则结束；
   - ④ 比较 `minNativeVersionCode` 与当前 APK 原生 `versionCode`：
     - 若 `minNativeVersionCode > currentNativeVersionCode` → 走 **原生 APK 升级提示**（展示版本说明与官方 Releases 下载链接，不覆盖 Web 包）；
     - 否则进入 **Web 资源 OTA 流程**。
3. **已确认的全网络自动下载与下次启动生效策略**：
   - 按用户已确认的策略（见 `SEICHI_OTA_DEFAULT_POLICY`），检测到已通过域名白名单与 SHA-256 校验的 Web/数据/增量贴图更新后，在 **Wi-Fi 与蜂窝网络下均自动后台下载**至 `ota/staging/`，核验完整性后切换至待生效槽位，**于下次启动自动生效**（不打断当前浏览或编辑）；
   - 若新版抬高了 `minNativeVersionCode`，则拒绝热更覆盖，改为提示用户确认并前往 `YuuzukiHana/Seichi-Junrei` 官方 Releases 下载签名 `.apk` 手动安装。

### 4.3 原子写入与校验失败 / 启动崩溃自动回退
- **绝不原地覆盖正在运行的目录**：
  - APK 内置出厂包位于只读资产区 `builtin/`（永远保留，作为最终兜底）；
  - OTA 下载先写入临时目录 `ota/staging/<webVersion>/`，解压前核验整个 ZIP 的 **SHA-256 === `bundleSha256`**，解压后验证 `index.html` 与关键入口脚本存在；任何一步失败立刻删除 `staging/`，保留当前稳定版本。
- **两阶段健康确认（Boot Watchdog）**：
  1. 切换指针文件 `ota/active.json` 指向 `pendingVersion = webVersion`，保留 `lastGoodVersion`；
  2. 新版本加载后，前端在 `App` 成功挂载并完成核心 store 初始化后 10 秒内调用原生桥 `notifyBundleHealthy(webVersion)`，将其晋升为 `confirmedVersion`；
  3. **自动回退**：如果新版本发生 JS 致命崩溃、白屏、或连续 2 次启动未在超时窗口内上报健康信号，原生启动器自动切回 `lastGoodVersion`（若无则切回出厂 `builtin/`），标记坏版本至黑名单不再重复拉取，并向用户提示「已自动回退到上一稳定版本」。

### 4.4 用户本地数据 100% 保留
- OTA 仅替换静态包文件目录（WebView 加载的 `serverPath`），**保持同一个 WebView Origin**（Capacitor 默认 `https://localhost`），因此以下全部本地数据天然无损保留：
  - `localStorage` 中的 60 天自定义日程排序、酒店/备注修改、撤销/重做历史、导入前自动备份；
  - 已盖章的朱印收集记录与日记手账；
  - 随手记账本、打包清单、OLED 夜景偏好；
  - 本地离线贴图缓存（增量贴图按内容哈希合并，未变更贴图直接复用，不重复下载）。
- 若未来某次数据版本升级涉及存档结构迁移，仍由 `useTravelStore` 的向后兼容迁移层与分享基线指纹机制负责无损升版。

---

## 5. 发布范围

- [GitHub Pages](https://yuuzukihana.github.io/Seichi-Junrei/) 使用仓库中的 2,748 张压缩 WebP 及对应缩略图。原始图库和设备上的旅行照片留在本地。
- 资源更新默认绑定 `YuuzukiHana/Seichi-Junrei`，Wi-Fi 和移动数据都可自动下载，下次启动生效。调用方可显式设置蜂窝流量上限。
- 原生安装始终单独确认。下载器接入、签名和 Android 封装仍待单独授权。
