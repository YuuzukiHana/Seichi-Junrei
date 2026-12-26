# Seichi-Junrei 全站性能与多端适配审查报告

**审查轮次**　第一轮全量静态审查与基础设施优化  
**快照时间**　2026-12-26 16:16:24  
**验收平台**　GitHub Pages、PWA、Android APK 本地 WebView  
**功能保护范围**　冬夏双季、昼夜四套主题、OLED 极夜呈现、8 大 2D 动画、10 套朱印、地图引擎、60 天日程、全量 POI、作品墙及全部百宝箱模块。

## 1. 本轮结论与证据范围

当前最值得优先处理的性能风险有四项。

1. 首页依赖关系尚未建立可验证的体积边界。现有 Vite 分包只显式区分第三方依赖，应用数据与业务组件仍受静态导入关系支配。
2. 地图的大量 Marker 在布局 effect 内同步创建。现有差量更新有效，首次建点、全量筛选和主题切换仍可能占用较长的主线程时间。
3. 粒子 Canvas 已具备后台停帧、减少动态效果和 DPR 上限。下一步应集中处理连续尺寸变化造成的缓冲区重建及粒子数组重置。
4. 现有页面通过 `overflow-x: clip` 限制横向滚动。验收必须同时检查元素实际边界，防止被裁切的按钮、日文标题和价格标签通过页面宽度检查。

### 1.1 可核对的源码事实

| 文件与行号 | 已确认行为 | 审查判定 |
|---|---|---|
| `.codex-logs/perf-audit-snapshot.md:1–8` | 100 个源码文件，共 4,334,181 B，约 4.13 MiB，排行首项 152.6 KB | 源码规模基线 |
| `index.html:2–5` | 默认 `winter-day`，使用 `viewport-fit=cover` | 保留主题和安全区域能力 |
| `index.html:9–14` | 两个字体域名预连接，五个字体家族，19 个字重组合，已有 `display=swap` | 外部字体 CSS 仍在渲染关键路径 |
| `index.html:17–18` | `#root` 与 `/src/main.tsx` 模块入口 | 首屏依赖图追踪起点 |
| `vite.config.ts:6–14` | Android 相对路径、Web 子目录路径和 `@` 别名 | 双端路径契约必须维持 |
| `vite.config.ts:17–21,41–57` | 非 Android 注册 PWA，匹配多类静态文件，单文件预缓存上限 12 MiB | 异步资源仍可能在安装期间全部下载 |
| `vite.config.ts:45–53` | CARTO 瓦片使用 CacheFirst，600 项、30 天 | 需要同时监测实际字节与缓存命中 |
| `vite.config.ts:62–74` | ES2020，关闭 sourcemap，现有 `vendor / map / dnd` 分包 | 应用数据和异步业务边界未明确 |
| `src/styles/global.css:5–29` | 全局字体、固定背景、横向裁切和边框模型 | 保留视觉效果，补充真实溢出检测 |
| `src/styles/global.css:31–46` | 固定和纸纹理和日文竖排 | 排除全局绘制包含和强制横排 |
| `src/styles/global.css:53–86` | 车票背景模糊、阴影、左右各外伸 8px 的缺口 | 卡片外框禁止直接添加绘制包含 |
| `src/styles/global.css:88–108` | 地图瓦片滤镜、主题弹窗和阴影 | SVG 与 Canvas 渲染切换需要像素复查 |
| `src/styles/global.css:125–137` | 系统减少动态效果仅关闭平滑滚动，应用开关将动画时长压至 0.01ms | 本轮补齐两条 CSS 路径 |
| `src/components/map/SeichiMap.tsx:1–26` | 静态导入 Leaflet、样式、全量 POI、状态和地图组件 | 地图入口应整体延迟 |
| `src/components/map/SeichiMap.tsx:41–58` | 双主题瓦片地址、7200ms 单日时长、80ms 状态上报间隔 | 维持播放语义 |
| `src/components/map/SeichiMap.tsx:375–437,524–551` | 关闭按钮 26px、卡片滚动区、双列操作按钮最小高度 33px | 本轮扩大触控区 |
| `src/components/map/SeichiMap.tsx:619–754,758–890` | 共享播放时钟、取消空订阅帧、进度节流 | 保留，补充可见性管理 |
| `src/components/map/SeichiMap.tsx:903–1021,1034–1098` | 铁道与渡轮线路、光晕、分段轨迹和交通工具 | 保留路径层级与动画 |
| `src/components/map/SeichiMap.tsx:1187–1361` | 镜头跟随、分段重建和逐帧坐标更新 | 屏外地图可减少绘制工作 |
| `src/components/map/SeichiMap.tsx:1574–1637` | Marker、Popup、事件绑定、销毁与弹卡测量 | 首次建点存在对象分配成本 |
| `src/components/map/SeichiMap.tsx:1654–1697` | 分字段订阅、行程和筛选结果缓存 | 播放对象与朱印集合仍可缩小订阅范围 |
| `src/components/map/SeichiMap.tsx:1699–1722` | `preferCanvas: false`，地图交互完整开启 | 保留默认渲染器开展对照 |
| `src/components/map/SeichiMap.tsx:1764–1856` | 尺寸观察、窗口监听、帧合并、卸载清理、`map.remove()` | 已有可靠清理基础 |
| `src/components/map/SeichiMap.tsx:1858–1907` | 双主题图层交换，`keepBuffer: 3`，更新间隔 160ms | 需监测请求放大和切换失败 |
| `src/components/map/SeichiMap.tsx:1922–2010` | 依 ID 删除和更新 Marker，以 `visualKey` 判断图标变化 | 全量遍历与同步创建仍在布局阶段 |
| `src/components/map/SeichiMap.tsx:2012–2031,2097–2212` | Popup 尺寸监听与相机定位 | 视口裁剪必须兼容选点跳转 |
| `src/components/map/SeichiMap.tsx:2219–2299` | compact 高度、组件内样式、地图区域、播放面板和 Portal | 触控样式需考虑组件内样式优先级 |
| `src/components/animations/AmbientParticleCanvas.tsx:11–59` | 系统媒体查询、三个节点的应用开关、观察器清理 | 已支持运行中变更 |
| `src/components/animations/AmbientParticleCanvas.tsx:102–193,212–230` | 96×96 精灵缓存，减少动态效果时清空画布 | 保留精灵绘制方式 |
| `src/components/animations/AmbientParticleCanvas.tsx:274–315` | DPR 上限 2，尺寸变更后重建粒子数组 | 优先减少连续重建 |
| `src/components/animations/AmbientParticleCanvas.tsx:490–517` | 隐藏时停止绘制，恢复时重置计时，每帧检测 DPR | 后台停帧已实现 |
| `src/components/animations/AmbientParticleCanvas.tsx:527–549` | 窗口、视觉视口、指针和可见性监听，卸载时清理 | 尺寸事件仍可进一步合并 |

行号按本轮内联文本从第 1 行计数。后续合并使用表中函数名、配置项和选择器重新定位。

快照的文件排行全部显示为 `$rel`，无法把排行中的体积直接归属到具体模块。`src/main.tsx`、百宝箱注册表、实际路由组件、存储实现及图片处理实现未附源码。这些部分采用依赖图、注册表与调用点作为下一轮核对入口，不虚构现有文件名、现有导入关系或已发生的内存泄漏。

本轮交付两个独占文件。新增样式尚需由主入口导入，布局标记由对应组件接入。没有运行构建、TypeScript 编译、浏览器、真机或 APK 测试。以下性能数值分别标明源码事实、理论计算或验收目标。

### 1.2 优先级

| 优先级 | 事项 | 主要影响 | 完成依据 |
|---|---|---|---|
| P0 | 建立 Web 与 Android 两套构建基线 | 所有优化对照 | 原始文件清单、依赖图、计时记录齐全 |
| P0 | 首屏导入闭包与全部 Modal 延迟加载 | JS 解析、FCP、LCP、交互准备时间 | 首屏无非必需组件和完整双季数据 |
| P0 | 字体阻塞消除 | FCP、LCP、离线启动 | 阻断外部字体仍可完整操作 |
| P0 | 七尺寸接入与地图触控修复 | 手机可用性、横向裁切 | 所有指定视口溢出为零 |
| P1 | 精细分包与 PWA 安装流量核算 | 缓存复用、网络并发、APK 解析 | 分包归属明确，离线能力完整 |
| P1 | 地图视口建点与分帧 | 长任务、平移、筛选响应 | 地点集合与交互一致 |
| P1 | Canvas 尺寸事件合并 | 旋转、键盘、视觉视口变化 | 每帧最多一次缓冲区调整 |
| P1 | 图片生命周期和存储保护 | 峰值内存、配额、数据可靠性 | 大图和配额压力测试通过 |
| P2 | 长列表、选择器和回归自动化 | INP、持续集成 | 量化门槛稳定通过 |

## 2. 冷启动与首屏

### 2.1 Google Fonts 关键路径

`index.html:9–14` 已使用 `preconnect` 与 `display=swap`。后者控制字体文件尚未就绪时的文本呈现。外部 `rel="stylesheet"` 仍可能使浏览器等待 CSS 请求。

当前请求涉及 JetBrains Mono、Noto Sans JP、Noto Sans SC、Noto Serif JP 和 Shippori Mincho。19 个字重组合表示请求配置，实际字体文件数量还取决于浏览器返回的字体规则、字符子集和页面内容。

执行顺序如下。

1. 保留 `index.html:9–10` 的预连接，Web 在线模式继续让 `fonts.gstatic.com` 使用 `crossorigin`。
2. 将首屏需要的系统字体回退声明保存在本地 CSS 中，延迟增强字体样式表的应用。字体增强失败时继续使用完整系统栈。
3. 按实际使用字符和字重统计字体请求。核实字体许可后，优先在本地保存关键 WOFF2 字体资源，并声明 `font-display: swap`。
4. 将中文正文、日文正文、明朝体标题和数字字体分开管理。保留现有设计中的日文竖排、字距、等宽数字及中日文字形。
5. 仅对实测参与首屏 LCP 且稳定命中的本地字体做 `preload`，使用正确的 `as="font"`、MIME 和跨域模式。
6. Android 构建不依赖外部字体服务完成首次显示。离线使用本地字体和系统字体栈。
7. 在字体加载前后分别记录标题行数、高度、基线和 CLS。只在取得字体度量后配置 `size-adjust`、`ascent-override` 和 `descent-override`。

推荐回退顺序如下。

| 用途 | 字体顺序 |
|---|---|
| 中文正文 | Noto Sans SC、Noto Sans JP、PingFang SC、Microsoft YaHei UI、system-ui、sans-serif |
| 日文正文 | Noto Sans JP、Hiragino Kaku Gothic ProN、Yu Gothic、Meiryo、Noto Sans SC、sans-serif |
| 明朝体标题 | Shippori Mincho、Noto Serif JP、Yu Mincho、Hiragino Mincho ProN、Songti SC、SimSun、serif |
| 数字、时间及经纬度 | JetBrains Mono、SFMono-Regular、Consolas、Liberation Mono、monospace |

对照测试分别使用正常联网、字体域名连接失败、字体 CSS 延迟 5 秒、字体文件延迟 5 秒和完全离线五组条件。所有条件下，首屏主要文案和导航均应可见并可操作。

### 2.2 首屏依赖边界

从 `index.html:18` 进入 `src/main.tsx`，沿静态 `import`、运行时再导出、状态初始化和模块顶层计算递归追踪。

首屏同步闭包限定在以下职责。

| 同步职责 | 允许内容 |
|---|---|
| React 启动 | React、React DOM、必要调度依赖 |
| 应用外壳 | 主题初始化、基本导航、错误边界、首屏基础样式 |
| Hero | 当前主题首屏视觉与交互必需代码 |
| Atlas | 首屏实际可见的图谱和轻量区域索引 |
| TodayGlance | 当前日期、当前季节和当日摘要 |
| 初始状态 | 当前选择、必要的轻量持久化字段、首屏可用性状态 |

完整线路、全量景点详情、完整双季日程、全部扩展数据、导出引擎、图片处理、拖拽引擎和 Leaflet 引擎应沿用户使用路径加载。

