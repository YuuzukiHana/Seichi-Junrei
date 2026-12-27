# Android 网页资源签名发布

客户端固定检查 [稳定通道清单](https://yuuzukihana.github.io/Seichi-Junrei/updates/release-manifest.json)。1.0.0 和 1.0.1 的内置网页发布序号均为 `1`。两版原生壳的 `versionCode` 分别为 `1` 和 `2`。1.0.1 更换了桌面图标，已安装 1.0.0 的用户可直接覆盖安装。网页包不能更新原生插件、权限或 APK。修改原生壳需要另行签名安装，此版本遇到不兼容的壳版本会跳过该网页包。

## 生成离线发布文件

第 4 版网页资源支持同一张照片叠加多张贴图，兼容原生壳 1 和 2。构建时设置 `VITE_OTA_RELEASE=4` 并运行 `npm run build:android`，不需要重建 APK。客户端在「巡礼地图 → 已保存」显示当前资源版本。后续发布应同步递增环境变量和签名序号。

使用 Node.js 22.2 或更高版本、与目标 APK 对应的 `dist-android` 构建产物、P-256 私钥。Android 公钥资源 `R.string.seichi_ota_key` 使用单行标准 Base64 编码的 DER SPKI。私钥与 Android APK 签名密钥分开保管。脚本不会构建、访问网络或部署。

```text
node scripts/sign-ota.mjs 输入目录 输出目录 发布序号 最低壳版本 最高壳版本 私钥文件或- [--manifest-only]
```

首次建立通道可用以下命令。调用方通过二进制标准输入写入 PKCS#8 DER 并关闭输入流，避免通过命令行、文本管道、日志或临时文件传递密钥内容。

```text
node scripts/sign-ota.mjs dist-android out/updates 1 1 2 - --manifest-only
```

此模式仅允许内置序号 `1`。脚本计算完整归档的散列与大小，仅输出 `out/updates/release-manifest.json`。客户端不会为内置序号请求分片。请选择新的独立输出目录，避免将更新文件放进 `dist-android`、`public` 或下一次构建的输入。

以后发布新版网页包时使用递增序号。以下示例假设已验证网页包兼容两个原生版本。仅支持 1.0.1 时，请将最低壳版本也设为 `2`。

```text
node scripts/sign-ota.mjs dist-android out/updates 4 1 2 -
```

如已有仓库外的私钥文件，也可将最后的 `-` 换成 PKCS#8 DER 或 PEM 文件路径。脚本拒绝覆盖同一序号。先将 `updates/4/part-000.bin` 起的全部分片按原路径放到通道，再更新清单。Pages 构建保留清单指向的版本和其他版本中序号最大的一个。这样可提前放置待发布分片，发布后仍能完成上版下载。历史分片仍在 Git 中。已失败或撤回的序号不可复用。需要回滚内容时，以更高序号签名已知可用的旧构建。

## 客户端如何判定和回退

- 仅访问固定 HTTPS 目录，拒绝重定向。信封包含 `payload` 与 `signature`。两者均为标准 Base64。签名对象是解码得到的原始 ASCII JSON 字节，算法为 SHA256withECDSA，签名编码为 DER。客户端拒绝其他字段顺序、应用 ID、通道、壳版本范围或数值越界。
- 启动约 3 秒后后台检查。只有大于内置序号和本机已暂存最高序号的兼容包会被下载。Wi-Fi 和移动数据均可能下载。当前传输完整静态包，约 212 MiB，按 32 MiB 分片，无增量和断点续传。下载中断不改变现有版本，下次冷启动可重试。
- 验证整个 ZIP 的 SHA-256 与字节数后才解压。只接收受限路径和未压缩的常规条目，核对总大小、文件数和入口脚本。包和解压内容各自上限 320 MiB，最多 12,000 项。暂存目录位于应用内部，完成后原子改名，当前进程不切换。
- 下次冷启动重新验签并检查脚本、样式、网页入口及贴图清单，避免每次启动重读全部 WebP。保持现有 WebView 来源。React 成功挂载并取得当日计划后调用 `SeichiUpdates.ready()`。若 10 秒内未确认则恢复上个稳定包或 APK 内置包，若进程提前退出则下次冷启恢复。失败序号已被消费，不会重复尝试。
- 以 [Android 文件路径安全建议](https://developer.android.com/privacy-and-security/risks/zip-path-traversal) 和 [Android Signature 接口](https://developer.android.com/reference/java/security/Signature) 核对解压边界与算法。上线前可运行 `node --test scripts/test-sign-ota.mjs`。需 JDK 17+，通过 `JAVA_HOME` 或 `PATH` 指定。测试使用临时密钥、真实 Java 校验器和模拟的启动生命周期，不联网也不生成 APK。真机网络、WebView 和正式签名通道仍需单独验收。