当前 `SeichiMap.tsx:3–6` 一旦到达同步依赖闭包，就会同时引入 Leaflet、Leaflet CSS、`ALL_POIS` 和 `POI_MAP`。只延迟地图 JSX 的显示无法阻止静态导入。

需检查以下常见入口。

- `src/main.tsx` 的静态导入和全局副作用。
- 根应用组件的所有 View、Modal 和 Portal 导入。
- 状态模块顶层的 `ALL_POIS`、双季行程默认值及索引构建。
- `index.ts` 聚合导出造成的跨模块依赖。
- 页面配置数组中直接保存的组件引用。
- 首页缩略数据与完整详情共用的运行时模块。
- `import.meta.glob` 中的 `eager: true`。
- 图标、动画、朱印和百宝箱定义中由静态引用拉入的重型模块。

建议将首屏摘要单独生成到 `src/data/first-screen/`。只包含当前首页所需的结构化摘要、稳定 ID 和轻量绘图数据，保留完整数据的唯一来源。构建时校验摘要与原数据的 ID、日期和关键文本一致。

用户已有行程必须优先恢复。持久化记录未完成读取时，不得用默认季节数据反向覆盖存档。

### 2.3 Route 与 View 延迟加载清单

| 入口 | 加载时机 | 首屏保留内容 | 延迟依赖 |
|---|---|---|---|
| Hero | 首次显示 | 主题、可见内容 | 当前未使用的视觉组件 |
| Atlas | 首次显示 | 实际可见图谱 | 地区详情和完整景点索引 |
| TodayGlance | 首次显示 | 当日摘要 | 完整日程编辑器 |
| 全量景点目录 | 首次打开目录 | 入口、数量与必要索引 | POI 详情、筛选器、列表 |
| 景点详情 | 首次选择地点 | 地点 ID | 关联作品、营业时间、提醒和完整详情 |
| 83 作品墙 | 首次进入作品视图 | 入口和统计 | 完整作品元数据、关联卡片 |
| 作品详情 | 首次展开 | 作品 ID | 全部关联地点和视觉资源 |
| 60 天日程 | 首次进入日程 | 当前日期 | 当前季节完整行程 |
| 行程编辑 | 首次进入编辑模式 | 当前计划 | 编辑器、拖拽依赖、复杂表单 |
| 冬季数据 | 需要完整冬季行程时 | 冬季摘要 | 完整冬季数据和索引 |
| 夏季数据 | 需要完整夏季行程时 | 夏季摘要 | 完整夏季数据和索引 |
| 地图视图 | 主动打开或即将进入可见区域 | 地图外框和保留高度 | `SeichiMap`、Leaflet、地图样式、地理索引 |
| 旅程回放 | 地图加载后按需使用 | 基础地图 | 播放控制及路线计算 |
| 朱印册 | 首次进入 | 数量与收集状态 | 10 套完整印面和展示组件 |
| 盖章面板 | 用户触发盖章 | 当前地点 ID | 对应印面、盖章交互 |
| 百宝箱目录 | 打开百宝箱 | 轻量菜单元数据 | 实际工具组件与数据 |
| 分享与导出 | 用户确认相关动作 | 操作按钮 | 图片合成、编码、下载依赖 |
| 导入与恢复 | 用户打开对应工具 | 文件选择入口 | 解析、验证、恢复流程 |
| 非当前动画 | 对应主题或视图首次激活 | 当前必需效果 | 其余动画实现和资源 |

首页首屏实际可见的内容优先渲染。嵌入式地图接近视口时可以提前准备模块，建议观察距离为 240–360px，并在 `saveData`、低速网络或后台状态下关闭非必要预取。

### 2.4 全部百宝箱 Modal 的独立加载契约

源码快照无法识别全部既有 Modal 的真实名称。以现有百宝箱注册表、路由入口和独立弹窗触发器的稳定 ID 集合为准，生成逐项加载清单。每个实际弹窗有独立动态入口，验收要求覆盖率 100%，唯一入口数量至少 18。

以下为已知职责需要覆盖的触发路径。一个现有弹窗可以承担多个操作，计数以唯一注册 ID 为准。

| 编号 | 触发路径 | 延迟加载职责 |
|---|---|---|
| 01 | 行程存档列表 | 存档读取、排序、管理界面 |
| 02 | 保存行程 | 序列化与保存交互 |
| 03 | 备份导出 | 完整导出数据和文件编码 |
| 04 | 备份导入 | 文件解析和格式校验 |
| 05 | 存档恢复 | 数据差异、确认和恢复事务 |
| 06 | 记账入口 | 账单列表与账目数据 |
| 07 | 新增或编辑账目 | 金额、分类和编辑表单 |
| 08 | 账目汇总 | 汇总计算和已有统计展示 |
| 09 | 日记目录 | 日记索引和浏览界面 |
| 10 | 日记编辑 | 编辑器和草稿状态 |
| 11 | 日记图片 | 图片解码、预览和附件管理 |
| 12 | 相册拼图选图 | 文件选择与多图管理 |
| 13 | 拼图排版 | 布局计算和合成 Canvas |
| 14 | 拼图导出 | 图片编码、分享和下载 |
| 15 | 打包清单 | 清单数据和编辑界面 |
| 16 | 打包状态变更 | 勾选、分类和持久化 |
| 17 | 地点打卡 | 打卡数据和地点状态 |
| 18 | 朱印收集 | 印面、盖章及已有收集流程 |
| 19 | 朱印详情 | 已收集印面和关联信息 |
| 20 | 美食入口 | 美食数据和目录 |
| 21 | 美食详情 | 详情、记录与现有交互 |
| 22 | 其余实际注册工具 | 逐 ID 独立入口和私有数据 |

建议在后续组件接入批次统一使用 `src/components/extras/entries/<稳定ID>.tsx` 作为适配入口。原组件可以继续保留原路径和内部状态契约。入口负责将公共宿主参数转换为已有业务参数。

下列注册模块实现模块级 `React.lazy`、独立 `Suspense` 和完整性校验。Vite 使用默认的惰性 `import.meta.glob`。

```tsx
import * as React from 'react';

export interface ExtraEntryProps {
  onClose: () => void;
}

interface ExtraModule {
  default: React.ComponentType<ExtraEntryProps>;
}

const modules = import.meta.glob<ExtraModule>(
  '/src/components/extras/entries/*.tsx',
);

export const extraModalSlots = Object.entries(modules)
  .map(([source, load]) => {
    const id = source.slice(source.lastIndexOf('/') + 1, -4);
    const View = React.lazy(load);

    function Panel({
      onClose,
      fallback,
    }: ExtraEntryProps & {
      fallback: React.ReactNode;
    }) {
      return (
        <React.Suspense fallback={fallback}>
          <View onClose={onClose} />
        </React.Suspense>
      );
    }

    return {
      id,
      source,
      chunk: `extras-modals-${id}`,
      load,
      Panel,
    };
  })
  .sort((a, b) => a.id.localeCompare(b.id));

export const extraModalById = new Map(
  extraModalSlots.map((slot) => [slot.id, slot] as const),
);

export function auditExtraModalCoverage(
  expectedIds: readonly string[],
) {
  const expected = new Set(expectedIds);
  const actual = new Set(extraModalSlots.map((slot) => slot.id));
  const normalized = new Set(
    extraModalSlots.map((slot) => slot.id.toLowerCase()),
  );

  const missing = [...expected].filter((id) => !actual.has(id));
  const orphaned = [...actual].filter((id) => !expected.has(id));
  const invalid = [...actual].filter(
    (id) => !/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(id),
  );

  if (
    expected.size < 18 ||
    expected.size !== expectedIds.length ||
    actual.size !== extraModalSlots.length ||
    normalized.size !== actual.size ||
    missing.length > 0 ||
    orphaned.length > 0 ||
    invalid.length > 0
  ) {
    throw new Error(
      JSON.stringify({
        expectedCount: expected.size,
        actualCount: actual.size,
        missing,
        orphaned,
        invalid,
      }),
    );
  }

  return extraModalSlots.map(({ id, source, chunk }) => ({
    id,
    source,
    chunk,
  }));
}
```

接入约束如下。

- `expectedIds` 来自现有功能注册源的唯一宿主 ID，合并菜单别名后进行校验。
- 构建审计输出 `id / source / chunk` 三列，逐项与原功能入口核对。
- 注册、排序和校验只读取加载函数，不主动调用全部 `load()`。
- 只有当前打开的工具挂载 `Panel`。关闭后保留现有草稿、状态和恢复行为。
- 弹窗宿主负责遮罩、焦点管理、键盘退出和返回键。异步加载期间依然允许关闭。
- 使用当前业务的真实加载反馈，保持面板尺寸稳定。
- 错误边界提供重试和关闭能力。失败后重新建立对应的惰性组件实例，避免重复使用已经拒绝的 Promise。
- 需要额外业务参数的工具通过原状态源或类型明确的宿主适配层取得，保持原有数据传递能力。
- 只有用户明确表现出使用意图时才进行小范围预热。禁止首次进入百宝箱就同时拉取所有工具。

地图的命名导出可直接采用以下模块级边界。

```tsx
import * as React from 'react';

export const LazySeichiMap = React.lazy(async () => {
  const module = await import('@/components/map/SeichiMap');

  return {
    default: module.SeichiMap,
  };
});
```

地图组件的 `heightClass`、`compact`、`onOpenStampModal` 和全部原有 props 继续由 TypeScript 推断。等待界面使用与最终地图相同的可用高度，防止页面跳动。

## 3. Vite 分包与双端缓存

### 3.1 当前配置的风险

`vite.config.ts:68–72` 把 React、React DOM、Framer Motion 和 Zustand 放在同一个 `vendor` 中。首页只要引用 React，就可能一并取得该块中其他模块的代码。

现有 `map` 和 `dnd` 分类能形成独立文件，但其加载时机仍由导入关系决定。

应用资源应同时满足三个条件。

1. 模块存在真实动态导入边界。
2. 构建结果的静态导入闭包不重新包含这些模块。
3. PWA 安装流量和页面执行流量分别核算。

### 3.2 推荐分包函数

调整位置为 `vite.config.ts:66–73`。保留 `base`、构建目标、输出目录、React 插件、PWA 平台判断及路径别名。

下列函数处理 Windows 反斜杠、嵌套 `node_modules`、pnpm 路径、查询参数、虚拟模块、CSS 与资源模块。

```ts
export function manualChunks(id: string): string | undefined {
  if (id.startsWith('\0')) return undefined;

  if (
    /[?&](?:raw|url|worker|sharedworker|inline|commonjs-proxy|commonjs-external)(?:[=&]|$)/.test(
      id,
    )
  ) {
    return undefined;
  }

  const normalized = id.replace(/\\/g, '/');
  const file = `/${normalized.split(/[?#]/, 1)[0] ?? ''}`;

  if (!/\.(?:[cm]?[jt]sx?|json)$/i.test(file)) {
    return undefined;
  }

  const dependencyRoot = '/node_modules/';
  const dependencyAt = file.lastIndexOf(dependencyRoot);

  if (dependencyAt >= 0) {
    const dependency = file.slice(
      dependencyAt + dependencyRoot.length,
    );

    if (
      /^(?:react|react-dom|scheduler|react-is|use-sync-external-store|zustand)(?:\/|$)/.test(
        dependency,
      )
    ) {
      return 'vendor-react';
    }

    if (
      /^(?:framer-motion|motion|motion-dom|motion-utils)(?:\/|$)/.test(
        dependency,
      ) ||
      /^@motionone\//.test(dependency)
    ) {
      return 'vendor-motion';
    }

    if (
      /^(?:leaflet|react-leaflet)(?:\/|$)/.test(dependency) ||
      /^@react-leaflet\//.test(dependency)
    ) {
      return 'vendor-leaflet';
    }

    if (/^@dnd-kit\//.test(dependency)) {
      return 'vendor-dnd';
    }

    if (
      /^(?:html2canvas|html-to-image|dom-to-image|dom-to-image-more|qrcode|qrcode\.react|qr-code-styling|file-saver|jspdf|jszip)(?:\/|$)/.test(
        dependency,
      )
    ) {
      return 'vendor-share';
    }

    return undefined;
  }

  const sourceAt = file.lastIndexOf('/src/');
  if (sourceAt < 0) return undefined;

  const source = file.slice(sourceAt + 5);

  const partition =
    /^data\/(?:itineraries\/)?(pois|winter|summer)\/parts\/([A-Za-z0-9_-]+)(?:\/|\.)/.exec(
      source,
    );

  if (partition) {
    return `data-${partition[1]}-${partition[2]}`;
  }

  if (/^data\/pois(?:\/|\.)/.test(source)) {
    return 'data-pois';
  }

  if (/^data\/(?:itineraries\/)?winter(?:\/|\.)/.test(source)) {
    return 'data-winter';
  }

  if (/^data\/(?:itineraries\/)?summer(?:\/|\.)/.test(source)) {
    return 'data-summer';
  }

  if (/^components\/extras\/_shared\//.test(source)) {
    return 'extras-modals';
  }

  const modal =
    /^components\/extras\/entries\/([A-Za-z0-9][A-Za-z0-9_-]*)\.tsx$/.exec(
      source,
    );

  if (modal) {
    return `extras-modals-${modal[1]}`;
  }

  const privateData =
    /^data\/extras\/by-id\/([A-Za-z0-9][A-Za-z0-9_-]*)\//.exec(
      source,
    );

  if (privateData) {
    return `extras-modals-${privateData[1]}`;
  }

  return undefined;
}
```

构建配置中的目标结构如下。

```ts
build: {
  outDir: isAndroidTarget ? 'dist-android' : 'dist',
  target: 'es2020',
  sourcemap: false,
  cssCodeSplit: true,
  rollupOptions: {
    output: {
      manualChunks,
      onlyExplicitManualChunks: true,
    },
  },
},
```

`onlyExplicitManualChunks` 的可用性需根据项目锁定的 Vite 与 Rollup 版本确认。支持该选项时允许更严格地控制模块归属。旧版构建器保留相同 `manualChunks` 函数，移除不受支持的配置字段，并以输出模块清单复核依赖合并结果。

本节的路径约定覆盖当前已知 `src/data/pois/` 和后续划分的季节、扩展目录。接入时依据真实文件路径补齐目录匹配，并通过模块归属审计确认每条规则命中。

### 3.3 分包职责和触发条件

| 块名 | 内容 | 首屏要求 | 缓存目标 |
|---|---|---|---|
| `vendor-react` | React、调度器、必要状态依赖 | 允许 | 框架版本稳定时复用 |
| `vendor-motion` | 动画依赖 | 仅当前首屏确实需要时允许 | 独立于数据更新 |
| `vendor-leaflet` | Leaflet 与相关运行库 | 延迟 | 地图首次打开 |
| `vendor-dnd` | 拖拽组件依赖 | 延迟 | 行程编辑首次使用 |
| `vendor-share` | 实际安装的导出与分享依赖 | 延迟 | 用户触发对应动作 |
| `data-pois` | 完整景点数据和必要索引 | 延迟 | 与组件更新分离 |
| `data-winter` | 冬季完整行程 | 按当前视图加载 | 冬季数据独立更新 |
| `data-summer` | 夏季完整行程 | 按当前视图加载 | 夏季数据独立更新 |
| `extras-modals` | 经验证复用的轻量弹窗公共组件 | 延迟 | 多工具共享 |
| `extras-modals-ID` | 单一工具入口和其私有数据 | 延迟 | 打开什么加载什么 |

第三方分享库名称属于匹配范围。最终保留项目实际安装、实际使用的依赖，不为分包新增业务依赖。

禁止将所有 Modal 统一返回一个 `extras-modals` 块。那会使第一次打开工具时下载其余工具的完整实现。

对于超过预算的 `data-pois`，进一步按地区组织 `parts` 子模块，采用地区索引与详情的两级读取。地图首次打开仍应能取得完整的轻量坐标集合，确保全国视图、筛选数量和镜头范围准确。

冬夏数据可按现有日程分段组织。跨日规划、全程回放及完整导出需要的全部数据必须在对应操作开始前就绪。

### 3.4 GitHub Pages

保留 `vite.config.ts:9` 的 `/Seichi-Junrei/`。

- 通过构建 manifest 追踪入口与动态依赖，检查生成路径均能在子目录下访问。
- 保留内容哈希命名。改变一个扩展工具时，不应无故改变框架、地图和另一季数据文件的哈希。
- 实测 `PerformanceResourceTiming.nextHopProtocol`，确认线上实际协议。
- 对首屏静态模块使用 Vite 生成的预加载关系。
- 不将全部异步块写入首页 `modulepreload`。
- 监测每次打开工具的请求链深度，优先减少依次等待的串行请求。
- 对同一用户操作必然共同使用且很小的模块进行合并，避免过多微小请求。
- 导出引擎和图片编码依赖保留独立动作边界。

### 3.5 PWA 安装与更新

`vite.config.ts:41–43` 当前使用以下匹配范围。

```ts
globPatterns: ['**/*.{js,css,html,svg,png,json,woff2}']
```

该配置可能让所有动态 JS 进入预缓存清单。页面首屏执行量可以下降，首次安装阶段仍可能下载完整应用。

保留完整离线功能的实施顺序如下。

1. 先建立页面首屏、Service Worker 安装、离线可用三个独立时间点。
2. 在首页主要交互就绪后安排注册，空闲调度必须带最晚执行时间。
3. 保留全部离线必需资源，并输出每类资源的预缓存文件数与字节数。
4. `maximumFileSizeToCacheInBytes` 是单文件限制，另行记录整份预缓存清单的总量。
5. 如引入 WebP、AVIF 或其他图片格式，核对离线清单是否包含实际使用的本地资源。
6. 动态导入失败时区分断网、缓存版本不一致和资源不存在。保留未保存草稿，向用户提供明确的重试或更新入口。
7. 复查 `registerType: 'autoUpdate'` 期间正在编辑的日程、记账和日记，避免应用更新造成未保存数据损失。
8. 验证已完成安装的用户在断网后仍可进入全部既有本地模块。在线瓦片和外部导航分别记录网络依赖状态。

### 3.6 Android APK

保留 `vite.config.ts:6,9,17–19,59–65` 的平台分支、`./` 路径与 `dist-android`。

- 不在 Android 版本中引入 Web 端 Service Worker 注册。
- 检查每个动态 import 对应的 JS 和 CSS 均被实际打包进 APK。
- 验证路径解析与 Android 资产宿主一致，禁止写死 `/Seichi-Junrei/assets/`。
- 单独记录 APK 压缩体积、解包后 Web 资源体积、JS 原始体积、解析执行时间。
- 使用 WebView 真机测试本地首次打开、完全退出后重启、前后台切换和进程回收恢复。
- 局部异步加载以降低首屏解析负载为主要目标。过多微小文件增加本地文件读取、模块解析与调度成本。
- 保留设备返回键、文件选择、分享、下载、离线存档及所有现有原生桥接行为。

## 4. 图片、Canvas 与地图

### 4.1 首页和卡片图片

当前内联文件未包含全部图片组件。下一轮从 `img`、`picture`、CSS `background-image`、动态图片导入和用户附件引用定位实际调用点。

| 图片类别 | 加载方式 | 尺寸预留 | 质量保护 |
|---|---|---|---|
| 实测 LCP 主图 | `loading="eager"`，必要时 `fetchPriority="high"` | 明确宽高或比例 | 使用匹配屏幕的高质量资源 |
| 首页其他可见图 | 默认优先级 | 明确宽高 | 保持原始构图 |
| 屏外卡片图片 | `loading="lazy"`、`decoding="async"` | 明确比例 | 响应式资源 |
| SVG 图谱和朱印 | 按组件边界加载 | 保持 `viewBox` | 保留路径、滤镜、文字和线条 |
| 相册和日记图片 | 打开后按需解码 | 读取元数据建立比例 | 原始附件与预览分离 |

响应式图片优先采用 `srcset` 和 `sizes`，据实际卡片列宽生成资源。首屏只给明确的 LCP 候选设置高优先级。

禁止全局给所有图片设置固定高度、强制 `object-fit: cover` 或给 Leaflet 瓦片设置统一最大宽度。

### 4.2 Leaflet 瓦片

定位点为 `SeichiMap.tsx:41–47,1858–1907` 和 `vite.config.ts:45–53`。

现有参数如下。

| 参数 | 当前值 | 对照组 |
|---|---|---|
| `tileSize` | 256 | 保持 256 |
| `keepBuffer` | 3 | 手机测试 2，桌面保留 3 |
| `updateWhenIdle` | false | 手机测试 true |
| `updateWhenZooming` | true | 手机测试 false |
| `updateInterval` | 160ms | 非空闲模式测试 200–250ms |
| `crossOrigin` | anonymous | 保持 |
| 瓦片子域 | abcd | 保持并记录实际连接复用 |
| 缓存数量 | 600 | 根据实际存储字节与命中率调整 |
| 缓存天数 | 30 天 | 核对服务条款和实际存储压力 |

`keepBuffer` 控制视口附近既有瓦片的保留范围。它不能直接表示主动预加载了三圈瓦片。

实施要求如下。

- 地图容器尚未可见且无用户主动打开意图时，不启动瓦片请求。
- 保持现有昼夜瓦片 URL、来源署名和有效缩放区间。
- 保留旧图层直到新图层达到可显示条件。
- 记录 `tileloadstart`、`tileload`、`tileerror`、`tileunload` 和图层 `load`。
- 图层 `load` 触发时核对成功瓦片数量，避免全部失败后移除仍可见的旧图层。
- 快速连续切换冬夏和昼夜时，只有最新请求的图层可以提交。
- 卸载和主题切换时解除旧图层监听并清理尚未提交的图层。
- 不开展全国范围瓦片批量下载。预取仅限许可范围内、用户即将访问的区域。
- 对比相同路线的请求数量、下载字节、有效命中、地图空白持续时间和峰值内存。

### 4.3 Marker 分帧与视口裁剪

`SeichiMap.tsx:1574–1618` 为每个地点创建 Marker、宿主 DOM、Popup 及监听器。

`SeichiMap.tsx:1922–2010` 已有基于地点 ID 的删除和基于 `visualKey` 的更新。新增成本主要来自首次建点及大量图标同时变化。

建议按以下顺序实施。

1. 保留 `visibleSpots` 的完整筛选语义，并建立 `Map<string, Spot>`。
2. 使用 `map.getBounds().pad(0.2)` 计算可绘制区域。视口边界外保留缓冲，减少边缘反复增删。
3. 由 `moveend`、`zoomend`、筛选变化和尺寸变化更新候选 ID 集合。
4. 正在显示 Popup、当前选中和键盘已聚焦的地点进入保留集合。
5. 先创建用户选择的地点和当前视口中心附近的地点。
6. 剩余创建任务按帧处理，每批最多 24 个，同时限制主线程工作时间为 4ms，任一条件先到即让出。
7. 为每次任务分配递增版本号。新筛选、切季或卸载发生后立即使旧批次失效。
8. 一次只维护一个待执行建点帧，卸载时调用 `cancelAnimationFrame`。
9. 单纯变更选中状态时只更新前后两个地点的视觉信息。打卡变更优先按受影响的 ID 更新。
10. 继续使用已有 `removeMarker` 清理 `closePopup`、`unbindPopup`、`remove` 和 `off`。

`SeichiMap.tsx:2135–2152` 的选点镜头逻辑依赖 `scene.markers.has(spot.id)`。引入视口裁剪时应同步改为根据完整筛选集合判断可定位性。先定位，再优先建立目标 Marker，防止远距离选点失效。

`SeichiMap.tsx:1948–2008` 中的 `aria-expanded` 当前与图标变更共享条件。如果地点原先已处于选中状态，弹窗开关可能没有改变 `visualKey`。后续将展开状态写入与图标重建解耦。

视口裁剪只影响 Leaflet 图层实例数量。筛选结果数、全国地点集合、路线计算、搜索、作品关联、地图区域说明和无障碍地点访问继续使用完整数据。

### 4.4 SVG 与 Canvas 路线渲染

`SeichiMap.tsx:1710` 当前使用 `preferCanvas: false`。

`L.DivIcon` Marker 保持 DOM 渲染。切换 `preferCanvas` 主要影响 Polyline 等矢量路径。

现有线路包含独立 pane、光晕、虚线、铁道和渡轮分类，以及 `scm-path-traveled` 的夜间滤镜。直接切换全局渲染器存在视觉差异。

验证分三组进行。

| 组别 | 渲染方式 | 保留内容 |
|---|---|---|
| A | 现有 SVG | 完整视觉基准 |
| B | 仅基础路线使用独立 Canvas renderer | 活动轨迹、交通工具、交互 Marker 维持现状 |
| C | 基础和已行驶路线使用独立 Canvas renderer | 显式还原光晕、虚线、层级和夜间效果 |

每个 pane 复用单一 renderer，避免按线段创建 Canvas。路线绘制继续保持 `interactive: false`。

只有在四主题截图、轨迹动画、渡轮虚线、图层顺序和移动端帧时间同时通过时，才采用更快的实现。

### 4.5 地图播放时钟与卸载

现有 `createJourneyClock` 通过 `WeakMap` 共享时钟，并在没有订阅者时取消帧。80ms 上报间隔对应正常连续播放时最高约 12.5 次周期性上报，另有跨日、结束和暂停写回。

保留实时渲染与状态上报分离的结构。

- 将 `document.visibilitychange` 绑定到共享时钟的生命周期。
- 后台停止申请新帧，重置 `previousTime`，记录用户原有播放意图。
- 恢复时从原进度继续。用户主动暂停的状态保持暂停。
- 同页多个地图实例只让可见实例执行路径绘制和相机跟随。
- `renderTravelFrame` 保留当前分段缓存，避免每帧重建全部行驶轨迹。
- 将日期查找由每帧 `findIndex` 改为随 `journey` 更新的日期索引表，保留顺序和空行程判断。
- `useJourneyClock` 最后一个订阅解除时同步解除可见性监听。
- 减少动态效果时维持现有非动画镜头定位和可操作的进度控制。

`SeichiMap.tsx:1830–1856` 已执行以下清理。

- 标记场景失效。
- 断开 ResizeObserver。
- 移除窗口 resize、容器 wheel 和地图 dragstart。
- 取消尺寸更新帧。
- 停止动画并关闭 Popup。
- 删除 Marker 和绑定事件。
- 清除行驶轨迹、交通工具和基础线路。
- 调用 `map.remove()`。
- 释放图层与待定位引用。

新增的 `moveend`、`zoomend`、批处理帧、视口观察、瓦片统计和可见性监听必须进入同一清理责任范围。

### 4.6 地图尺寸更新

`SeichiMap.tsx:1718,1764–1813` 同时启用了 Leaflet 自身 `trackResize`、ResizeObserver 和窗口 resize。

现有 `scheduleMeasure` 已能合并同一帧的外部事件。后续对照关闭 Leaflet 自身 `trackResize`，由一个观察器统一管理。

尺寸更新遵循以下条件。

- 初次挂载必须完成测量。
- 宽高均未变化且没有待定位相机时直接返回。
- 宽高为零时保留待定位信息。
- 从隐藏变为可见时调用 `invalidateSize` 并恢复对应相机。
- 只有实际尺寸变化时更新 `--scm-card-width` 和 `--scm-card-height`。
- 不支持 ResizeObserver 时保留窗口 resize。
- 抽屉、面板展开和设备旋转均纳入验证。

### 4.7 粒子 Canvas

`AmbientParticleCanvas.tsx:274–315,490–549` 已具备以下能力。

- DPR 使用 `Math.min(2, window.devicePixelRatio || 1)`。
- 页面隐藏时取消动画帧。
- 页面恢复时重置前一帧时间。
- 单帧时间差上限 0.05 秒。
- 减少动态效果时清空画布并提前结束 effect。
- 卸载时移除窗口与指针监听。
- 通过预绘制精灵减少逐粒子路径计算。

下一轮重点为减少尺寸重建。

1. 将窗口 resize、`visualViewport.resize`、ResizeObserver 和 DPR 变化统一写入尺寸更新状态。
2. 以现有绘制帧消费尺寸变化，同一帧最多调整一次缓冲区。
3. 页面隐藏时只记录尺寸变化，恢复绘制前同步尺寸。
4. 观察 CSS 布局尺寸，禁止在观察回调中直接循环修改被观察元素的布局宽高。
5. 连续拖动窗口时先检查物理像素尺寸，仅在实际像素宽高变化时重分配缓冲区。
6. 粒子数量变化采用增减方式。原有粒子位置按前后宽高比例迁移，避免每次旋转都重新随机生成全部粒子。
7. 夜间只准备实际需要的星光与散景精灵，冬季白天和夏季白天分别准备对应精灵。
8. 主题切换、应用减少动态效果和组件卸载时释放不再引用的精灵及数组。
9. 保留所有原有粒子类型、颜色、运动方向、光效和交互。

#### DPR 内存计算

单个 RGBA 缓冲区的理论字节数为 `CSS宽 × CSS高 × DPR² × 4`。

| 视口 | DPR | 物理像素数 | 单个 RGBA 缓冲区 |
|---|---:|---:|---:|
| 360×800 | 2 | 1,152,000 | 4.39 MiB |
| 390×844 | 2 | 1,316,640 | 5.02 MiB |
| 390×844 | 3 | 2,962,440 | 11.30 MiB |
| 430×932 | 2 | 1,603,040 | 6.12 MiB |
| 1920×1080 | 2 | 8,294,400 | 31.64 MiB |
| 2560×1440 | 2 | 14,745,600 | 56.25 MiB |

DPR 3 限制到 2 后，理论像素绘制量下降约 55.56%。该收益对应当前源码已经具备的限制。

八个 96×96 RGBA 精灵的理论像素存储合计 288 KiB。实际占用还包括浏览器对象、纹理、合成和额外缓冲区。

### 4.8 相册拼图与日记大图

下一轮定位 `FileReader`、`createImageBitmap`、`Image`、`drawImage`、`toDataURL`、`toBlob`、`createObjectURL` 和 `revokeObjectURL` 的实际调用处。

| 处理阶段 | 初始预算 | 要求 |
|---|---|---|
| 列表预览 | 长边 480px | 独立预览缓存 |
| 日记正文预览 | 长边 1600px | 保留比例和方向 |
| 拼图交互预览 | 长边 2048px，最多约 4MP | 优先控制实时缓冲区 |
| 最终导出 | 保持用户选择的原有导出能力 | 独立于预览尺寸 |
| 透明图片 | PNG 或支持透明度的 WebP | 保留透明通道 |
| 普通照片 | WebP 初始质量 0.84，JPEG 初始质量 0.88 | 以视觉和实际编码结果校准 |

12MP 图片解码后的单个 RGBA 缓冲区约 45.78 MiB。48MP 图片约 183.11 MiB。原始文件压缩体积无法表示实际解码内存。

建议的数据流如下。

1. 验证文件类型、可解码性、像素尺寸和方向。
2. 支持时使用 `createImageBitmap` 的尺寸参数生成目标预览。
3. 回退路径使用图片解码和 Canvas 等比例绘制。
4. 处理 EXIF 方向并避免重复旋转。
5. 多图处理限制同时解码数量，手机初始限制为 1，桌面初始限制为 2。
6. 使用 `toBlob` 或 `OffscreenCanvas.convertToBlob` 生成可存储的二进制结果。
7. 编码完成后核实 MIME 与结果大小。编码失败时保留原始附件和编辑状态。
8. 版本切换时取消旧任务或丢弃过期结果。
9. `ImageBitmap` 使用结束调用 `close()`。
10. 临时 Canvas 不再需要时释放大像素缓冲区及引用。
11. 高分辨率原图和最终导出能力独立保留。

Blob URL 由创建它的资源宿主管理。预览替换、附件删除、组件卸载和失败退出均需要释放。下载文件应在浏览器完成消费后再释放 URL。

可复用的 React 生命周期实现如下。

```tsx
import * as React from 'react';

export function useOwnedObjectUrl(
  blob: Blob | null,
): string | null {
  const [resource, setResource] = React.useState<{
    blob: Blob;
    url: string;
  } | null>(null);

  React.useEffect(() => {
    if (!blob) {
      setResource(null);
      return;
    }

    const url = URL.createObjectURL(blob);

    setResource({ blob, url });

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [blob]);

  return resource?.blob === blob ? resource.url : null;
}
```

该 Hook 用于单一预览宿主。多处共享同一 Blob URL 时由共享资源管理器维护引用计数，在最后一个消费者释放时回收。

## 5. 交互流畅度与长列表

### 5.1 查询与筛选

规模基准采用任务给定的 470+ 景点、83 作品和 60 天日程。正式验收时同时输出当前实际数据条数。

| 场景 | 输入路径 | 后台计算 | 验收条件 |
|---|---|---|---|
| 景点快速搜索 | 受控输入立即更新 | `useDeferredValue`、缓存检索字段 | 输入无明显卡顿，结果最终一致 |
| 作品墙筛选 | 立即反馈选择状态 | `startTransition` 更新筛选结果 | 不重建无关卡片 |
| 日程搜索 | 本地输入状态 | 预计算日期与地点索引 | 保持原始排序和编辑状态 |
| 地图筛选 | 立即更新筛选控件 | 分帧同步 Marker | 数量与完整筛选结果一致 |
| 多字段组合筛选 | 控件即时响应 | 仅对高成本连续计算做 100–150ms 防抖 | 最终一次输入必定生效 |

输入法组合期间不强制提交未完成的文本。处理 `compositionstart` 与 `compositionend`，验证中文拼音、日文假名、汉字混合输入。

`useDeferredValue` 允许 React 调整渲染优先级。耗时的纯 JavaScript 检索仍需要控制计算成本。大索引构建应在数据加载时进行一次。

推荐预计算并缓存地点 ID、中文名称、日文名称、作品名、地区名和现有搜索别名。保持原搜索规则的大小写、标点与语言匹配行为。

### 5.2 屏外渲染

新增 `src/styles/perf-responsive.css` 使用以下组合。

```css
content-visibility: auto;
contain: layout style paint;
contain-intrinsic-size: none auto var(--sj-perf-item-height, 16rem);
```

`none` 保留内联方向宽度计算，`auto` 允许浏览器记忆已经渲染过的实际高度。

推荐标记如下。

| 标记 | 适用元素 | 桌面初始高度 | 手机初始高度 |
|---|---|---:|---:|
| `data-perf-item="work"` | 作品卡片安全内层 | 20rem | 22rem |
| `data-perf-item="poi"` | 景点目录安全内层 | 16rem | 18rem |
| `data-perf-item="day"` | 日程正文安全内层 | 26rem | 32rem |
| `data-perf-item="extra"` | 扩展图鉴安全内层 | 13rem | 15rem |

对于已有 `.work-card`、`.poi-card`、`.day-card`、`.extra-card` 的结构，也可以将 `.perf-card-body` 放在对应卡片的直接安全子元素上。

下列元素保持正常渲染。

- 页面外框和滚动容器。
- 粘性日期标签、顶栏与分组标题。
- `.kippu-card` 外框、阴影及左右缺口。
- Leaflet 地图、图标、Popup、Portal 宿主。
- DnD 拖拽源、拖拽覆盖层及当前测量范围。
- 竖排编辑文字和跨卡片定位的装饰。
- 存在超出自身边界的浮层或焦点提示的内容。
- 当前展开、聚焦或需要精确尺寸的区域。

`content-visibility` 自身也具有包含行为。安全性必须在选择宿主时确认，不能仅通过移除显式 `contain` 解决外溢裁切。

`data-perf-live` 作为解除开关，添加到卡片或其上层作用域即可。拖拽测量、打印以外的图片导出和全量 DOM 截图前启用，得到布局结果后恢复原属性。

打印样式不启用该渲染优化。

高度校准按每类卡片和视口分别采集至少 30 个已渲染样本。更新高度估计时以实际中位数为起点，复查滚动末端和返回原位置时的跳动。单项特殊高度可通过 `--sj-perf-item-height` 设置。

### 5.3 React 与 Zustand

`SeichiMap.tsx:1654–1666` 已使用单字段订阅，`1674–1697` 已缓存路线、当前日程、活动地点、朱印 ID 和筛选结果。

继续检查以下问题。

- 根组件是否使用无 selector 的 `useTravelStore()`。
- 多字段 selector 是否每次返回新对象。
- 列表单元是否订阅完整行程、完整账单或完整朱印集合。
- 弹窗开关是否与整个页面数据订阅位于同一组件。
- 地图播放进度是否造成首页、作品墙和非活动弹窗重新渲染。
- 表单输入是否在每次按键时持久化整个应用状态。
- `React.memo` 子组件是否接收每次渲染重新创建的数组、对象与回调。

实施方法如下。

1. 每个卡片尽量订阅稳定的原子值或对应 ID 的记录。
2. 多字段组合使用项目实际 Zustand 版本支持的浅比较方式。
3. 新建对象的 selector 保持引用稳定，避免外部状态快照循环。
4. 大表单草稿保存在局部状态，依据原有自动保存约定提交变化。
5. 将播放进度订阅移至播放控制器和需要实时更新的组件。
6. `collectedStamps` 变化优先按受影响的地点 ID 更新。
7. 数据计算的依赖只包含实际参与计算的字段。
8. 对大型初始化和索引计算进行性能标记，避免在渲染路径反复执行。

验收使用 React Profiler 对照同一操作前后的提交次数、提交总时间和受影响组件树。切换一个抽屉时，不相关的 470+ 地点卡片和 83 张作品卡片提交次数目标为零。

### 5.4 动画、阴影与合成

`global.css:18–19,31–39,54–61,94–96` 中包含固定背景、和纸纹理、背景模糊和地图滤镜。

这些效果保留原有视觉设计。后续使用浏览器绘制闪烁、图层和性能轨迹定位实际成本。

- 不给全部卡片设置 `will-change`。
- 不对整个页面统一添加 `translateZ(0)`。
- 常规动效优先使用已有 `transform` 与 `opacity` 路径。
- 只有实测受益的短时动画才提前申请合成层，并在结束后释放。
- 对全屏滤镜、固定纹理和 backdrop-filter 分别测量 GPU 占用及滚动绘制面积。
- 任何纹理预绘制方案必须通过四主题和 OLED 极夜截图比较。
- 8 套动画在正常动态模式下完整保留。
- 减少动态效果时同步处理 CSS、JS、Canvas、SVG 动画和 Framer Motion。
- 依赖 `animationend`、`transitionend` 完成卸载的组件，需要有明确的零动画完成路径，确保关闭、返回和焦点恢复正常。

## 6. 内存与本地存储健康

### 6.1 数据分类

| 数据类别 | 推荐位置 | 写入原则 |
|---|---|---|
| 季节、昼夜、减少动态效果 | 轻量 localStorage | 单字段变化时写入 |
| 当前日程选择 | 轻量持久化状态 | 避免逐帧写入 |
| 完整行程存档 | 现有存档兼容层，增长后使用 IndexedDB | 版本化、可恢复 |
| 导入备份 | 文件解析与 IndexedDB 临时事务 | 完整验证后提交 |
| 记账 | 结构化记录 | 按记录更新 |
| 日记正文 | 结构化记录 | 保留草稿及恢复能力 |
| 日记与相册图片 | IndexedDB Blob | 不将大图长期写入同步字符串存储 |
| 打包清单 | 小型结构化记录 | 按变化写入 |
| 打卡和朱印 | 以稳定地点 ID 索引 | 保留时间、季节和日记字段 |
| 美食数据 | 结构化记录 | 按记录更新 |
| 瓦片 | 已有 Cache Storage | 按容量、时间与授权管理 |
| 播放连续进度 | 内存状态 | 暂停或必要时记录有效位置 |

实际键名应由状态模块、`localStorage` 调用点和持久化中间件读取。禁止直接重命名原有存储键或清除未知数据。

### 6.2 配额监控

`localStorage` 的容量限制依浏览器与宿主环境而异。`navigator.storage.estimate()` 反映源级存储估计值，不能精确代表 localStorage 单独剩余空间。

建立两层监测。

1. 枚举当前应用拥有的键，记录键名长度、字符串长度和保守 UTF-16 字节估计。
2. 调用 `navigator.storage.estimate()`，记录 `usage`、`quota` 和可用分类信息。

以下函数返回当前可读取的应用键统计，不修改任何存储内容。

```ts
export interface StorageEntrySize {
  key: string;
  characters: number;
  estimatedUtf16Bytes: number;
}

export interface StorageInspection {
  accessible: boolean;
  entries: StorageEntrySize[];
  estimatedUtf16Bytes: number;
  originUsage: number | null;
  originQuota: number | null;
}

export async function inspectApplicationStorage(
  ownsKey: (key: string) => boolean,
): Promise<StorageInspection> {
  const entries: StorageEntrySize[] = [];
  let accessible = true;
  let originUsage: number | null = null;
  let originQuota: number | null = null;

  try {
    const storage = window.localStorage;

    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);

      if (key === null || !ownsKey(key)) continue;

      const value = storage.getItem(key);
      if (value === null) continue;

      entries.push({
        key,
        characters: value.length,
        estimatedUtf16Bytes: (key.length + value.length) * 2,
      });
    }
  } catch {
    accessible = false;
  }

  try {
    if (navigator.storage?.estimate) {
      const estimate = await navigator.storage.estimate();
      originUsage = estimate.usage ?? null;
      originQuota = estimate.quota ?? null;
    }
  } catch {
    originUsage = null;
    originQuota = null;
  }

  entries.sort(
    (a, b) => b.estimatedUtf16Bytes - a.estimatedUtf16Bytes,
  );

  return {
    accessible,
    entries,
    estimatedUtf16Bytes: entries.reduce(
      (sum, entry) => sum + entry.estimatedUtf16Bytes,
      0,
    ),
    originUsage,
    originQuota,
  };
}
```

监控初始门槛如下。

| 条件 | 响应 |
|---|---|
| 单一同步存储值超过 256 KiB | 记录写入时间并审查结构 |
| 本应用同步字符串保守估算超过 2 MiB | 提示备份并检查附件、重复存档 |
| 源级估计使用率达到 70% | 显示容量提醒 |
| 源级估计使用率达到 85% | 大附件写入前明确显示容量风险 |
| 写入触发 `QuotaExceededError` | 保留原数据和未保存内容，提供导出与容量管理 |
| 访问触发 `SecurityError` | 明确告知当前持久化不可用，保持内存编辑和导出 |
| 存储估计 API 不可用 | 继续使用键统计和实际写入异常处理 |

门槛属于预警设计，实际写入结果具有最终判断权。

### 6.3 写入与迁移

- 同步序列化和写入总时长超过 8ms 时进入专项分析。
- 高频数据合并多次变化，避免每次按键序列化全部存档。
- 暂停、离开编辑器和页面可见性变化时处理剩余草稿。
- 不依赖浏览器退出时才执行唯一一次异步持久化。
- 对导入文件进行版本、结构、ID、数量和附件引用校验。
- 结构化数据迁移使用 IndexedDB 事务。写入完成后读取校验，确认成功再更新版本指针。
- 跨 localStorage 与 IndexedDB 的迁移保留原版本回退入口，处理两个存储介质无法共享原子事务的问题。
- 不在迁移成功前删除旧记录。
- 旧版本备份继续支持导入。
- 多标签编辑通过记录版本和 `storage` 事件识别冲突，保留可恢复内容。
- Android 版本升级必须验证持久化源、数据库版本和原有数据连续性。

### 6.4 内存回归场景

每个场景执行 20 次完整开关循环。

| 场景 | 重点检查 |
|---|---|
| 地图进入与退出 | 地图实例、Marker、Popup、DOM、事件和观察器 |
| 冬夏昼夜循环 | 粒子数组、精灵缓存、旧瓦片图层 |
| 旅程播放与暂停 | 共享时钟、RAF 数量、订阅数量 |
| 日记图片替换 | Blob URL、ImageBitmap、解码缓冲区 |
| 拼图生成与导出 | Canvas、临时 Blob、下载 URL |
| 百宝箱逐项打开 | 重复监听器、未解除的订阅、悬空请求 |
| 导入成功与取消 | 大字符串、临时解析对象和文件引用 |
| 手机横竖屏切换 | 尺寸观察、Canvas 分配、地图图层重建 |

首次加载的模块和稳定缓存允许形成一次性常驻增量。以第 5 次和第 20 次循环回收后的稳定值判断持续增长，同时检查 Detached DOM 和监听器数量。

## 7. 本轮 CSS 接入与多端适配

### 7.1 导入顺序

在 `src/main.tsx` 中找到现有全局样式导入，在其后紧邻位置加入以下导入。

```ts
import './styles/perf-responsive.css';
```

不得重复导入 `global.css`。本轮文件隔离范围未包含 `src/main.tsx`，因此实际启用由入口集成批次完成。

新样式不修改主题颜色、和纸透明度、地图滤镜、朱印配色、既有字体名称、背景图或全站层级。

### 7.2 接入标记

| 标记或选择器 | 放置位置 | 行为 |
|---|---|---|
| `data-perf-shell` 或 `.perf-shell` | 页面内容主容器 | 居中、最大宽度与安全边距 |
| `data-perf-grid="work"` | 作品浏览栅格 | 作品卡片自适应列数 |
| `data-perf-grid="poi"` | 地点目录栅格 | 地点卡片自适应列数 |
| `data-perf-grid="day"` | 日程浏览栅格 | 日期卡片自适应列数 |
| `data-perf-grid="extra"` | 扩展图鉴栅格 | 工具及图鉴自适应列数 |
| `data-perf-item` | 对应卡片的安全内容内层 | 屏外渲染优化 |
| `data-perf-live` | 需要完整布局的区域 | 暂停屏外渲染优化 |
| `data-perf-shrink` | 受长文本挤压的 flex 或 grid 子项 | 允许正确收缩 |
| `data-perf-wrap` | 长标题、长价格、URL 文本节点 | 允许必要的换行 |
| `data-perf-media` | 普通响应式图片 | 保持宽高比例 |
| `data-perf-topbar` | 顶栏布局容器 | 控制间距和换行边界 |
| `data-perf-brand` | 顶栏品牌区 | 紧凑屏保护 |
| `data-perf-nav` | 独立导航轨道 | 单行、局部滚动与焦点留白 |
| `data-perf-actions` | 操作按钮组 | 触控尺寸、间距与换行 |
| `data-perf-hit` | 独立图标按钮或链接 | 最小 44×44px |
| `data-perf-gesture` | 地图以外的专用手势区 | 保留手势所有权 |
| `data-perf-scroll` | 实际滚动节点 | 弹窗滚动隔离 |
| `data-perf-viewport` | 弹窗可视高度容器 | 动态视口及安全区 |
| `data-perf-form` | 表单容器 | 手机输入控件宽度保护 |
| `data-perf-safe="top"` | 顶部安全区宿主 | 刘海及状态栏空间 |
| `data-perf-safe="bottom"` | 底部操作栏 | 手势导航空间 |

`data-perf-grid="day"` 只接入允许栅格化的浏览视图。依赖连续时间轴、粘性标题或 DnD 排序的编辑视图保留既有布局。

`data-perf-nav` 用于纯导航轨道。非 Portal 下拉菜单应放在轨道的外层宿主，避免被局部滚动区裁切。

对于已有宽度、显示方式和栅格工具类，确认布局属性只有一个明确的控制来源，避免相同优先级的重复定义。

### 7.3 七尺寸宽度设计

以下宽度为未扣除浏览器占位滚动条、额外父容器边距和设备特殊安全区时的 CSS 理论值。

| 视口 | 页面基础边距 | 内容宽度 | 栅格间距 | 作品列上限 | POI 列上限 | 日期列上限 | 扩展列上限 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 360×800 | 12px | 336px | 12px | 1 | 1 | 1 | 1 |
| 390×844 | 16px | 358px | 14px | 1 | 1 | 1 | 1 |
| 430×932 | 20px | 390px | 16px | 1 | 1 | 1 | 1 |
| 1280×720 | 24px | 1232px | 16px | 4 | 4 | 3 | 4 |
| 1440×900 | 32px | 1376px | 20px | 5 | 4 | 3 | 5 |
| 1920×1080 | 48px | 1680px | 24px | 6 | 5 | 4 | 6 |
| 2560×1440 | 64px | 1920px | 24px | 7 | 6 | 4 | 7 |

桌面栅格同时使用卡片最小可读宽度和列数上限。实际空间不足时自动减少列数。

2560px 屏幕的主内容上限为 1920px，正常居中时左右各约 320px。全屏环境动画、背景和原有全宽视觉区域继续使用原布局。

### 7.4 1280px 顶栏

- 顶栏间隙收至 8px，导航项间隙收至 6px。
- 导航文字维持单行。
- 导航轨道允许收缩，品牌和主要操作区保持明确边界。
- 不缩放整条顶栏，不统一降低全站字体大小。
- 不隐藏既有功能入口。
- 极端字体放大时允许独立导航轨道滚动，禁止页面级横向滚动。
- 键盘 Tab 导航必须能滚动到并显示完整焦点目标。
- 1280×720 检查导航行数、操作区交叠、Hero 可见面积和弹窗可用高度。

### 7.5 360px 至 430px 手机

- 以单列卡片作为窄屏安全布局。
- 在 flex、grid 子项设置 `min-width: 0`。
- 长日文地名、长 URL 和金额标签允许 `overflow-wrap: anywhere`。
- 保留 `.vertical-jp` 的竖排方向和现有字距。
- 价格、经纬度与车次时间继续使用现有等宽数字。
- 表单使用动态视口高度，验证软键盘弹出后的提交按钮可达性。
- 底部固定操作区应使用已有安全区处理或明确的 `data-perf-safe="bottom"`，避免重复添加安全距离。
- 不设置 `user-scalable=no`，不禁止系统缩放。
- 触控操作使用 `touch-action: manipulation`，保留单指滚动和双指缩放。
- 地图拖动、地图缩放、专用滑块和拖拽手柄保持自身手势规则。

### 7.6 地图弹卡的实际空间计算

`SeichiMap.tsx:1627–1637` 的尺寸计算为以下表达式。

```ts
const cardWidth = Math.max(116, Math.min(296, width - 62));
const cardHeight = Math.max(104, Math.min(335, height - 88));
```

原操作区为两列、两行，最小按钮高度 33px。本轮触控条件下提高到 44px。

两排按钮使用的最小高度为 `44 × 2 + 6 = 94px`，再加正文与操作区的 10px 间距，共 104px。

| 地图实际高度 | 弹卡高度上限 | 扣除操作区后的理论正文高度 |
|---|---:|---:|
| 200px | 112px | 8px |
| 260px | 172px | 68px |
| 340px | 252px | 148px |
| 460px | 335px | 231px |

本轮采用以下处理。

- 正文保留至少 44px 的可读空间。
- 弹卡自身允许纵向滚动，接收小高度下多出的内容。
- 弹卡外层设置滚动隔离，阻止继续传递到页面。
- compact 横屏小高度下使用弹卡整体滚动。
- 关闭按钮实际尺寸扩至 44px，9px 内边距保留约 26px 的可见圆形背景。
- 放大和缩小控件达到 44×44px。
- 保留原地图瓦片尺寸、标记坐标及 `DivIcon` 锚点。

验收必须同时检查详情、导航、加入行程、盖章、关闭、放大、缩小和空结果重置八类控件。

已有地图 Marker 的图形与命中范围需要结合 `mapMarkers` 实际定义检查。不得统一修改 Leaflet 图标盒宽高而破坏地点锚点。

### 7.7 弹窗与滚动穿透

`overscroll-behavior: contain` 仅对实际滚动边界有效。

- 将 `data-perf-scroll` 放在具有真实纵向滚动的内容区。
- flex 弹窗内容区必须允许 `min-height: 0`。
- 关闭弹窗后将焦点恢复到原触发按钮。
- 背景不可交互由原弹窗宿主的焦点和交互管理负责。
- 多层弹窗使用引用计数管理页面滚动锁。
- 锁定前保存页面位置和原有样式，最后一个弹窗退出时恢复。
- Android 返回键先关闭最上层弹窗。
- 不能依靠全局触摸事件阻止所有页面滚动。

### 7.8 减少动态效果

`global.css:125–137` 和新增 CSS 同时兼容以下输入。

- `prefers-reduced-motion: reduce`
- `html[data-reduced-motion="true"]`
- `body[data-reduced-motion="true"]`
- `#root[data-reduced-motion="true"]`

CSS 层关闭动画、过渡和平滑滚动，保持已有定位变换和静态内容。

JS 层仍需逐项验证。

| 动效来源 | 减少动态效果时的行为 |
|---|---|
| AmbientParticleCanvas | 清空并停止连续绘制 |
| 地图镜头 | 使用原有非动画定位 |
| 地图行程 | 保持手动定位和进度控制 |
| Framer Motion | 读取统一偏好并使用立即完成的状态 |
| SVG 内部动画 | 使用静态视觉状态 |
| 朱印交互 | 直接呈现完整落印结果 |
| 弹窗 | 正常打开、关闭及恢复焦点 |
| 其他环境动画 | 停止非必要调度，保留有效内容 |

## 8. 构建体积与实测基线

### 8.1 对照版本

| 版本 | 定义 | 用途 |
|---|---|---|
| A | 本轮样式和后续性能改动接入前的同一业务版本 | 原始基线 |
| B1 | A 接入本轮 CSS 和对应布局标记 | 隔离响应式与渲染层影响 |
| B2 | B1 接入首屏边界、Modal、字体和分包 | 评估加载与解析收益 |
| B3 | B2 接入地图、Canvas、图片和状态优化 | 评估交互与内存收益 |
| B | 最终完整集成版本 | 最终验收 |

每个版本保存 Git 提交号、依赖锁文件摘要、构建器版本、平台目标、浏览器版本、设备型号、屏幕参数和执行时间。

源码快照的 4.13 MiB 只作为源码规模基线。生产构建总体积、gzip 体积、JS Heap、LCP 和 INP 均需要实测。

### 8.2 构建体积采集

Web 与 Android 分别构建，使用相同业务数据和依赖版本。

审计构建可额外启用 Vite 的 `manifest: true`，便于追踪入口和动态导入关系。统计时单独列出审计 manifest 文件，避免改变生产体积口径。

入口静态闭包计算流程如下。

1. 从 manifest 中查找当前 HTML 对应的 `isEntry` 文件。
2. 递归遍历 `imports`。
3. 去重所有访问到的 JS 文件。
4. 收集所有访问模块的 `css`。
5. 单独记录 HTML 中显式引入的本地与外部样式。
6. `dynamicImports` 单独统计，除非其文件通过其他静态路径实际进入首屏。
7. 对照浏览器真实请求和资源使用情况，检查异常预加载。
8. 每个 JS 和 CSS 文件独立使用相同 gzip 级别压缩，再加总字节。

以下函数用于分析 Vite manifest 的入口静态闭包。

```ts
export interface ViteAuditChunk {
  file: string;
  isEntry?: boolean;
  imports?: string[];
  dynamicImports?: string[];
  css?: string[];
  assets?: string[];
}

export type ViteAuditManifest = Record<string, ViteAuditChunk>;

export function collectInitialAssets(
  manifest: ViteAuditManifest,
  entryKey: string,
) {
  const visited = new Set<string>();
  const javascript = new Set<string>();
  const styles = new Set<string>();
  const assets = new Set<string>();
  const dynamic = new Set<string>();

  function visit(key: string): void {
    if (visited.has(key)) return;

    const chunk = manifest[key];

    if (!chunk) {
      throw new Error(`Manifest entry missing: ${key}`);
    }

    visited.add(key);

    if (/\.[cm]?js$/i.test(chunk.file)) {
      javascript.add(chunk.file);
    }

    if (/\.css$/i.test(chunk.file)) {
      styles.add(chunk.file);
    }

    for (const file of chunk.css ?? []) {
      styles.add(file);
    }

    for (const file of chunk.assets ?? []) {
      assets.add(file);
    }

    for (const child of chunk.dynamicImports ?? []) {
      dynamic.add(child);
    }

    for (const child of chunk.imports ?? []) {
      visit(child);
    }
  }

  visit(entryKey);

  return {
    modules: [...visited].sort(),
    javascript: [...javascript].sort(),
    styles: [...styles].sort(),
    assets: [...assets].sort(),
    dynamicEntries: [...dynamic]
      .filter((key) => !visited.has(key))
      .sort(),
  };
}
```

统一使用字节记录原始值，展示时采用 `1 KiB = 1024 B` 和 `1 MiB = 1,048,576 B`。gzip 对照使用级别 9。网络实际传输体积另外保存，区分 gzip、Brotli 和本地缓存。

### 8.3 构建验收表

每轮同时输出 A、B、`B−A` 和 `100 × (B−A) / A`。A 为零时记录绝对差值和新增原因。

以下目标为首轮工程预算。属于正式测量前的验收门槛。

| 指标字段 | A、B 两侧统一采集口径 | B 目标 |
|---|---|---|
| `srcFiles` | 业务源码文件数 | 记录变化，不以文件减少作为收益 |
| `srcBytes` | 业务源码总字节 | A 的现有快照为 4,334,181 B |
| `distBytes` | Web 发布区全部生产文件原始字节 | 无新增资源时不超过 A 的 105% |
| `androidDistBytes` | Android Web 资源全部原始字节 | 无新增资源时不超过 A 的 105% |
| `apkBytes` | 同一签名、同一构建类型的 APK 文件大小 | 按原生与 Web 资源分别解释差值 |
| `entryJsRaw` | HTML 对应入口 JS 原始体积 | ≤ 220 KiB |
| `entryJsGzip` | 单入口文件独立 gzip | ≤ 65 KiB |
| `initialJsGzip` | 静态导入闭包 JS gzip 去重总和 | ≤ 180 KiB |
| `initialCssGzip` | 静态闭包本地 CSS gzip 去重总和 | ≤ 45 KiB |
| `initialLocalGzip` | 本地首页 HTML、JS 和 CSS gzip 总和 | ≤ 240 KiB |
| `initialJsCount` | 首屏静态 JS 文件数量 | ≤ 8 |
| `initialCssCount` | 首屏本地 CSS 文件数量 | ≤ 3 |
| `allJsChunks` | 全量生成 JS 块数 | 逐项列出新增块的动态职责 |
| `allCssChunks` | 全量生成 CSS 块数 | 检查重复样式与碎片化 |
| `largestJsRaw` | 最大单 JS 块原始体积 | ≤ 500 KiB |
| `largestJsGzip` | 最大单 JS 块 gzip 体积 | ≤ 160 KiB |
| `largestCssGzip` | 最大单 CSS 块 gzip 体积 | ≤ 45 KiB |
| `initialUnusedExtras` | 首屏提前执行的非当前工具数 | 0 |
| `initialUnusedSeasons` | 首屏提前执行的非当前季节完整数据块数 | 0 |
| `modalCoverage` | 实际独立弹窗入口数除以既有唯一入口数 | 100%，且至少 18 个 |
| `precacheBytes` | Workbox 构建清单中所有文件去重总字节 | 独立记录，不并入页面 JS 执行量 |
| `precacheCount` | Workbox 预缓存项数量 | 离线必需资源覆盖率 100% |
| `duplicateFrameworks` | 构建图中重复 React、Leaflet 运行库实例数 | 0 |

出现新增本地字体、图像格式或业务数据增长时，单列新增资源字节并进行同口径对照，避免为压低总体积破坏离线能力。

## 9. Playwright 冷启动、交互与内存验收

### 9.1 运行条件

使用生产构建和固定浏览器版本。每个测试组保存设备像素比、CPU 限速、网络条件、缓存状态和主题。

| 组别 | CPU | 下行 | 上行 | 延迟 | 缓存 |
|---|---:|---:|---:|---:|---|
| 桌面标准 | 1× | 10 Mbps | 5 Mbps | 40ms | 全新浏览器上下文 |
| 手机标准 | 4× 限速 | 1.6 Mbps | 750 Kbps | 150ms | 全新浏览器上下文 |
| 桌面本地 | 1× | 本地资源 | 本地资源 | 本地环境 | 冷启动及二次进入分测 |
| Android 真机 | 真实设备 | 本地资产及实际外部网络 | 实际网络 | 实际网络 | 冷启动及进程恢复分测 |
| PWA 首次安装 | 对应设备条件 | 对应设备条件 | 对应设备条件 | 对应设备条件 | 允许注册 Service Worker |
| PWA 已安装离线 | 对应设备条件 | 离线 | 离线 | 离线 | 保留此前完整安装缓存 |

页面冷启动组使用新上下文并阻止 Service Worker 干预。PWA 组独立运行并允许实际注册。

相同视口、主题和测试条件下，A、B 各采集 20 次有效冷启动。交替执行 A、B，减少设备温度和网络时间变化偏差。

- 保存每次原始结果。
- 输出中位数、P75、P95 和极值。
- 百分位统一采用最近秩法。
- 导航失败、资源错误和超时单独计入失败率。
- 页面失去前台可见性的样本重新采集并记录原因。
- 性能运行与全量 DOM 测量、截图、Heap Snapshot 分开进行。
- 不在性能采样时遍历所有未渲染卡片的矩形。

### 9.2 冷启动采集函数

以下 JavaScript 可由 Playwright 测试宿主直接调用。每次传入全新的 `page` 和目标发布 URL。

```javascript
export async function measureColdNavigation(page, url) {
  await page.addInitScript(() => {
    if (window !== window.top) return;

    const observers = [];
    const longTasks = [];
    const supported = new Set(
      typeof PerformanceObserver === 'undefined'
        ? []
        : PerformanceObserver.supportedEntryTypes || [],
    );

    let lcp = null;
    let lcpElement = null;
    let hidden = document.hidden;
    let cls = 0;
    let sessionValue = 0;
    let sessionStart = 0;
    let previousShift = 0;

    function observe(type, accept) {
      if (!supported.has(type)) return;

      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          accept(entry);
        }
      });

      observer.observe({ type, buffered: true });
      observers.push({ observer, accept });
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) hidden = true;
    });

    observe('largest-contentful-paint', (entry) => {
      lcp = entry.startTime;

      const element = entry.element;

      lcpElement = element
        ? [
            element.tagName.toLowerCase(),
            element.id ? `#${element.id}` : '',
          ].join('')
        : null;
    });

    observe('longtask', (entry) => {
      longTasks.push({
        startTime: entry.startTime,
        duration: entry.duration,
      });
    });

    observe('layout-shift', (entry) => {
      if (entry.hadRecentInput) return;

      if (
        sessionValue > 0 &&
        entry.startTime - previousShift < 1000 &&
        entry.startTime - sessionStart < 5000
      ) {
        sessionValue += entry.value;
      } else {
        sessionValue = entry.value;
        sessionStart = entry.startTime;
      }

      previousShift = entry.startTime;
      cls = Math.max(cls, sessionValue);
    });

    Object.defineProperty(window, '__seichiReadColdNavigation', {
      configurable: true,
      value() {
        for (const { observer, accept } of observers) {
          for (const entry of observer.takeRecords()) {
            accept(entry);
          }

          observer.disconnect();
        }

        const navigation =
          performance.getEntriesByType('navigation')[0];

        if (!navigation) {
          throw new Error('Navigation timing unavailable');
        }

        const fcp =
          performance.getEntriesByName('first-contentful-paint')[0]
            ?.startTime ?? null;

        const ready =
          performance.getEntriesByName('app:ready')[0]
            ?.startTime ?? null;

        const resources = performance.getEntriesByType('resource');

        const totalBlocking = longTasks.reduce(
          (sum, task) => sum + Math.max(0, task.duration - 50),
          0,
        );

        return {
          url: location.href,
          observedUntilMs: performance.now(),
          hidden,
          domContentLoadedMs:
            navigation.domContentLoadedEventEnd -
            navigation.startTime,
          loadMs:
            navigation.loadEventEnd -
            navigation.startTime,
          fcpMs: fcp,
          lcpMs: lcp,
          lcpElement,
          appReadyMs: ready,
          cls: supported.has('layout-shift') ? cls : null,
          longTaskCount: supported.has('longtask')
            ? longTasks.length
            : null,
          longTaskMaxMs: supported.has('longtask')
            ? longTasks.reduce(
                (max, task) => Math.max(max, task.duration),
                0,
              )
            : null,
          observedBlockingMs: supported.has('longtask')
            ? totalBlocking
            : null,
          jsHeapBytes:
            performance.memory?.usedJSHeapSize ?? null,
          resourceCount: resources.length,
          observedTransferBytes: resources.reduce(
            (sum, entry) => sum + entry.transferSize,
            0,
          ),
          viewport: {
            width: window.innerWidth,
            height: window.innerHeight,
            devicePixelRatio: window.devicePixelRatio,
          },
        };
      },
    });
  });

  const response = await page.goto(url, {
    waitUntil: 'load',
    timeout: 45000,
  });

  if (response && !response.ok()) {
    throw new Error(`Navigation HTTP ${response.status()}`);
  }

  await page.waitForFunction(
    () => {
      const navigation =
        performance.getEntriesByType('navigation')[0];

      return (
        navigation &&
        navigation.loadEventEnd > 0 &&
        performance.now() >= 15000
      );
    },
    undefined,
    { timeout: 20000 },
  );

  const result = await page.evaluate(() =>
    window.__seichiReadColdNavigation(),
  );

  if (result.hidden) {
    throw new Error('Navigation lost foreground visibility');
  }

  return result;
}
```

采样期间不主动点击页面，避免过早结束 LCP 候选收集。观察时间至少为导航后 15 秒，加载超过 15 秒时记录实际采样时点并判定启动超预算。

跨域资源未开放 Timing-Allow-Origin 时，资源计时中部分传输字段可能为零。网络总体积以浏览器网络记录和构建产物共同核对。

`performance.memory` 属于 Chromium 非标准能力。不能获取时保留不可用状态，使用 CDP `Runtime.getHeapUsage` 或真机调试数据补充，并单独注明口径。

### 9.3 TTI 与可操作时间

TTI 已退出当前主要 Core Web Vitals 指标体系。本项目保留兼容性指标，同时采集更直接的应用可操作时间。

- `app:ready` 在 Hero、Atlas、TodayGlance 已提交，首屏必要状态恢复、主要交互处理器就绪后记录。
- 对首屏导航、主题切换和打开百宝箱开展独立交互测试。
- 记录点击到首次有效视觉反馈的延迟。
- 兼容性 TTI 依据浏览器性能轨迹计算，从 FCP 后寻找持续 5 秒无超过 50ms 主线程任务、在途 GET 请求不超过 2 个的安静窗口，并记录计算口径。
- 上述冷启动函数中的 `observedBlockingMs` 统计整个采样窗口的阻塞时间。正式 TBT 使用统一的 FCP 至交互就绪区间另外计算。
- 首次注册 PWA 产生的请求单独标示，避免与页面本身的交互准备时间混淆。

### 9.4 冷启动验收表

| 指标 | 采集字段或方法 | PC P75 目标 | 手机 P75 目标 |
|---|---|---:|---:|
| DOMContentLoaded | `domContentLoadedMs` | ≤ 1300ms | ≤ 2200ms |
| load | `loadMs` | ≤ 2400ms | ≤ 3500ms |
| FCP | `fcpMs` | ≤ 1200ms | ≤ 1800ms |
| LCP | `lcpMs` | ≤ 2000ms | ≤ 2500ms |
| 应用首屏就绪 | `appReadyMs` | ≤ 1800ms | ≤ 3000ms |
| 兼容性 TTI | 统一性能轨迹 | ≤ 3000ms | ≤ 3800ms |
| TBT | FCP 至统一交互区间 | ≤ 150ms | ≤ 250ms |
| CLS | 会话窗口最大累积偏移 | ≤ 0.10 | ≤ 0.10 |
| 最长主线程任务 | `longTaskMaxMs` | ≤ 100ms | ≤ 150ms |
| JS Heap | `jsHeapBytes` | 不高于 A 的 105% | 不高于 A 的 105% |
| 首屏非必要工具代码 | 请求及执行追踪 | 0 | 0 |
| 首屏非必要瓦片 | 网络记录 | 0 | 0 |
| 首屏运行错误 | pageerror 与未处理拒绝 | 0 | 0 |

若 A 已经优于目标，B 仍需检查回归。核心时间指标相对放大超过 5% 时复测，并依据原始样本分布和执行轨迹定位原因。

### 9.5 INP 与 60fps 验收

交互测试独立于冷启动 LCP 测试。

| 场景 | 测试动作 | 采集内容 |
|---|---|---|
| 搜索 | 连续输入、删除、中文和日文组合输入 | 输入延迟、结果提交时间 |
| 筛选 | 连续切换类别、地区、当日限定 | 主线程任务与结果一致性 |
| 作品墙 | 从首项滚动至末项并返回 | 帧间隔、布局、绘制 |
| 日程 | 展开、收起、切换日期和拖动排序 | INP、提交次数和位置稳定 |
| 地图 | 平移、缩放、选点、打开 Popup | 建点时间和交互延迟 |
| 回放 | 连续播放、暂停、跨日和拖动进度 | 帧间隔、状态上报频率 |
| 主题 | 冬夏昼夜连续切换 | 图层重建、卡顿和视觉完整性 |
| 工具 | 逐项打开、输入、关闭、重新打开 | 首次加载与缓存后响应 |
| 图片 | 添加、替换、删除和导出 | 峰值内存、UI 响应 |
| 返回 | 浏览器返回和 Android 返回键 | 状态恢复、焦点和关闭顺序 |

主要门槛如下。

| 指标 | 目标 |
|---|---:|
| INP P75 | ≤ 200ms |
| 常规按钮点击到反馈 P75 | ≤ 100ms |
| 已加载工具再次打开 P75 | ≤ 100ms |
| 首次打开异步工具的视觉反馈 P75 | ≤ 100ms |
| 常规连续输入处理 P75 | ≤ 50ms |
| 60Hz 环境帧预算 | 16.67ms |
| 连续滚动帧间隔 P95 | ≤ 20ms |
| 超过 25ms 的滚动帧比例 | ≤ 5% |
| 地图分帧建点单批主线程预算 | ≤ 4ms |
| 后台粒子 Canvas 连续绘制帧数 | 0 |
| 减少动态效果时的环境连续绘制帧数 | 0 |
| 20 次场景循环后的持续堆增长 | ≤ 稳定基线的 5% 或 2 MiB，取较大值 |
| 已卸载地图残留实例 | 0 |
| 未释放的已失效 Blob URL | 0 |

交互延迟使用 Event Timing 的 `interactionId` 分组，并结合浏览器性能轨迹分析输入等待、事件处理和下一帧呈现时间。实验室交互结果与真实用户 INP 分开报告。

RAF 帧间隔用于识别调度延迟，浏览器渲染轨迹用于确认实际绘制、合成与丢帧情况。高刷新率设备同时记录实际刷新周期。

## 10. 七尺寸视觉和横向溢出回归

### 10.1 固定设备矩阵

| 编号 | 视口 | 设备条件 | 必查区域 | 横向溢出目标 |
|---|---|---|---|---:|
| M360 | 360×800 | 触控、DPR 3 | 顶栏、价格、日文名、地图小窗、底部操作 | 0px |
| M390 | 390×844 | 触控、DPR 3 | 导航、作品、日程、日记和拼图 | 0px |
| M430 | 430×932 | 触控、DPR 3 | 大屏手机留白、地图、抽屉、输入表单 | 0px |
| P1280 | 1280×720 | 鼠标、键盘、DPR 1 | 紧凑顶栏、Hero、地图和短屏弹窗 | 0px |
| P1440 | 1440×900 | 鼠标、键盘、DPR 1 | 完整标准剧场布局 | 0px |
| P1920 | 1920×1080 | 鼠标、键盘、DPR 1 | 多列卡片、全地图及时间轴 | 0px |
| P2560 | 2560×1440 | 鼠标、键盘、DPR 1 | 内容最大宽度、居中和视觉密度 | 0px |

附加环境包括桌面 DPR 1.25、DPR 2、桌面浏览器 125% 和 200% 缩放、横屏手机、软键盘打开、WebKit、Chromium 和实际 Android WebView。

七种视口分别覆盖冬昼、冬夜、夏昼和夏夜，共 28 个基础组合。OLED 极夜启用状态、正常动态效果、系统减少动态效果和应用减少动态效果分别增加专项回归。

### 10.2 横向溢出检测函数

`global.css:12,21` 已存在横向裁切，单独检查 `scrollWidth` 无法证明所有内容可见。

以下函数同时检查文档宽度、关键布局盒、卡片内容和触控目标。应在独立布局回归测试中执行。

```javascript
export async function inspectResponsiveLayout(page) {
  return page.evaluate(() => {
    const root = document.documentElement;
    const body = document.body;
    const viewportWidth = root.clientWidth;
    const tolerance = 0.5;

    function identify(element) {
      const id = element.id ? `#${element.id}` : '';
      const classes =
        typeof element.className === 'string'
          ? element.className
              .trim()
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 4)
              .map((name) => `.${name}`)
              .join('')
          : '';

      return `${element.tagName.toLowerCase()}${id}${classes}`;
    }

    function visible(element) {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();

      return (
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        element.getClientRects().length > 0 &&
        rect.width > 0 &&
        rect.height > 0
      );
    }

    const layoutSelector = [
      '[data-perf-shell]',
      '.perf-shell',
      '[data-perf-topbar]',
      '[data-perf-grid]',
      '[data-perf-grid] > *',
      '[data-perf-wrap]',
      '[data-perf-viewport]',
      '[data-perf-scroll]',
      '[role="dialog"]',
      '[role="alertdialog"]',
      'dialog[open]',
      '.scm-board',
      '.scm-card',
      '.scm-card-actions',
      '.scm-empty',
    ].join(',');

    const overflow = [];

    for (const element of document.querySelectorAll(layoutSelector)) {
      if (!visible(element)) continue;

      const rect = element.getBoundingClientRect();

      if (
        rect.bottom < 0 ||
        rect.top > window.innerHeight
      ) {
        continue;
      }

      const outsideLeft = Math.max(0, -rect.left);
      const outsideRight = Math.max(0, rect.right - viewportWidth);

      const contentOverflow =
        element instanceof HTMLElement && element.clientWidth > 0
          ? Math.max(0, element.scrollWidth - element.clientWidth)
          : 0;

      if (
        outsideLeft > tolerance ||
        outsideRight > tolerance ||
        contentOverflow > 0
      ) {
        overflow.push({
          element: identify(element),
          outsideLeft,
          outsideRight,
          contentOverflow,
        });
      }
    }

    const targetSelector = [
      '[data-perf-hit]',
      '[data-perf-nav] > button',
      '[data-perf-nav] > a[href]',
      '[data-perf-actions] > button',
      '[data-perf-actions] > a[href]',
      '.scm-card-actions > button',
      '.scm-card-actions > a[href]',
      '.scm-empty button',
      '.leaflet-control-zoom a',
      '.scm-popup a.leaflet-popup-close-button',
      '[role="dialog"] button',
      'dialog[open] button',
    ].join(',');

    const smallTargets = [];

    for (const element of document.querySelectorAll(targetSelector)) {
      if (!visible(element)) continue;

      const rect = element.getBoundingClientRect();

      if (
        rect.bottom < 0 ||
        rect.top > window.innerHeight
      ) {
        continue;
      }

      if (
        rect.width < 44 - tolerance ||
        rect.height < 44 - tolerance
      ) {
        smallTargets.push({
          element: identify(element),
          width: rect.width,
          height: rect.height,
        });
      }
    }

    return {
      viewportWidth,
      viewportHeight: root.clientHeight,
      documentOverflow: Math.max(
        0,
        root.scrollWidth - root.clientWidth,
        body.scrollWidth - body.clientWidth,
      ),
      overflow,
      smallTargets,
    };
  });
}
```

执行要求如下。

- 按首屏、中部、末尾和返回原位置分别采集。
- 对弹窗、抽屉、地图 Popup 和编辑模式分别采集。
- 先记录真实页面状态，再对被 `overflow-x: clip` 覆盖的区域做定向检查。
- 单独检查导航轨道的首尾入口是否均能访问。
- 地图瓦片、离屏绘制的 SVG 图形和变换中的地理图层使用各自的地图边界测试。
- 检查长文本节点的 `Range.getClientRects()`，定位文字本身超过可见区域的情况。
- 对触控目标使用中心点和边缘采样检查遮挡，确认目标可以收到真实点击。
- 原生内联正文链接保留自然排版，独立操作链接必须满足触控目标。
- 普通手机与粗指针设备要求独立操作目标达到 44×44px。
- 路线编辑、地图比例尺、来源署名及密集地理点位按各自交互语义开展专项核对。

### 10.3 视觉回归

基准截图与结果截图使用相同种子数据、同一时间、同一季节和相同字体加载状态。

- 等待 `document.fonts.ready` 后采集稳定截图。
- 另采集字体尚未下载时的首屏截图。
- 固定日期、当前选中地点、收集状态和行程计划。
- 静态布局比较使用统一的减少动态效果状态。
- 动画另行使用录像和浏览器性能轨迹检查。
- 外部瓦片内容变化与本地 UI 分层比较，并保留真实地图联网验收。
- 对每套主题分别检查背景、文字、卡片边框、阴影、和纸、朱印与选中状态。
- 检查车票左右缺口是否完整可见。
- 检查竖排日文标题的方向、字距与边界。
- 检查 OLED 极夜下的深色层级、文字辨识度与地图滤镜。
- 非预期的大面积颜色改变、元素消失、文本被裁切和交互区域遮挡均直接判定失败。

## 11. 分阶段执行与交付

### 第一阶段　建立可重放基线

涉及 `index.html:17–18`、`vite.config.ts:62–74` 和真实入口导入图。

1. 固定业务版本与依赖。
2. 输出 Web 和 Android 生产文件清单。
3. 输出入口静态闭包及所有动态入口。
4. 重建带真实路径的源码体积排行。
5. 采集七尺寸、四主题的基准截图。
6. 采集冷启动与关键交互原始样本。
7. 导出现有全部工具 ID、数据条数、动画和朱印清单。

阶段门槛为性能采样可重复、业务清单完整。

### 第二阶段　接入本轮样式

涉及 `src/styles/perf-responsive.css`、`src/styles/global.css:5–29,53–108,125–137` 和现有入口样式导入位置。

1. 导入新增样式一次。
2. 接入主内容容器、浏览栅格和安全卡片内层。
3. 接入顶栏、操作组、弹窗及表单标记。
4. 核查 Leaflet 组件内样式优先级。
5. 验证 44px 触控目标和小高度地图正文。
6. 检查四主题、OLED、打印、导出和 DnD。
7. 输出 A 与 B1 对照。

阶段门槛为七尺寸文档横向溢出为零，现有功能入口全部可达。

### 第三阶段　减小首屏并完成动态入口

涉及 `index.html:9–14,18`、`src/main.tsx` 真实静态导入、全部 View 与 Modal 注册位置、`SeichiMap.tsx:1–26`。

1. 将字体增强移出首屏阻塞路径。
2. 划分首屏摘要与完整数据。
3. 实施 Route、View 与全部 Modal 的模块级惰性加载。
4. 检查状态初始化、聚合导出和菜单引用。
5. 验证全部独立工具注册数量及覆盖率。
6. 为断网、导入失败和关闭中的异步请求建立完整恢复流程。
7. 重新计算首页静态闭包。

阶段门槛为全部工具覆盖率 100%，非必要地图、拖拽、分享及完整双季数据不提前进入首屏。

### 第四阶段　精细分包和双端构建

涉及 `vite.config.ts:6–21,41–57,62–74`。

1. 替换 `manualChunks` 对象配置。
2. 验证构建器支持的输出选项。
3. 输出每个块的实际模块清单。
4. 检查循环依赖、重复运行库和分包副作用。
5. 复查 PWA 预缓存内容与安装流量。
6. 验证 Web 子目录路径和 Android 相对资源路径。
7. 输出 A 与 B2 对照。

阶段门槛为构建预算通过，GitHub Pages 所有动态入口可访问，Android 所有本地资源可读取。

### 第五阶段　地图与 Canvas

涉及 `SeichiMap.tsx:619–890,903–1098,1574–1637,1699–1907,1922–2212` 和 `AmbientParticleCanvas.tsx:212–315,490–549`。

1. 地图按视口与优先级分帧建点。
2. 保持完整筛选和远距离选点能力。
3. 调整瓦片保留范围与更新时机。
4. 合并地图与粒子尺寸事件。
5. 增加共享播放时钟的后台管理。
6. 对比 SVG 和独立 Canvas renderer。
7. 验证地图卸载、主题切换、窗口旋转和前后台恢复。
8. 检查全部动画和朱印的视觉完整性。

阶段门槛为持续增长、残留监听器与已卸载地图实例检查通过，关键动作帧时间达标。

### 第六阶段　图片、存储和交互

涉及实际相册、日记、备份、记账、打包、打卡、美食与状态持久化调用点。

1. 统一图片解码、预览和对象 URL 生命周期。
2. 建立配额监测、错误处理和可恢复迁移。
3. 拆分高频状态订阅。
4. 对搜索、筛选和列表更新实施优先级调整。
5. 校准卡片高度估计。
6. 进行大图、低容量、重复开关和异常退出测试。
7. 输出 A 与 B3 对照。

阶段门槛为全部存档与原有导入导出能力可用，存储异常不会覆盖有效数据。

### 第七阶段　最终集成验收

完成 A 与最终 B 的统一比较，输出以下结果。

| 交付项 | 必备内容 |
|---|---|
| 构建清单 | 双端原始字节、gzip、文件数与分包归属 |
| 首屏依赖图 | 入口静态闭包、动态入口和提前加载资源 |
| 性能数据 | 每次原始记录、P50、P75、P95、绝对差与相对差 |
| 地图数据 | 瓦片请求、Marker 数量、建点耗时、回放帧时间 |
| 内存数据 | 页面 Heap、循环后稳定值、对象与监听器数量 |
| 存储健康 | 应用键统计、源级使用量、迁移与异常恢复结果 |
| 视觉回归 | 七尺寸四主题截图、OLED 专项、动画录像与差异记录 |
| 功能清单 | 全部工具、8 大动画、10 套朱印、地图及行程功能 |
| PWA 验收 | 首次安装、升级、离线访问与动态入口恢复 |
| APK 验收 | 真机首次启动、资源加载、前后台、返回键和原生能力 |

## 12. 后续每批改动的持续复查规则

每次集成记录对应提交版本和受影响范围，延续同一采集口径。

| 改动类型 | 必须重新执行 |
|---|---|
| 新增百宝箱模块 | 注册覆盖、动态入口、首屏闭包、独立打开与卸载 |
| 新增地图数据 | 样本数量、完整索引、视口建点、筛选、全国镜头 |
| 新增日程数据 | 冬夏数据体积、选择器、完整导出及播放 |
| 新增动画 | 正常与减少动态效果、后台停帧、DPR 和绘制内存 |
| 新增朱印 | 印面完整性、按需加载、盖章、收藏和导出 |
| 修改布局 | 七尺寸横向溢出、触控热区、键盘与四主题截图 |
| 修改字体或图片 | 首屏资源优先级、LCP、CLS、离线显示 |
| 修改 Zustand | 订阅范围、持久化字节、提交次数与旧数据恢复 |
| 修改 Vite 或 PWA | 双端构建、静态闭包、缓存、更新和离线启动 |
| 修改 Android 宿主 | 真机 WebView、资源路径、桥接、文件及返回行为 |

最终通过条件同时包含功能完整、视觉完整、构建预算、冷启动、交互响应、内存稳定、存储可靠和七尺寸适配。

任何尚未获得运行数据的指标保持未测状态。不得把源码体积当作首屏传输体积，不得把预算当作实测收益，不得通过移除动画、朱印、地图、工具或 Android 能力获得性能达标。
