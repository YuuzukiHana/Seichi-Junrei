# Codex 子代理模型路由与交付审计报告

> **公开脱敏说明**：本公开版已将全部 123 个本机会话 UUID 确定性脱敏为 SESSION-001 至 SESSION-123（完整未脱敏核查原件仅保留于本地 .codex-logs/subagent-model-audit-full.md，已由 .gitignore 排除，绝不随仓库公开）。

**项目**　Seichi-Junrei · 日本全境 60 天双季圣地巡礼剧场手账  
**审计日期**　2026-12-26  
**审计范围**　Wave 0 至 Wave 4、Audit、原生子智能体、外部巡检会话及账本中的其他会话  
**目标配置**　`gpt-6.3-astra · persistent · priority (Fast)`  
**审计结论**　🔴 **存在 Luna 模型记录、非目标推理档位、服务等级证据缺失及看板归属错误，不能签发全量模型锁合规证明。**

---

## 一、核心审计结论

| 核查事项 | 结果 | 判定 |
|---|---|---|
| 原始会话总数 | 123 个独立会话 | 已核对 |
| 主控登记总数 | 42 个，全部匹配原始会话 ID | 🟢 42/42 |
| 登记的直接 `exec` Worker | 41 个，全部仅记录 `gpt-6.3-astra` | 🟢 41/41 |
| 上述 Worker 召唤的原生子智能体 | 8 个，全部仅记录 `gpt-6.3-astra` | 🟢 8/8 |
| 直接 Worker 与其原生子智能体合计 | 49 个，全部记录 `persistent` | 🟢 49/49 |
| `gpt-5.6-luna` 模型记录 | 1 个会话，`nonAstraModelHits = 214` | 🔴 外部巡检官 |
| `codex-auto-review` 模型记录 | 35 个会话，其中 31 个为独立 Guardian 会话 | 🔴 存在非 Astra 模型名 |
| 非 `persistent` 推理档位 | 37 个，其中 `ultra` 6 个、`low` 31 个 | 🔴 与目标配置不同 |
| 明确记录 `fast` 或 `priority` | 0 个 | 🔴 无法验证 |
| `tiers` 为空 | 123 个，占 100% | 🔴 全量证据缺失 |
| 看板状态 | 40 个 `done`，2 个 `running` | 以登记快照为准 |
| 未作为独立 Worker 登记的关联原生子智能体 | 8 个 | 🔴 登记粒度不足 |
| 未匹配登记清单的 `exec` 会话 | 35 个 | 🔴 归属及最终状态未闭合 |
| Studio-Modal 名下子智能体数量 | 看板备注列出 5 个，父线程实际匹配 3 个 | 🔴 2 个归属错误 |
| 登记交付文件 | 92 次路径引用，跨 Worker 去重后 78 个路径 | 仅能核对登记信息 |
| 实际文件落盘、编译、测试结果 | 内联材料没有文件内容、哈希或执行结果原文 | 无法独立复验 |

### 1.1 对是否存在 5.6 Luna 的直接回答

🔴 **存在。原始账本明确出现 `gpt-5.6-luna`，涉及唯一会话 `SESSION-001`，该会话对应看板中的 `Codex-Auditor` 独立外部巡检官。**

该会话同时记录了三个模型名。

- `gpt-6.3-astra`
- `codex-auto-review`
- `gpt-5.6-luna`

其 `nonAstraModelHits` 为 **214**，占整个原始账本该字段累计值的 **100%**。

直接派发的 41 个 `exec` Worker 及其 8 个已确认的原生子智能体中，均未出现 `gpt-5.6-luna`，全部 49 个会话的 `nonAstraModelHits` 均为 0。

**目前能够确认 Luna 模型名出现在外部巡检会话的审计元数据中。** 内联材料没有保留这 214 次命中的原始事件类型、上下文、请求模型和实际响应模型，因此无法进一步证明其中有多少次属于后端实际模型路由，也无法确定是否发生过 Astra 自动降级。

### 1.2 对 Fast 服务等级的直接回答

🔴 **全部 123 个会话的 `tiers` 均为空字符串。**

看板对全部 42 个登记 Worker 声明了 `tier = "priority"`，但这 42 个会话的原始账本均未提供对应服务等级记录。

因此，本次审计没有任何一个会话能够通过原始账本独立确认 Fast 服务等级，也没有任何一个会话被明确记录为其他服务等级。

### 1.3 对子智能体是否被降级的直接回答

已确认由登记 Worker 原生召唤的 8 个子智能体全部满足以下账本条件。

| 检查项 | 结果 |
|---|---:|
| 仅出现 `gpt-6.3-astra` | 8/8 |
| 出现 `gpt-5.6-luna` | 0/8 |
| 出现 `codex-auto-review` | 0/8 |
| 推理档位为 `persistent` | 8/8 |
| `nonAstraModelHits = 0` | 8/8 |
| 有明确 Fast 服务等级记录 | 0/8 |
| 有明确非 Fast 服务等级记录 | 0/8 |
| 服务等级未知 | 8/8 |

**没有发现这 8 个子智能体使用 Luna 或非 `persistent` 推理档位的账本证据。服务等级仍然无法确认。**

---

## 二、审计依据与统计规则

### 2.1 原始材料

本报告仅采用以下两份内联数据。

| 数据文件 | 用途 |
|---|---|
| `.codex-logs/model-routing-raw.json` | 会话 ID、来源、父子关系、模型集合、推理档位、服务等级、命中计数、时间及日志大小 |
| `.codex-logs/workers-manifest-snapshot.json` | 主控登记的 Worker、波次、目标配置、状态、交付路径与验收备注 |

原始会话账本的时间范围如下。

| 字段 | 数值 |
|---|---|
| 最早 `created` | 12:31:09 |
| 最晚 `created` | 18:45:24 |
| 最晚 `updated` | 18:58:00 |
| 原始记录数 | 123 |
| 独立会话 ID 数 | 123 |
| `originator = Codex Desktop` | 123 |
| 重复会话 ID 数 | 0 |

时间采用账本原值。报告中的原序为 `model-routing-raw.json` 数组从 1 开始的记录位置。

### 2.2 归属判定

1. 以 `workers[].sessionId` 与原始账本 `id` 完整相等作为登记匹配依据。
2. 以 `source = "exec"` 且匹配登记清单作为直接执行 Worker 的判定依据。
3. 以 `source.thread_spawn.parent_thread_id` 完整匹配父会话 ID 作为原生子智能体归属依据。
4. `subagent:{"other":"guardian"}` 独立统计。这类记录没有提供 `parent_thread_id`。
5. 外部巡检官通过 `externalAuditor.sessionId` 和 `workers[].sessionId` 双重匹配。两处登记指向同一个会话。
6. 未匹配清单的 `exec` 会话保留为未归属记录，不依据创建时间、日志大小或相邻会话推定任务名称。
7. `vscode` 会话中只有外部巡检官具备明确的项目角色映射。其余会话缺少任务标题和工作目录字段，无法可靠判定具体用途。

### 2.3 模型统计规则

`models` 是逗号分隔的模型名集合。一个会话可能包含多个模型名。

本报告分别计算以下指标。

- **会话覆盖率**　包含指定模型名的独立会话数除以 123。
- **模型名记录占比**　指定模型名的会话记录数除以全部 128 个去重的会话与模型组合。
- **互斥模型组合占比**　具有完全相同模型集合的会话数除以 123。
- **命中计数**　直接汇总原始 `nonAstraModelHits` 数值。

模型名记录次数不能用于计算实际 API 请求次数、生成 Token 占比、计费占比或模型运行时长。

### 2.4 状态与交付判定

- `done` 与 `running` 直接采用登记清单的 `status`。
- “明确已验收”统计 `note` 中含有“已验收”字样的记录。
- `files` 统计登记路径引用及去重后的路径数量。
- `.jsonl` 的 `kb` 表示账本列出的会话日志大小。
- 文件存在性、文件实际内容、修改时间、测试通过情况和最终合入状态需要独立的文件系统或测试证据。

---

## 三、全量模型路由分布

### 3.1 全部出现过的模型名

原始账本共出现 **3 个不同模型名**。

| 模型名 | 涉及会话数 | 会话覆盖率 | 模型名记录占比 | 独占会话 | 混合模型会话 |
|---|---:|---:|---:|---:|---:|
| `gpt-6.3-astra` | 92 | 92/123 = 74.80% | 92/128 = 71.875% | 88 | 4 |
| 🔴 `codex-auto-review` | 35 | 35/123 = 28.46% | 35/128 = 27.34375% | 31 | 4 |
| 🔴 `gpt-5.6-luna` | 1 | 1/123 = 0.81% | 1/128 = 0.78125% | 0 | 1 |
| **模型名记录合计** | **128** | 存在会话重叠 | **100%** | **119** | **涉及 4 个独立会话** |

原始模型集合中没有独立出现名称为 `5.6`、`luna` 或其他拼写的额外模型。相关记录统一表现为完整名称 `gpt-5.6-luna`。

主控登记中的 `Gemini Neon (XHigh)` 属于协调器配置描述，没有作为独立模型名出现在本次 Codex 原始会话账本中。

### 3.2 互斥模型组合

| 原始 `models` | 会话数 | 占全部会话比例 |
|---|---:|---:|
| `gpt-6.3-astra` | 88 | 88/123 = 71.54% |
| 🔴 `codex-auto-review` | 31 | 31/123 = 25.20% |
| 🔴 `gpt-6.3-astra,codex-auto-review` | 3 | 3/123 = 2.44% |
| 🔴 `gpt-6.3-astra,codex-auto-review,gpt-5.6-luna` | 1 | 1/123 = 0.81% |
| **合计** | **123** | **100%** |

百分比按显示精度四舍五入，精确比例以分数为准。

### 3.3 按会话来源统计

| 原始来源 | 会话数 | 占全部会话比例 | 包含 Astra | 包含 Auto Review | 包含 Luna |
|---|---:|---:|---:|---:|---:|
| `exec` | 76 | 61.79% | 76 | 0 | 0 |
| `vscode` | 3 | 2.44% | 3 | 3 | 1 |
| `subagent.thread_spawn` | 13 | 10.57% | 13 | 1 | 0 |
| `subagent.other.guardian` | 31 | 25.20% | 0 | 31 | 0 |
| **合计** | **123** | **100%** | **92** | **35** | **1** |

全部 `source` 含 `subagent` 的会话共 **44 个**，其中 13 个具有明确父线程，31 个为 Guardian。

### 3.4 按实际归属统计

下表各行互斥。

| 会话归属 | 会话数 | 仅 Astra | 仅 Auto Review | Astra + Auto Review | Astra + Auto Review + Luna |
|---|---:|---:|---:|---:|---:|
| 主控登记的直接 `exec` Worker | 41 | 41 | 0 | 0 | 0 |
| 登记 Worker 召唤的原生子智能体 | 8 | 8 | 0 | 0 | 0 |
| 🔴 登记的外部巡检官 | 1 | 0 | 0 | 0 | 1 |
| 未登记的 `exec` 会话 | 35 | 35 | 0 | 0 | 0 |
| 其他 `vscode` 会话 | 2 | 0 | 0 | 2 | 0 |
| 其他 `vscode` 会话召唤的子智能体 | 5 | 4 | 0 | 1 | 0 |
| 🔴 Guardian 自动审查会话 | 31 | 0 | 31 | 0 | 0 |
| **合计** | **123** | **88** | **31** | **3** | **1** |

### 3.5 不同审计范围下的 Astra 纯度

这里的 Astra 纯度指 `models` 字段仅包含 `gpt-6.3-astra` 的会话比例。

| 范围 | 总数 | 仅 Astra | 纯度 | 含 Luna |
|---|---:|---:|---:|---:|
| 登记的直接 `exec` Worker | 41 | 41 | 100% | 0 |
| 登记 Worker 的原生子智能体 | 8 | 8 | 100% | 0 |
| 登记的直接 `exec` Worker 及其原生子智能体 | 49 | 49 | 100% | 0 |
| 全部登记 Worker，含外部巡检官 | 42 | 41 | 97.62% | 1 |
| 全部登记 Worker 及其原生子智能体 | 50 | 49 | 98.00% | 1 |
| 全部 `exec` 会话 | 76 | 76 | 100% | 0 |
| 全部具有父线程的原生子智能体 | 13 | 12 | 92.31% | 0 |
| 全部 `source` 含 `subagent` 的会话 | 44 | 12 | 27.27% | 0 |
| 全部原始会话 | 123 | 88 | 71.54% | 1 |

---

## 四、Luna 与非 Astra 模型专项调查

### 4.1 🔴 唯一的 Luna 命中会话

| 字段 | 原始值 |
|---|---|
| 原序 | 14 |
| 登记名称 | `Codex-Auditor` |
| 登记波次 | `Audit` |
| 登记角色 | 独立外部巡检官 |
| 会话 ID | `SESSION-001` |
| `source` | `vscode` |
| `originator` | `Codex Desktop` |
| `created` | `14:41:42` |
| `updated` | `18:58:00` |
| `kb` | `10356.8` |
| 登记模型 | `gpt-6.3-astra` |
| 登记推理档位 | `persistent` |
| 登记服务等级 | `priority` |
| 原始模型集合 | 🔴 `gpt-6.3-astra,codex-auto-review,gpt-5.6-luna` |
| 原始推理档位 | `persistent` |
| 原始服务等级 | 🔴 `""` |
| `nonAstraModelHits` | 🔴 **214** |
| 登记状态 | `running` |
| 登记文件 | `progress-state.json` |
| 日志文件 | `rollout-2026-12-26T14-39-26-SESSION-001.jsonl` |

该 ID 同时被以下两个登记字段引用。

- `externalAuditor.sessionId`
- `workers[id=Codex-Auditor].sessionId`

因此，Luna 记录的会话归属已经精确确定。

### 4.2 命中计数核对

| 指标 | 会话数 | `nonAstraModelHits` 合计 |
|---|---:|---:|
| `Codex-Auditor` | 1 | 214 |
| 登记直接 `exec` Worker | 41 | 0 |
| 登记 Worker 的原生子智能体 | 8 | 0 |
| 未登记 `exec` 会话 | 35 | 0 |
| 其他 `vscode` 会话 | 2 | 0 |
| 其他具有明确父线程的子智能体 | 5 | 0 |
| Guardian 自动审查会话 | 31 | 0 |
| **全部会话** | **123** | **214** |

共 122 个会话的该字段为 0，1 个会话大于 0。

🔴 **`nonAstraModelHits` 不能直接解释为非 Astra 模型实际调用次数。**

原始账本中存在 34 个包含 `codex-auto-review` 且 `nonAstraModelHits = 0` 的会话。该字段没有完整覆盖所有非 Astra 模型名。内联数据未提供提取程序及匹配表达式，无法还原其完整计数语义。

### 4.3 四个混合模型会话

| 原序 | 会话 ID | 来源或角色 | 模型集合 | effort | 命中数 |
|---:|---|---|---|---|---:|
| 1 | `SESSION-001` | `vscode` | 🔴 Astra、Auto Review | 🔴 `ultra` | 0 |
| 5 | `SESSION-001` | `/root/c_system` | 🔴 Astra、Auto Review | 🔴 `ultra` | 0 |
| 14 | `SESSION-001` | `Codex-Auditor` | 🔴 Astra、Auto Review、Luna | `persistent` | 214 |
| 83 | `SESSION-001` | `vscode` | 🔴 Astra、Auto Review | `persistent` | 0 |

### 4.4 可确认的原因与无法确认的原因

| 调查问题 | 证据结论 |
|---|---|
| Luna 出现在哪个会话 | 已确定为外部巡检官 `Codex-Auditor` |
| Luna 是否出现在登记的直接 `exec` Worker | 没有 |
| Luna 是否出现在已确认的 8 个 Worker 子智能体 | 没有 |
| Luna 是否出现在全部 44 个 `subagent` 来源会话 | 没有 |
| Luna 是否实际处理过外部巡检任务 | 缺少请求与响应事件，无法确认 |
| 是否发生 Astra 自动降级 | 缺少模型切换事件，无法确认 |
| 是否由余额、限流、并发、配额或套餐引起 | 缺少相关错误和路由决策记录，无法确认 |
| 214 次命中是否均为模型调用 | 缺少命中上下文，无法确认 |
| Luna 是否用于自动审查 | 没有事件级关联证据 |
| 是否仅由文本提及或历史记录造成 | 没有事件级上下文，无法确认 |
| 外部巡检结果是否受到影响 | 缺少输出与实际响应模型之间的关联，无法确认 |

**本次审计能够定位异常会话，无法从现有聚合字段确定后端路由根因。将任何具体降级机制写成已证实事实都会超出原始证据。**

---

## 五、推理档位与服务等级核查

### 5.1 推理档位总分布

| `efforts` | 会话数 | 精确比例 | 显示百分比 | 与目标配置关系 |
|---|---:|---:|---:|---|
| `persistent` | 86 | 86/123 | 69.92% | 符合 |
| 🔴 `ultra` | 6 | 6/123 | 4.88% | 档位不同 |
| 🔴 `low` | 31 | 31/123 | 25.20% | 低推理档位 |
| **合计** | **123** | **123/123** | **100%** | |
| **非 `persistent` 合计** | **37** | **37/123** | **30.08%** | 🔴 |

### 5.2 按归属核查推理档位

| 会话归属 | 会话数 | `persistent` | `ultra` | `low` | 空服务等级 |
|---|---:|---:|---:|---:|---:|
| 登记的直接 `exec` Worker | 41 | 41 | 0 | 0 | 41 |
| 登记 Worker 的原生子智能体 | 8 | 8 | 0 | 0 | 8 |
| 外部巡检官 | 1 | 1 | 0 | 0 | 1 |
| 未登记的 `exec` 会话 | 35 | 35 | 0 | 0 | 35 |
| 其他 `vscode` 会话 | 2 | 1 | 1 | 0 | 2 |
| 其他 `vscode` 会话的原生子智能体 | 5 | 0 | 5 | 0 | 5 |
| Guardian 自动审查会话 | 31 | 0 | 0 | 31 | 31 |
| **合计** | **123** | **86** | **6** | **31** | **123** |

全部 42 个登记 Worker 均记录了 `persistent`。

全部 76 个 `exec` 会话均记录了 `persistent`。

### 5.3 🔴 全部 6 个 `ultra` 会话

| 原序 | 创建时间 | 会话 ID | 来源或子路径 | 模型 | effort |
|---:|---|---|---|---|---|
| 1 | 12:31:09 | `SESSION-001` | `vscode` 根会话 | Astra、Auto Review | 🔴 `ultra` |
| 2 | 12:31:13 | `SESSION-001` | `/root/d_inventory` | Astra | 🔴 `ultra` |
| 3 | 12:31:16 | `SESSION-001` | `/root/e_inventory` | Astra | 🔴 `ultra` |
| 5 | 12:41:42 | `SESSION-001` | `/root/c_system` | Astra、Auto Review | 🔴 `ultra` |
| 6 | 12:41:46 | `SESSION-001` | `/root/c_apps` | Astra | 🔴 `ultra` |
| 7 | 12:41:50 | `SESSION-001` | `/root/c_dev` | Astra | 🔴 `ultra` |

上述 5 个子智能体具有相同的父线程。

`SESSION-001`

父线程和全部 5 个子线程均记录了 `ultra`，且均早于登记清单中最早创建的直接 Worker。

这些事实与父子线程使用一致推理配置的情况相符。账本没有提供子智能体启动参数，因此无法确认是否通过默认继承实现。

这 6 个会话均未匹配登记 Worker，不能将其直接计入某个项目波次。`ultra` 与目标值不同，现有数据没有提供 `ultra` 与 `persistent` 的能力排序依据。

### 5.4 🔴 全部 31 个 `low` 会话

以下会话全部具有相同的来源与模型属性。

| 字段 | 共同值 |
|---|---|
| `source` | `subagent:{"other":"guardian"}` |
| `originator` | `Codex Desktop` |
| `models` | 🔴 `codex-auto-review` |
| `efforts` | 🔴 `low` |
| `tiers` | 🔴 `""` |
| `nonAstraModelHits` | `0` |
| `updated` | 与各自 `created` 相同 |

| 原序 | 创建时间 | 会话 ID | 日志 `kb` |
|---:|---|---|---:|
| 4 | 12:32:45 | `SESSION-001` | 1045.8 |
| 8 | 12:47:21 | `SESSION-001` | 271.9 |
| 15 | 14:42:38 | `SESSION-001` | 173.3 |
| 22 | 14:56:45 | `SESSION-001` | 183.8 |
| 23 | 15:00:18 | `SESSION-001` | 186.8 |
| 24 | 15:12:17 | `SESSION-001` | 332.2 |
| 47 | 15:43:26 | `SESSION-001` | 457.8 |
| 66 | 16:08:09 | `SESSION-001` | 161.4 |
| 67 | 16:08:33 | `SESSION-001` | 191.8 |
| 69 | 16:14:57 | `SESSION-001` | 225.1 |
| 70 | 16:15:21 | `SESSION-001` | 385.9 |
| 71 | 16:15:45 | `SESSION-001` | 393 |
| 73 | 16:25:01 | `SESSION-001` | 631.9 |
| 84 | 16:36:19 | `SESSION-001` | 201.9 |
| 85 | 16:39:20 | `SESSION-001` | 1052 |
| 86 | 16:45:47 | `SESSION-001` | 569.9 |
| 87 | 16:46:15 | `SESSION-001` | 569.1 |
| 88 | 16:46:27 | `SESSION-001` | 375.2 |
| 89 | 16:52:10 | `SESSION-001` | 311.7 |
| 90 | 17:06:23 | `SESSION-001` | 932.4 |
| 91 | 17:23:21 | `SESSION-001` | 439.2 |
| 94 | 17:36:19 | `SESSION-001` | 466.3 |
| 95 | 17:37:21 | `SESSION-001` | 485.6 |
| 96 | 17:40:15 | `SESSION-001` | 683.9 |
| 97 | 17:46:18 | `SESSION-001` | 524.3 |
| 100 | 17:56:54 | `SESSION-001` | 579.5 |
| 101 | 18:06:57 | `SESSION-001` | 1101.1 |
| 104 | 18:15:20 | `SESSION-001` | 589.1 |
| 109 | 18:27:00 | `SESSION-001` | 548.8 |
| 111 | 18:35:39 | `SESSION-001` | 625.3 |
| 112 | 18:36:36 | `SESSION-001` | 682 |

上述 31 条 `low` 记录全部属于 Guardian 自动审查来源。这一来源和模型名可以直接解释其与普通 `exec` Worker 的类别差异。

原始数据没有将 Guardian 关联到特定 Worker，也没有提供其推理档位选择规则。不能据此认定任何业务 Worker 的代码生成过程使用了 `low`。

### 5.5 🔴 Fast 与 Priority 服务等级

| 服务等级分类 | 原始会话数 | 占比 |
|---|---:|---:|
| 明确 `fast` | 0 | 0% |
| 明确 `priority` | 0 | 0% |
| 明确其他服务等级 | 0 | 0% |
| 空字符串 `""` | 123 | 100% |
| **合计** | **123** | **100%** |

按登记关系进一步核对。

| 范围 | 登记或目标服务等级 | 明确匹配 | 明确冲突 | 无记录 |
|---|---|---:|---:|---:|
| 41 个直接 Worker | `priority` | 0 | 0 | 41 |
| 8 个关联原生子智能体 | `priority` / `fast` | 0 | 0 | 8 |
| 1 个外部巡检官 | `priority` | 0 | 0 | 1 |
| 35 个未登记 `exec` | 未提供逐项登记 | 0 | 0 | 35 |
| 2 个其他 `vscode` 根会话 | 未提供逐项登记 | 0 | 0 | 2 |
| 5 个其他原生子智能体 | 未提供逐项登记 | 0 | 0 | 5 |
| 31 个 Guardian | 未提供逐项登记 | 0 | 0 | 31 |
| **合计** | | **0** | **0** | **123** |

原始会话完整 ID 分别列于第五、七、八、九节。全部列出的会话均适用 `tiers = ""`。

**Fast 实际启用率无法计算。** 可以计算的是服务等级证据覆盖率，其数值为 `0/123 = 0%`。

看板中的闪电标记、`Fast` 文案、`priority` 登记值、任务交付速度和会话日志大小均不足以证明实际服务等级。

---

## 六、Wave 0 至 Wave 4 与 Audit 状态总对账

### 6.1 各波次状态

| 波次 | 波次登记状态 | Worker 登记数 | 原始 ID 命中 | `done` | 备注明确已验收 | `running` | 已确认原生子智能体 |
|---|---|---:|---:|---:|---:|---:|---:|
| Wave 0 | `done` | 0 | 0 | 0 | 0 | 0 | 0 |
| Wave 1 | `done` | 10 | 10 | 10 | 10 | 0 | 0 |
| Wave 2 | `done` | 16 | 16 | 16 | 16 | 0 | 0 |
| Wave 3 | `done` | 7 | 7 | 7 | 5 | 0 | 0 |
| Wave 4 | `running` | 7 | 7 | 6 | 6 | 1 | 8 |
| Audit | 独立登记分组 | 2 | 2 | 1 | 0 | 1 | 0 |
| **合计** | | **42** | **42** | **40** | **37** | **2** | **8** |

- 登记会话匹配率为 **42/42 = 100%**。
- 登记完成率为 **40/42 = 95.24%**。
- 登记运行中比例为 **2/42 = 4.76%**。
- 备注明确写有“已验收”的比例为 **37/42 = 88.10%**。
- Wave 1 至 Wave 4 共登记 40 个 Worker，其中 39 个 `done`，1 个 `running`。
- 计入 Audit 后共登记 42 个 Worker，其中 40 个 `done`，2 个 `running`。
- 直接 `exec` Worker 共 41 个，其中 40 个 `done`，1 个 `running`。

### 6.2 各波次模型配置

| 波次 | 登记 Worker | 仅 Astra | 含 Luna | `persistent` | 明确 Fast | 服务等级未知 |
|---|---:|---:|---:|---:|---:|---:|
| Wave 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Wave 1 | 10 | 10 | 0 | 10 | 0 | 10 |
| Wave 2 | 16 | 16 | 0 | 16 | 0 | 16 |
| Wave 3 | 7 | 7 | 0 | 7 | 0 | 7 |
| Wave 4 | 7 | 7 | 0 | 7 | 0 | 7 |
| Audit | 2 | 1 | 🔴 1 | 2 | 0 | 2 |
| **合计** | **42** | **41** | **1** | **42** | **0** | **42** |

### 6.3 Wave 0

Wave 0 在 `waves` 中标记为 `done`，登记内容包括项目初始化、基础契约、《铃兰》实景与虚构母港提取以及 MITNC-1.0 许可。

`workers` 数组没有任何 `wave = "W0"` 的条目。

因此，Wave 0 可以确认主控登记为完成，无法建立独立 Codex Worker 会话与该波次之间的对应关系。不能将时间较早的 `ultra` 会话直接归入 Wave 0。

### 6.4 Wave 1

10 个登记 Worker 全部匹配实际会话，全部仅记录 Astra，全部记录 `persistent`，全部为 `done`，全部具有明确验收备注。

登记数据量内部算术一致。

| 数据来源 | 登记数量 |
|---|---:|
| D1 | 95 |
| D2 | 88 |
| D3 | 64 |
| 基础库合计 | 247 |
| DeepAnime | 65 |
| OceanAndKyodai | 46 |
| CultureCampus | 25 |
| Round2Classics | 22 |
| HiddenGems | 45 |
| AnimeMuseumsAndLighthouses | 34 |
| 六套扩库合计 | 237 |
| Music-Pilgrimage-Pack | 16 |
| **总计** | **500** |

`247 + 237 + 16 = 500`，与 Wave 1 摘要一致。

### 6.5 Wave 2

16 个登记 Worker 全部匹配实际会话，全部仅记录 Astra，全部记录 `persistent`，全部为 `done`，全部具有明确验收备注。

登记任务包括基础工具、状态存储、视图与地图、动画、冬夏行程对账、音乐路线、音乐专馆以及百宝箱扩展。

没有发现带有这些登记 Worker 父线程 ID 的原生 `thread_spawn` 会话。

### 6.6 Wave 3

7 个登记 Worker 全部匹配实际会话，全部仅记录 Astra，全部记录 `persistent`。

其中 7 个标记为 `done`，5 个备注明确写有“已验收”。

🔴 **另有两个已完成状态需要区分阶段。**

| Worker | 登记状态 | 备注所载进展 | 审计判断 |
|---|---|---|---|
| `Codex-Perf-Optimizer` | `done` | R2 已完成，出框画合入后继续唤醒同一会话执行 R3 | R2 有完成记录，R3 尚未被证明完成 |
| `Codex-Reconcile-SummerLogistics` | `done` | 已落盘 1,378 行，待同冬季白皮书联合复验 | 存在阶段性完成与待复验并存的记录 |

`Codex-Reconcile-WinterLogistics` 的备注记录冬夏总账 `diff=0`、19,169 项断言及 TypeScript 检查零错，Wave 3 摘要也声明冬夏白皮书已验收。夏季 Worker 自身备注仍保留待联合复验状态，存在登记更新不同步现象。

### 6.7 Wave 4

7 个登记 Worker 全部匹配实际会话，全部仅记录 Astra，全部记录 `persistent`。

6 个 `done`，1 个 `running`。运行中的 Worker 为 `Codex-OutFrame-Studio-Modal`。

本波次存在 8 个具有明确父线程归属的原生子智能体。

| 父 Worker | 实际子智能体数 | 父 Worker 状态 |
|---|---:|---|
| `Codex-OTA-Guard-And-Tests` | 3 | `done` |
| `Codex-OutFrame-Compositor-Grade` | 2 | `done` |
| `Codex-OutFrame-Studio-Modal` | 3 | `running` |
| **合计** | **8** | |

🔴 `currentWave` 所述最后 1 路与 Wave 4 的 Worker 登记状态一致，但其“5 路子智能体并发冲刺中”无法由父线程归属和会话状态字段完整证明。第八节列出精确差异。

### 6.8 Audit

| Worker | 状态 | 审计情况 |
|---|---|---|
| `Codex-Auditor` | `running` | 🔴 唯一包含 Luna 的登记会话，214 次命中 |
| `Codex-Audit-Cleanup` | `done` | 首轮清理登记完成，二阶段清理仍待全部活跃代理收尾 |

🔴 当前受命的 `Codex-Model-Routing-Audit` 没有作为独立 Worker 出现在所提供的登记快照中。原始账本也没有提供能将本次审计角色唯一绑定至某个未登记会话的字段，因此本报告不对本次审计自身的实际后端模型做未经证实的声明。

---

## 七、全部 42 个登记 Worker 逐项对账

以下记录中的原序可直接定位原始账本对象。除单独标明的 `Codex-Auditor` 外，其余 41 个 Worker 的共同记录为 `source = exec`、`models = gpt-6.3-astra`、`efforts = persistent`、`tiers = ""`、`nonAstraModelHits = 0`。

### 7.1 Wave 1 全部 10 个 Worker

| 原序 | Worker | 会话 ID | 创建时间 | 日志 `kb` | 状态 |
|---:|---|---|---|---:|---|
| 9 | `Codex-D1` | `SESSION-001` | 14:30:18 | 7753.4 | `done` |
| 10 | `Codex-D2` | `SESSION-001` | 14:30:23 | 6464.8 | `done` |
| 11 | `Codex-D3` | `SESSION-001` | 14:30:29 | 6521.6 | `done` |
| 43 | `Codex-POI-DeepAnime` | `SESSION-001` | 15:36:51 | 5301.1 | `done` |
| 44 | `Codex-POI-OceanAndKyodai` | `SESSION-001` | 15:36:54 | 4515.7 | `done` |
| 45 | `Codex-POI-CultureCampus` | `SESSION-001` | 15:38:16 | 3056.9 | `done` |
| 48 | `Codex-POI-Round2Classics` | `SESSION-001` | 15:44:27 | 5267.7 | `done` |
| 57 | `Codex-POI-HiddenGems` | `SESSION-001` | 15:52:16 | 5340.6 | `done` |
| 63 | `Codex-POI-AnimeMuseumsAndLighthouses` | `SESSION-001` | 15:58:33 | 3786.9 | `done` |
| 93 | `Codex-Music-Pilgrimage-Pack` | `SESSION-001` | 17:36:12 | 1042.2 | `done` |

### 7.2 Wave 2 全部 16 个 Worker

| 原序 | Worker | 会话 ID | 创建时间 | 日志 `kb` | 状态 |
|---:|---|---|---|---:|---|
| 16 | `Codex-V2` | `SESSION-001` | 14:54:53 | 1216.1 | `done` |
| 17 | `Codex-L1-Utils` | `SESSION-001` | 14:54:57 | 1073 | `done` |
| 18 | `Codex-L1-Store` | `SESSION-001` | 14:55:32 | 828.9 | `done` |
| 19 | `Codex-V3` | `SESSION-001` | 14:55:36 | 1199.8 | `done` |
| 20 | `Codex-V1A` | `SESSION-001` | 14:56:22 | 1197.3 | `done` |
| 21 | `Codex-V1B` | `SESSION-001` | 14:56:26 | 1109 | `done` |
| 64 | `Codex-Bonus-18Modals` | `SESSION-001` | 15:58:35 | 498.7 | `done` |
| 77 | `Codex-Reconcile-W1` | `SESSION-001` | 16:29:52 | 1288.7 | `done` |
| 78 | `Codex-Reconcile-W2` | `SESSION-001` | 16:29:54 | 1326.2 | `done` |
| 79 | `Codex-Reconcile-W3` | `SESSION-001` | 16:29:55 | 1019.2 | `done` |
| 80 | `Codex-Reconcile-S1` | `SESSION-001` | 16:29:57 | 1218.4 | `done` |
| 81 | `Codex-Reconcile-S2` | `SESSION-001` | 16:29:59 | 1082.8 | `done` |
| 82 | `Codex-Reconcile-S3` | `SESSION-001` | 16:30:00 | 981.8 | `done` |
| 92 | `Codex-Music-Pilgrimage-Modal` | `SESSION-001` | 17:36:11 | 1013.8 | `done` |
| 98 | `Codex-Music-Route-Winter` | `SESSION-001` | 17:46:57 | 1330.9 | `done` |
| 99 | `Codex-Music-Route-Summer` | `SESSION-001` | 17:46:58 | 1400.6 | `done` |

### 7.3 Wave 3 全部 7 个 Worker

| 原序 | Worker | 会话 ID | 创建时间 | 日志 `kb` | 状态 |
|---:|---|---|---|---:|---|
| 49 | `Codex-Fix-ShareAndStore` | `SESSION-001` | 15:46:17 | 1178.6 | `done` |
| 60 | `Codex-Fix-FestivalDates` | `SESSION-001` | 15:55:21 | 1912.7 | `done` |
| 65 | `Codex-Fix-RailTimetables` | `SESSION-001` | 16:07:29 | 860.4 | `done` |
| 72 | `Codex-Perf-Optimizer` | `SESSION-001` | 16:17:48 | 2676.8 | `done` |
| 102 | `Codex-Reconcile-WinterLogistics` | `SESSION-001` | 18:09:42 | 857.4 | `done` |
| 103 | `Codex-Reconcile-SummerLogistics` | `SESSION-001` | 18:09:42 | 644.7 | `done` |
| 106 | `Codex-Share-Baseline-Guard` | `SESSION-001` | 18:18:34 | 1306.1 | `done` |

### 7.4 Wave 4 全部 7 个 Worker

| 原序 | Worker | 会话 ID | 创建时间 | 日志 `kb` | 状态 |
|---:|---|---|---|---:|---|
| 75 | `Codex-OutFrame-Engine` | `SESSION-001` | 16:25:34 | 1074.2 | `done` |
| 107 | `Codex-OutFrame-ColorPresets` | `SESSION-001` | 18:22:55 | 1005.9 | `done` |
| 108 | `Codex-OutFrame-Tests` | `SESSION-001` | 18:22:56 | 1080.8 | `done` |
| 110 | `Codex-Sticker-QA-Curator` | `SESSION-001` | 18:28:47 | 76144.2 | `done` |
| 113 | `Codex-OTA-Guard-And-Tests` | `SESSION-001` | 18:39:27 | 820.7 | `done` |
| 117 | `Codex-OutFrame-Compositor-Grade` | `SESSION-001` | 18:44:51 | 649.6 | `done` |
| 118 | `Codex-OutFrame-Studio-Modal` | `SESSION-001` | 18:44:53 | 1369.8 | 🟡 `running` |

### 7.5 Audit 全部 2 个 Worker

| 原序 | Worker | 会话 ID | 创建时间 | 日志 `kb` | 状态 | 模型核查 |
|---:|---|---|---|---:|---|---|
| 14 | `Codex-Auditor` | `SESSION-001` | 14:41:42 | 10356.8 | 🟡 `running` | 🔴 Astra、Auto Review、Luna |
| 68 | `Codex-Audit-Cleanup` | `SESSION-001` | 16:09:54 | 455 | `done` | Astra |

---

## 八、原生子智能体父子关系专项核查

### 8.1 全部 13 个 `thread_spawn` 会话

原始账本中具有 `thread_spawn` 的子智能体全部为 `depth = 1`，全部记录 `agent_role = null`。

| 父会话 | 父会话来源 | 子智能体数 | `persistent` | `ultra` | Luna |
|---|---|---:|---:|---:|---:|
| `SESSION-001` | 其他 `vscode` 根会话 | 5 | 0 | 5 | 0 |
| `SESSION-001` | `Codex-OTA-Guard-And-Tests` | 3 | 3 | 0 | 0 |
| `SESSION-001` | `Codex-OutFrame-Compositor-Grade` | 2 | 2 | 0 | 0 |
| `SESSION-001` | `Codex-OutFrame-Studio-Modal` | 3 | 3 | 0 | 0 |
| **合计** | | **13** | **8** | **5** | **0** |

13 个子智能体的父会话 ID 均能在原始账本中找到。没有 `depth > 1` 的明确线程生成记录。

### 8.2 OTA Worker 召唤的 3 个子智能体

父 Worker 为 `Codex-OTA-Guard-And-Tests`。

父会话 ID 为 `SESSION-001`。

| 原序 | 子智能体路径 | 昵称 | 子会话 ID | 创建时间 | 日志 `kb` |
|---:|---|---|---|---|---:|
| 114 | `/root/manifest` | Confucius | `SESSION-001` | 18:39:43 | 257.4 |
| 115 | `/root/tests` | Hegel | `SESSION-001` | 18:39:48 | 257.3 |
| 116 | `/root/watchdog` | Kant | `SESSION-001` | 18:39:54 | 235.5 |

三个子智能体均符合以下记录。

- `models = gpt-6.3-astra`
- `efforts = persistent`
- `tiers = ""`
- `nonAstraModelHits = 0`

看板备注声明召唤了 3 路子智能体，数量与父线程记录一致。三个子会话均没有独立的 `workers[]` 登记项。

### 8.3 Compositor-Grade Worker 召唤的 2 个子智能体

父 Worker 为 `Codex-OutFrame-Compositor-Grade`。

父会话 ID 为 `SESSION-001`。

| 原序 | 子智能体路径 | 昵称 | 子会话 ID | 创建时间 | 日志 `kb` |
|---:|---|---|---|---|---:|
| 119 | `/root/canvas_review` | Confucius | `SESSION-001` | 18:45:06 | 240.3 |
| 121 | `/root/fallback_review` | Huygens | `SESSION-001` | 18:45:10 | 260.2 |

两个子智能体均记录 Astra、`persistent`、空服务等级及零次非 Astra 命中。

🔴 **这两个子会话在 Studio-Modal 的看板备注中被错误列为其召唤的子智能体。**

### 8.4 Studio-Modal Worker 召唤的 3 个子智能体

父 Worker 为 `Codex-OutFrame-Studio-Modal`。

父会话 ID 为 `SESSION-001`。

| 原序 | 子智能体路径 | 昵称 | 子会话 ID | 创建时间 | 日志 `kb` |
|---:|---|---|---|---|---:|
| 120 | `/root/library` | Russell | `SESSION-001` | 18:45:08 | 368.3 |
| 122 | `/root/canvas` | Hubble | `SESSION-001` | 18:45:18 | 388 |
| 123 | `/root/compatibility` | Noether | `SESSION-001` | 18:45:24 | 362.1 |

三个子智能体均记录 Astra、`persistent`、空服务等级及零次非 Astra 命中。

### 8.5 🔴 Studio-Modal 五路子智能体归属错误明细

Studio-Modal 的登记备注列出了以下 5 个会话短 ID。

| 备注中的标识 | 原序 | 实际路径 | 实际父 Worker | 归属判断 |
|---|---:|---|---|---|
| `SESSION-001` | 119 | `/root/canvas_review` | `Codex-OutFrame-Compositor-Grade` | 🔴 错误 |
| `SESSION-001` | 120 | `/root/library` | `Codex-OutFrame-Studio-Modal` | 🟢 正确 |
| `SESSION-001` | 121 | `/root/fallback_review` | `Codex-OutFrame-Compositor-Grade` | 🔴 错误 |
| `SESSION-001` | 122 | `/root/canvas` | `Codex-OutFrame-Studio-Modal` | 🟢 正确 |
| `SESSION-001` | 123 | `/root/compatibility` | `Codex-OutFrame-Studio-Modal` | 🟢 正确 |

看板列出的 5 个会话全部真实存在。

- 正确归属于 Studio-Modal 的会话为 3 个，占 60%。
- 实际归属于 Compositor-Grade 的会话为 2 个，占 40%。
- 两个父 Worker 合计确实召唤了 5 个子智能体。

原始数据支持上述归属修正，但没有各子线程结束事件，无法断言这 5 个会话在快照时刻仍同时运行。

### 8.6 其他根会话召唤的 5 个子智能体

父会话 ID 为 `SESSION-001`。

| 原序 | 子智能体路径 | 昵称 | 子会话 ID | 日志 `kb` | 推理档位 |
|---:|---|---|---|---:|---|
| 2 | `/root/d_inventory` | Plato | `SESSION-001` | 346.1 | 🔴 `ultra` |
| 3 | `/root/e_inventory` | Ampere | `SESSION-001` | 347.8 | 🔴 `ultra` |
| 5 | `/root/c_system` | Bohr | `SESSION-001` | 1264.4 | 🔴 `ultra` |
| 6 | `/root/c_apps` | Carver | `SESSION-001` | 838.1 | 🔴 `ultra` |
| 7 | `/root/c_dev` | Popper | `SESSION-001` | 886.4 | 🔴 `ultra` |

这 5 个会话全部包含 Astra。`/root/c_system` 另外包含 `codex-auto-review`。

其父会话没有匹配登记 Worker，不能将这 5 个子智能体记入项目直接 Worker 的原生子智能体数量。

### 8.7 子智能体登记完整性

| 检查项 | 结果 |
|---|---:|
| 全部原生 `thread_spawn` 会话 | 13 |
| 可精确匹配父线程 | 13 |
| 与登记 Worker 有直接关联 | 8 |
| 与其他 `vscode` 父会话关联 | 5 |
| 作为独立 `workers[]` 条目登记 | 0 |
| 未独立登记的 Worker 关联子智能体 | 8 |
| 未独立登记的其他原生子智能体 | 5 |
| 子线程父 ID 无法匹配 | 0 |
| 原始 `depth > 1` 记录 | 0 |
| Guardian 来源会话 | 31 |

🔴 **登记清单对原生子智能体没有建立独立状态记录。** 父 Worker 的备注能够证明其声明使用了子智能体，但无法替代子会话各自的运行状态、交付路径和验收结果。

---

## 九、未登记会话与用户自有会话核查

### 9.1 全部 `exec` 会话登记覆盖率

原始账本共有 76 个 `exec` 会话。

| 分类 | 会话数 | 占全部 `exec` 比例 |
|---|---:|---:|
| 已匹配登记 Worker | 41 | 41/76 = 53.95% |
| 🔴 未匹配登记 Worker | 35 | 35/76 = 46.05% |
| **合计** | **76** | **100%** |

未登记的 35 个 `exec` 会话全部具有以下原始属性。

- `models = gpt-6.3-astra`
- `efforts = persistent`
- `tiers = ""`
- `nonAstraModelHits = 0`
- `updated = created`

### 9.2 🔴 全部 35 个未登记 `exec` 会话明细

| 原序 | 创建时间 | 会话 ID | 日志 `kb` |
|---:|---|---|---:|
| 12 | 14:41:24 | `SESSION-001` | 707.9 |
| 13 | 14:41:29 | `SESSION-001` | 781.7 |
| 25 | 15:14:23 | `SESSION-001` | 1149.4 |
| 26 | 15:14:25 | `SESSION-001` | 1270.5 |
| 27 | 15:14:28 | `SESSION-001` | 1429.2 |
| 28 | 15:14:30 | `SESSION-001` | 1003.1 |
| 29 | 15:14:33 | `SESSION-001` | 1051.4 |
| 30 | 15:14:36 | `SESSION-001` | 1181.2 |
| 31 | 15:21:55 | `SESSION-001` | 1230.4 |
| 32 | 15:24:10 | `SESSION-001` | 1271.2 |
| 33 | 15:24:12 | `SESSION-001` | 258.2 |
| 34 | 15:24:15 | `SESSION-001` | 206 |
| 35 | 15:24:17 | `SESSION-001` | 1183.7 |
| 36 | 15:26:02 | `SESSION-001` | 2541.1 |
| 37 | 15:26:04 | `SESSION-001` | 1411.6 |
| 38 | 15:31:14 | `SESSION-001` | 1022.9 |
| 39 | 15:31:16 | `SESSION-001` | 2932.2 |
| 40 | 15:31:19 | `SESSION-001` | 4236.4 |
| 41 | 15:31:21 | `SESSION-001` | 1120 |
| 42 | 15:31:23 | `SESSION-001` | 2588.3 |
| 46 | 15:38:18 | `SESSION-001` | 1109.4 |
| 50 | 15:48:30 | `SESSION-001` | 3187.2 |
| 51 | 15:52:07 | `SESSION-001` | 1100.2 |
| 52 | 15:52:11 | `SESSION-001` | 1457.9 |
| 53 | 15:52:12 | `SESSION-001` | 3469.8 |
| 54 | 15:52:12 | `SESSION-001` | 2469.4 |
| 55 | 15:52:12 | `SESSION-001` | 2627.1 |
| 56 | 15:52:14 | `SESSION-001` | 2772.7 |
| 58 | 15:52:18 | `SESSION-001` | 1000.5 |
| 59 | 15:53:11 | `SESSION-001` | 1151.1 |
| 61 | 15:58:30 | `SESSION-001` | 1174.4 |
| 62 | 15:58:32 | `SESSION-001` | 930.9 |
| 74 | 16:25:32 | `SESSION-001` | 1178.1 |
| 76 | 16:25:35 | `SESSION-001` | 480.8 |
| 105 | 18:18:32 | `SESSION-001` | 806 |

以上 35 个会话均具有真实独立 ID。内联账本没有提供任务提示词、执行命令、工作目录、终止原因、交付文件或重试关系，无法判定其分别属于早期任务、重试、已被替换的 Worker、独立检查还是其他执行过程。

其最终验收数、失败数、中断数、重试数和活跃数均无法从现有材料精确计算。

### 9.3 用户自有与外部 `vscode` 会话

原始账本共有三个 `vscode` 会话。

| 原序 | 会话 ID | 创建时间 | 日志 `kb` | 模型集合 | 推理档位 | 项目角色 |
|---:|---|---|---:|---|---|---|
| 1 | `SESSION-001` | 12:31:09 | 2757.9 | Astra、Auto Review | 🔴 `ultra` | 未登记，具有 5 个原生子线程 |
| 14 | `SESSION-001` | 14:41:42 | 10356.8 | 🔴 Astra、Auto Review、Luna | `persistent` | 已确认独立外部巡检官 |
| 83 | `SESSION-001` | 16:35:54 | 139333.5 | Astra、Auto Review | `persistent` | 未登记，缺少具体任务名称 |

原序 83 是整个会话账本中 `kb` 最大的记录。账本没有提供其任务名称，不能仅凭日志大小将其认定为透卡制作会话。

用户自有会话与项目派发 Worker 的可靠分界仍需工作目录、会话标题或原始任务文本。

### 9.4 全部未独立登记记录的数量闭合

| 类别 | 数量 |
|---|---:|
| 未登记 `exec` 会话 | 35 |
| 未登记 `vscode` 根会话 | 2 |
| 登记 Worker 的原生子智能体 | 8 |
| 其他根会话的原生子智能体 | 5 |
| Guardian 自动审查会话 | 31 |
| **未作为独立 Worker 登记的会话合计** | **81** |
| 已登记 Worker | 42 |
| **全部原始会话** | **123** |

`35 + 2 + 8 + 5 + 31 = 81`，`81 + 42 = 123`。

其中的 Guardian、其他根会话和原生子线程具有不同职责，不能将全部 81 个会话统一判定为主控遗失的业务 Worker。

---

## 十、交付文件与落盘情况

### 10.1 文件登记量统计

| 波次 | Worker 数 | 文件路径引用数 | 波次内部去重路径数 | `done` 状态路径引用数 |
|---|---:|---:|---:|---:|
| Wave 0 | 0 | 0 | 0 | 0 |
| Wave 1 | 10 | 16 | 16 | 16 |
| Wave 2 | 16 | 45 | 39 | 45 |
| Wave 3 | 7 | 18 | 15 | 18 |
| Wave 4 | 7 | 11 | 10 | 10 |
| Audit | 2 | 2 | 2 | 1 |
| **合计** | **42** | **92** | **跨波次去重后 78** | **90** |

跨波次去重后，40 个 `done` Worker 对应 76 个不同文件路径，2 个 `running` Worker 对应 2 个独立路径。

全部 78 个路径中，有 66 个被引用 1 次、10 个被引用 2 次、2 个被引用 3 次。

`66 × 1 + 10 × 2 + 2 × 3 = 92`。

### 10.2 Wave 1 登记文件

| Worker | 登记的完整文件路径 |
|---|---|
| `Codex-D1` | `src/data/pois/kanto.ts`<br>`src/data/pois/tohoku.ts` |
| `Codex-D2` | `src/data/pois/chubu.ts`<br>`src/data/pois/kansai.ts` |
| `Codex-D3` | `src/data/pois/chugoku-shikoku.ts`<br>`src/data/pois/kyushu.ts`<br>`src/data/pois/hokkaido.ts`<br>`src/data/works-catalog.ts` |
| `Codex-POI-DeepAnime` | `src/data/pois/expansion-deep-anime.ts` |
| `Codex-POI-OceanAndKyodai` | `src/data/pois/expansion-ocean-kyodai.ts` |
| `Codex-POI-CultureCampus` | `src/data/pois/expansion-culture-campus.ts` |
| `Codex-POI-Round2Classics` | `src/data/pois/expansion-round2-classics.ts` |
| `Codex-POI-HiddenGems` | `src/data/pois/expansion-hidden-gems.ts` |
| `Codex-POI-AnimeMuseumsAndLighthouses` | `src/data/pois/expansion-museums-lighthouses.ts` |
| `Codex-Music-Pilgrimage-Pack` | `src/data/pois/expansion-music-pilgrimage.ts`<br>`src/data/music-pilgrimage-playlists.ts` |

### 10.3 Wave 2 登记文件

| Worker | 登记的完整文件路径 |
|---|---|
| `Codex-L1-Utils` | `src/utils/tsp.ts`<br>`src/utils/kml.ts`<br>`src/utils/ics.ts`<br>`src/utils/share.ts` |
| `Codex-L1-Store` | `src/store/useTravelStore.ts` |
| `Codex-V1A` | `src/assets/svg/JapanArtDecor.tsx`<br>`src/components/atlas/InteractiveJapanAtlas.tsx`<br>`src/components/views/HeroAtlasView.tsx`<br>`src/components/views/ItineraryStudioView.tsx` |
| `Codex-V1B` | `src/components/views/WorksIndexWallView.tsx`<br>`src/components/views/SuzuranFeatureView.tsx`<br>`src/components/views/SpecialCollectionsView.tsx`<br>`src/components/views/StampsLogisticsView.tsx`<br>`src/components/views/index.ts` |
| `Codex-V2` | `src/components/animations/TrainWindowPreloader.tsx`<br>`src/components/animations/AmbientParticleCanvas.tsx`<br>`src/components/stamps/StampCheckinModal.tsx`<br>`src/components/stamps/StampBookView.tsx` |
| `Codex-V3` | `src/components/map/mapMarkers.ts`<br>`src/components/map/MapFilterBar.tsx`<br>`src/components/map/JourneyPlaybackBar.tsx`<br>`src/components/map/SeichiMap.tsx` |
| `Codex-Reconcile-W1` | `src/data/winter/day01-05.ts`<br>`src/data/winter/day06-10.ts` |
| `Codex-Reconcile-W2` | `src/data/winter/day11-15.ts`<br>`src/data/winter/day16-20.ts` |
| `Codex-Reconcile-W3` | `src/data/winter/day21-25.ts`<br>`src/data/winter/day26-30.ts` |
| `Codex-Reconcile-S1` | `src/data/summer/day01-05.ts`<br>`src/data/summer/day06-10.ts` |
| `Codex-Reconcile-S2` | `src/data/summer/day11-15.ts`<br>`src/data/summer/day16-20.ts` |
| `Codex-Reconcile-S3` | `src/data/summer/day21-25.ts`<br>`src/data/summer/day26-30.ts` |
| `Codex-Music-Route-Winter` | `src/data/winter/day01-05.ts`<br>`src/data/winter/day16-20.ts`<br>`src/data/winter/day26-30.ts` |
| `Codex-Music-Route-Summer` | `src/data/summer/day01-05.ts`<br>`src/data/summer/day16-20.ts`<br>`src/data/summer/day26-30.ts` |
| `Codex-Music-Pilgrimage-Modal` | `src/components/extras/MusicPilgrimageModal.tsx` |
| `Codex-Bonus-18Modals` | `src/components/extras/QuickRideAndSocialModal.tsx`<br>`src/components/mobile/TodayGlanceCard.tsx`<br>`src/components/mobile/MobileBottomDock.tsx`<br>`android-templates/SeichiTodayWidgetProvider.java` |

### 10.4 Wave 3 登记文件

| Worker | 登记的完整文件路径 |
|---|---|
| `Codex-Fix-ShareAndStore` | `src/utils/share.ts`<br>`src/store/useTravelStore.ts`<br>`tests/unit/share-store-regression.test.ts` |
| `Codex-Fix-FestivalDates` | `src/data/festivals-crossings.ts` |
| `Codex-Fix-RailTimetables` | `src/data/rail-timetables.ts` |
| `Codex-Perf-Optimizer` | `index.html`<br>`vite.config.ts`<br>`src/styles/perf-responsive.css`<br>`src/components/animations/AmbientParticleCanvas.tsx`<br>`src/components/map/SeichiMap.tsx`<br>`docs/perf-optimization-plan.md` |
| `Codex-Reconcile-SummerLogistics` | `src/data/summer/logistics.ts` |
| `Codex-Reconcile-WinterLogistics` | `src/data/winter/logistics.ts` |
| `Codex-Share-Baseline-Guard` | `src/types/store.ts`<br>`src/utils/share.ts`<br>`src/store/useTravelStore.ts`<br>`src/components/extras/SharePendingBanner.tsx`<br>`tests/unit/share-store-regression.test.ts` |

### 10.5 Wave 4 登记文件

| Worker | 登记的完整文件路径 | 状态 |
|---|---|---|
| `Codex-OutFrame-Engine` | `src/utils/localBgRemover.ts`<br>`src/utils/outframeCompositor.ts` | `done` |
| `Codex-OutFrame-Compositor-Grade` | `src/utils/outframeCompositor.ts` | `done` |
| `Codex-OutFrame-Studio-Modal` | `src/components/extras/OutFrameStudioModal.tsx` | 🟡 `running` |
| `Codex-OutFrame-ColorPresets` | `src/utils/outframeColorPresets.ts`<br>`src/utils/stickerCatalog.ts` | `done` |
| `Codex-OutFrame-Tests` | `tests/unit/outframe-stickers.test.ts` | `done` |
| `Codex-Sticker-QA-Curator` | `docs/sticker-qa-decisions.json`<br>`docs/sticker-qa-report.md` | `done` |
| `Codex-OTA-Guard-And-Tests` | `src/utils/otaUpdatePlan.ts`<br>`tests/unit/ota-update.test.ts` | `done` |

### 10.6 Audit 登记文件

| Worker | 登记的完整文件路径 | 状态 |
|---|---|---|
| `Codex-Auditor` | `progress-state.json` | 🟡 `running` |
| `Codex-Audit-Cleanup` | `.codex-logs/cleanup-report.md` | `done` |

### 10.7 多 Worker 共同引用的全部 12 个路径

| 路径 | 引用次数 | 涉及 Worker |
|---|---:|---|
| `src/utils/share.ts` | 3 | `Codex-L1-Utils`、`Codex-Fix-ShareAndStore`、`Codex-Share-Baseline-Guard` |
| `src/store/useTravelStore.ts` | 3 | `Codex-L1-Store`、`Codex-Fix-ShareAndStore`、`Codex-Share-Baseline-Guard` |
| `src/data/winter/day01-05.ts` | 2 | `Codex-Reconcile-W1`、`Codex-Music-Route-Winter` |
| `src/data/winter/day16-20.ts` | 2 | `Codex-Reconcile-W2`、`Codex-Music-Route-Winter` |
| `src/data/winter/day26-30.ts` | 2 | `Codex-Reconcile-W3`、`Codex-Music-Route-Winter` |
| `src/data/summer/day01-05.ts` | 2 | `Codex-Reconcile-S1`、`Codex-Music-Route-Summer` |
| `src/data/summer/day16-20.ts` | 2 | `Codex-Reconcile-S2`、`Codex-Music-Route-Summer` |
| `src/data/summer/day26-30.ts` | 2 | `Codex-Reconcile-S3`、`Codex-Music-Route-Summer` |
| `src/components/animations/AmbientParticleCanvas.tsx` | 2 | `Codex-V2`、`Codex-Perf-Optimizer` |
| `src/components/map/SeichiMap.tsx` | 2 | `Codex-V3`、`Codex-Perf-Optimizer` |
| `tests/unit/share-store-regression.test.ts` | 2 | `Codex-Fix-ShareAndStore`、`Codex-Share-Baseline-Guard` |
| `src/utils/outframeCompositor.ts` | 2 | `Codex-OutFrame-Engine`、`Codex-OutFrame-Compositor-Grade` |

这些重复引用能够证明登记职责存在交叉。是否发生后写覆盖、代码回退、并发写入冲突或合入遗漏，需要文件版本或提交记录才能判断。

### 10.8 落盘证据评估

| 核查内容 | 结果 |
|---|---|
| 登记文件路径是否完整可列举 | 已列出全部 92 次引用 |
| 交付路径去重后数量 | 78 |
| 已完成 Worker 涉及的去重路径 | 76 |
| 运行中 Worker 涉及的去重路径 | 2 |
| 逐文件存在性 | 缺少文件系统证据 |
| 逐文件内容是否完整 | 缺少文件内容 |
| 逐文件是否由对应 Worker 生成 | 缺少写入事件或版本记录 |
| 逐文件最终是否保留所有修改 | 缺少文件差异和提交记录 |
| 编译是否实际通过 | 仅有看板备注，无法独立复验 |
| 测试是否实际通过 | 仅有看板备注，无法独立复验 |

🔴 **原始审计账本中的日志大小不能作为项目产出落盘证明。**

---

## 十一、异常中断、停滞与重试调查

### 11.1 时间字段总体情况

| 时间关系 | 会话数 | 占比 |
|---|---:|---:|
| `updated = created` | 118 | 95.93% |
| `updated > created` | 5 | 4.07% |
| `updated < created` | 0 | 0% |
| **合计** | **123** | **100%** |

### 11.2 全部 5 个存在后续更新时间的会话

| 原序 | Worker | `created` | `updated` | 字段时间差 | 登记状态 |
|---:|---|---|---|---|---|
| 9 | `Codex-D1` | 14:30:18 | 15:09:52 | 39 分 34 秒 | `done` |
| 10 | `Codex-D2` | 14:30:23 | 15:05:11 | 34 分 48 秒 | `done` |
| 11 | `Codex-D3` | 14:30:29 | 15:10:46 | 40 分 17 秒 | `done` |
| 14 | `Codex-Auditor` | 14:41:42 | 18:58:00 | 4 小时 16 分 18 秒 | `running` |
| 72 | `Codex-Perf-Optimizer` | 16:17:48 | 18:07:46 | 1 小时 49 分 58 秒 | `done` |

这些时间差仅表示两个账本字段之间的差值。

在 42 个登记 Worker 中，有 37 个 `updated = created`，其中 36 个已经登记为 `done`，1 个登记为 `running`。

因此，直接将 `updated = created` 判定为停滞，会将至少 36 个登记已完成的 Worker 同时判为停滞，现有数据不支持这种判断方式。

### 11.3 当前两项运行中记录

| Worker | 创建时间 | 更新时间 | 最后已知登记状态 | 可确认的情况 |
|---|---|---|---|---|
| `Codex-Auditor` | 14:41:42 | 18:58:00 | `running` | 具有后续更新时间，存在 Luna 混合模型记录 |
| `Codex-OutFrame-Studio-Modal` | 18:44:53 | 18:44:53 | `running` | 确认在其后创建了 3 个原生子智能体 |

Studio-Modal 的三个子智能体分别创建于 18:45:08、18:45:18、18:45:24，均晚于父会话的 `updated = 18:44:53`。

这进一步说明原始 `updated` 字段无法单独作为业务线程最后活动时间使用。

### 11.4 未登记会话中的集中创建现象

| 时间范围 | 未登记 `exec` 数 | 对应原序 |
|---|---:|---|
| 14:41:24–14:41:29 | 2 | 12、13 |
| 15:14:23–15:14:36 | 6 | 25–30 |
| 15:21:55 | 1 | 31 |
| 15:24:10–15:24:17 | 4 | 32–35 |
| 15:26:02–15:26:04 | 2 | 36、37 |
| 15:31:14–15:31:23 | 5 | 38–42 |
| 15:38:18 | 1 | 46 |
| 15:48:30 | 1 | 50 |
| 15:52:07–15:52:18 | 7 | 51–56、58 |
| 15:53:11 | 1 | 59 |
| 15:58:30–15:58:32 | 2 | 61、62 |
| 16:25:32–16:25:35 | 2 | 74、76 |
| 18:18:32 | 1 | 105 |
| **合计** | **35** | |

这些会话表现出集中创建现象。现有材料未提供任务关联键、父派发命令、退出码或替代关系，无法据此确认重试次数。

### 11.5 中断与重试判定

| 调查项 | 审计结果 |
|---|---|
| 登记状态为 `failed` 的 Worker | 0 |
| 登记状态为 `cancelled` 的 Worker | 0 |
| 登记状态为 `interrupted` 的 Worker | 0 |
| 登记状态为 `running` 的 Worker | 2 |
| 登记状态为 `done` 的 Worker | 40 |
| 同一 `sessionId` 重复登记 | 0 |
| 原始账本存在重复 `id` | 0 |
| 能够从现有字段确认的自动重试关系 | 0 |
| 实际发生过的重试总数 | 无法确定 |
| 实际发生过的异常中断总数 | 无法确定 |
| 当前实际停滞线程数 | 无法确定 |
| 当前实际仍在运行的原生子智能体数 | 无法确定 |

`Codex-Perf-Optimizer` 的备注明确说明 R1、R2 使用持久会话，并计划在 W4 合入后继续 R3。该会话具有跨阶段复用的登记依据，无证据表明这些阶段属于失败重试。

---

## 十二、看板与账本差异汇总

### 12.1 🔴 模型声明与混合模型记录不一致

| 项目 | 看板 | 原始账本 |
|---|---|---|
| `Codex-Auditor` 模型 | `gpt-6.3-astra` | `gpt-6.3-astra,codex-auto-review,gpt-5.6-luna` |
| 外部巡检官服务等级 | `priority` / Fast | 空字符串 |
| 外部巡检官非 Astra 命中 | 未单独披露 | 214 |

应在看板中单独披露该混合模型记录，并保留实际路由待核验状态。

### 12.2 🔴 全量服务等级缺少原始凭据

42 个登记 Worker 的 `tier` 全部为 `priority`，对应原始会话的 `tiers` 全部为空字符串。

当前看板能够表达目标配置，无法证明全部任务实际享受了 Fast 服务等级。

### 12.3 🔴 Studio-Modal 子智能体归属错误

看板将 5 个子智能体归于 Studio-Modal。原始父线程关系表明其中 2 个归属 Compositor-Grade，另 3 个归属 Studio-Modal。

修正后的登记数量应为 OTA 3 个、Compositor-Grade 2 个、Studio-Modal 3 个。

### 12.4 🔴 原生子智能体缺少独立登记项

8 个与登记 Worker 直接相关的原生子智能体均没有独立的结构化 `workers[]` 记录。

这使得子智能体各自的实际完成状态、所属文件、验收结果和服务等级不能从当前看板逐项追踪。

### 12.5 🔴 35 个 `exec` 会话缺少登记映射

原始账本记录 76 个 `exec` 会话，其中 41 个匹配登记 Worker，35 个缺少映射。

这些会话全部记录 Astra 和 `persistent`。其路由字段没有出现 Luna，但任务归属与交付状态仍不明确。

### 12.6 🔴 完成状态与后续工作并存

| Worker | 看板状态 | 仍需区分的阶段 |
|---|---|---|
| `Codex-Perf-Optimizer` | `done` | R2 已完成，R3 终审仍待后续执行 |
| `Codex-Reconcile-SummerLogistics` | `done` | Worker 备注仍写有待联合复验 |
| `Codex-Audit-Cleanup` | `done` | 首轮已完成，二阶段清理仍待执行 |

三个 Worker 均应保留已经完成的阶段记录，同时独立登记后续阶段。

### 12.7 🔴 Wave 4 贴图数量存在不同统计阶段

| 数据位置 | 登记数量 |
|---|---:|
| Wave 4 名称及摘要中的离线贴图库 | 2,815 |
| Studio-Modal 角色中的贴图库 | 2,777 |
| OutFrame-Tests 备注中的真图校验 | 2,777 |
| Sticker-QA-Curator 质检前 | 2,777 |
| Sticker-QA-Curator 清理数量 | 29 |
| Sticker-QA-Curator 质检后 | 2,748 |

`2,777 - 29 = 2,748`，质检备注内部算术闭合。

`2,815 - 2,777 = 38`，Wave 4 摘要同时声明复用 36 处副本。原始材料没有提供素材条目、物理文件、内容哈希复用和质检剔除之间的完整映射，不能直接用这 36 处副本解释全部 38 条差额。

应在看板区分原始素材条目数、去重后的物理资源数、质检前可用数和质检后可用数，并注明 Studio 与专项测试使用的素材版本。

### 12.8 验收数字的内部一致性

以下数字来自原始登记备注，保留其原有验收语义。

| 项目 | 登记值 | 审计核对 |
|---|---|---|
| 基础 POI | 247 | 95 + 88 + 64 = 247 |
| 六套扩库 | 237 | 65 + 46 + 25 + 22 + 45 + 34 = 237 |
| 总 POI | 500 | 247 + 237 + 16 = 500 |
| POI 构成 | 489 实体、11 别名 | 489 + 11 = 500 |
| 作品关联 | 89/89 | 登记为 100% |
| Wave 1 数据断言 | 18,874 项 | 看板声明零错 |
| 双端 E2E | 5/5 | 看板声明通过 |
| 冬夏白皮书断言 | 19,169 项 | 看板声明通过 |
| 分享保护阶段全仓测试 | 105/105 | 看板声明通过 |
| 出框画专项测试 | 123/123 | 看板声明通过 |
| 调色预设阶段全仓测试 | 228/228 | 105 + 123 = 228 |
| OTA 专项测试 | 265/265 | 看板声明通过 |
| OTA 阶段全仓测试 | 493 项 | 228 + 265 = 493 |
| 质检后贴图 | 2,748 | 2,777 - 29 = 2,748 |

上述算术关系成立，测试本身的实际执行情况没有在本次内联材料中提供独立证明。

---

## 十三、根因分析与配置修复建议

### 13.1 已经确定的异常来源

| 异常 | 已确定的直接来源 | 证据等级 |
|---|---|---|
| Luna 模型名 | `Codex-Auditor` 的 `models` 字段 | 已定位会话 |
| 214 次非 Astra 命中 | `Codex-Auditor` 的 `nonAstraModelHits` 字段 | 已精确计数 |
| 31 个 `low` 会话 | `subagent.other.guardian` 与 `codex-auto-review` | 已确定会话类别 |
| 6 个 `ultra` 会话 | 1 个未登记 `vscode` 根会话及其 5 个子线程 | 已确认父子关系 |
| Fast 无法验证 | 全部 123 个原始 `tiers` 为空 | 已确认数据缺口 |
| Studio 子智能体归属错误 | 看板备注与原始 `parent_thread_id` 不一致 | 已确认具体错误 |
| 35 个未登记 `exec` | 原始 ID 与清单 ID 差集 | 已精确列举 |
| 8 个关联子智能体未独立登记 | 存在父线程关联，但没有独立 `workers[]` 条目 | 已精确列举 |

### 13.2 Luna 实际路由根因的核验要求

优先核验以下唯一异常会话。

`rollout-2026-12-26T14-39-26-SESSION-001.jsonl`

针对全部 214 次命中逐条保留原始事件位置，并区分以下来源。

1. 用户消息或任务说明中的模型名称。
2. 工具返回内容、文件内容或引用文本中的模型名称。
3. 会话元数据中的当前模型配置。
4. 模型切换或配置更新事件。
5. 原生子智能体的启动参数。
6. 实际推理请求所指定的模型。
7. 服务端响应所声明的实际模型。
8. 自动审查、权限检查及其他系统事件。
9. 错误处理、重试、回退或服务端路由变更事件。

只有取得事件类型和请求、响应之间的可追踪关联，才能区分以下情况。

| 事件证据 | 可作出的判定 |
|---|---|
| Luna 仅出现在消息、工具文本或引用中 | 模型名文本命中 |
| 会话配置明确改为 Luna | 会话配置变化 |
| 请求模型明确为 Luna | 客户端请求使用 Luna |
| 请求为 Astra，响应明确为 Luna | 实际响应模型与请求不一致 |
| 存在明确的路由回退事件和模型变化 | 可确认对应的回退过程 |
| Luna 仅出现在独立审查请求 | 自动审查模型使用记录 |
| 无法获得响应模型字段 | 实际服务端路由仍无法确认 |

现有材料没有提供以上事件级证据，因此不能给出已经证实的 Astra 至 Luna 自动降级根因。

### 13.3 Worker 目标配置

项目看板要求的模型、推理档位和服务等级应分别管理。

| 配置维度 | 项目要求 |
|---|---|
| 模型 | `gpt-6.3-astra` |
| 推理档位 | `persistent` |
| 服务等级 | `priority`，对应看板中的 Fast 目标 |
| 子智能体模型 | 与父 Worker 的目标模型一致 |
| 子智能体推理档位 | 与父 Worker 的目标推理档位一致 |
| 子智能体服务等级 | 单独记录并核验 |

在本机 Codex 版本明确支持相应配置键及枚举值的前提下，可采用以下项目目标配置。

```toml
model = "gpt-6.3-astra"
model_reasoning_effort = "persistent"
service_tier = "priority"
```

对应的 CLI 显式配置参数为：

```text
-m gpt-6.3-astra -c 'model_reasoning_effort="persistent"' -c 'service_tier="priority"'
```

上述配置表达项目要求。本次材料没有提供本机 Codex 版本、配置架构、CLI 帮助文本或生效配置，无法验证该安装版本是否接受全部参数及相应取值。

若当前版本使用不同的服务等级配置枚举，应以该版本实际支持的 Fast 配置映射为准，并保留服务端实际返回的等级证据。

配置文件中的声明只能证明预期设置，实际模型路由仍需独立核验。

### 13.4 直接 Worker 派发建议

主控派发普通业务 Worker 时应记录以下信息。

| 字段 | 建议记录内容 |
|---|---|
| `workerId` | 主控定义的唯一 Worker 名称 |
| `wave` | 对应波次 |
| `sessionId` | 实际生成的完整会话 ID |
| `requestedModel` | 请求模型 |
| `requestedEffort` | 请求推理档位 |
| `requestedTier` | 请求服务等级 |
| `effectiveModel` | 客户端实际生效模型 |
| `effectiveEffort` | 客户端实际生效推理档位 |
| `effectiveTier` | 客户端实际生效服务等级 |
| `responseModel` | 服务端响应提供的模型名 |
| `responseTier` | 服务端响应提供的服务等级 |
| `status` | 当前执行状态 |
| `startedAt` | 启动时间 |
| `lastActivityAt` | 最后一次具有业务意义的事件时间 |
| `finishedAt` | 终止时间 |
| `exitCode` | 进程退出码 |
| `retryOf` | 对应原始任务会话 ID |
| `files` | 登记交付路径 |
| `verifiedFiles` | 已实际检查的交付路径 |
| `validationResults` | 编译、测试及验收证据 |

服务端没有提供的响应字段应明确记录为未知，避免由主控期望值回填实际结果字段。

### 13.5 原生子智能体配置与登记建议

对于允许显式选择子智能体模型及推理档位的运行环境，派发时应优先使用项目目标值，并核对实际生效结果。

对于依赖父会话继承的运行环境，应记录父线程和子线程的实际配置，逐项判断继承结果。

本次账本显示 8 个登记 Worker 关联子智能体全部记录为 Astra 和 `persistent`。没有发现需要针对这些子线程修复的已证实模型降级。

需要修复的是服务等级可见性与子线程登记完整性。

每个原生子智能体至少应独立保留以下字段。

| 字段 | 内容 |
|---|---|
| `sessionId` | 完整子会话 ID |
| `parentThreadId` | 完整父会话 ID |
| `parentWorkerId` | 父 Worker 名称 |
| `agentPath` | 实际 `agent_path` |
| `nickname` | 实际 `agent_nickname` |
| `depth` | 实际线程深度 |
| `models` | 原始模型记录 |
| `efforts` | 原始推理档位记录 |
| `tiers` | 原始服务等级记录 |
| `status` | 独立完成状态 |
| `result` | 子任务返回结果或结果文件 |
| `acceptedByParent` | 父 Worker 对子结果的采纳状态 |

应以实际 `parent_thread_id` 自动生成父子关系，避免手工拼接短 ID 带来的错误归属。

### 13.6 Guardian 自动审查建议

31 个 Guardian 会话应在审计报告中单独公开统计，保留其实际 `codex-auto-review` 与 `low` 标识。

业务 Worker 的模型合规率应独立计算。全局模型分布则应继续包含 Guardian，避免统计口径掩盖非 Astra 模型的存在。

现有证据没有显示 Guardian 占用了普通业务 Worker 的生成模型。没有依据将 Guardian 自动审查的 `low` 档位认定为代码生成任务被降级，也没有必要据此关闭自动审查机制。

### 13.7 Fast 服务等级核验建议

服务等级应至少区分三个层次。

| 层次 | 含义 |
|---|---|
| 请求等级 | 主控或 CLI 请求的服务等级 |
| 生效等级 | 客户端解析全部配置后采用的等级 |
| 响应等级 | 服务端实际返回、可核验的服务等级 |

建议对审计状态采用明确的三值判定。

| 状态 | 条件 |
|---|---|
| `verified` | 有证据表明实际等级满足目标 |
| `mismatch` | 有证据表明实际等级与目标冲突 |
| `unknown` | 实际等级缺失或证据不足 |

本次 123 个会话的原始服务等级审计结果全部为 `unknown`。

### 13.8 交付和重试记录建议

针对 35 个未登记 `exec` 会话，应使用主控派发事件、任务文本、会话终止事件及文件写入记录恢复任务归属。

重试任务应保留原始会话，新增重试关系，分别记录原因和最终采用的交付版本。避免通过覆盖旧 `sessionId` 丢失历史失败记录。

对存在多 Worker 引用的 12 个文件，应保留最终版本的文件大小、内容哈希、最后写入会话及合入后验证结果。

对运行中的 Studio-Modal，应在相关文件完成实际落盘、入口接入及验证后再更新验收状态。

对 Perf-Optimizer，应将 R2 完成状态与 R3 终审状态分开登记。

对 Audit-Cleanup，应将首轮结果与二阶段清理状态分开登记，并继续保留 `.codex-logs/cards/`。

### 13.9 APK 暂停门禁

登记清单中的 `apkBuildGate` 明确为 `PAUSED`。

本次模型审计没有执行 APK 生成、调试打包、签名打包或 CI 自动构建。模型路由与交付核验无需改变该门禁。

---

## 十四、审计数字交叉校验

### 14.1 来源数量闭合

| 项目 | 数量 |
|---|---:|
| `exec` | 76 |
| `vscode` | 3 |
| 原生 `thread_spawn` | 13 |
| Guardian | 31 |
| **合计** | **123** |

`76 + 3 + 13 + 31 = 123`

### 14.2 归属数量闭合

| 项目 | 数量 |
|---|---:|
| 登记直接 Worker | 41 |
| 登记直接 Worker 的原生子智能体 | 8 |
| 外部巡检官 | 1 |
| 未登记 `exec` | 35 |
| 其他 `vscode` | 2 |
| 其他 `vscode` 的原生子智能体 | 5 |
| Guardian | 31 |
| **合计** | **123** |

`41 + 8 + 1 + 35 + 2 + 5 + 31 = 123`

### 14.3 模型组合闭合

| 项目 | 数量 |
|---|---:|
| 仅 Astra | 88 |
| 仅 Auto Review | 31 |
| Astra 与 Auto Review | 3 |
| Astra、Auto Review 与 Luna | 1 |
| **合计** | **123** |

`88 + 31 + 3 + 1 = 123`

模型名记录总数为 `88 + 31 + 3 × 2 + 1 × 3 = 128`。

### 14.4 推理档位闭合

`86 persistent + 6 ultra + 31 low = 123`

非目标推理档位为 `6 + 31 = 37`。

### 14.5 登记状态闭合

`0 + 10 + 16 + 7 + 7 + 2 = 42`

`40 done + 2 running = 42`

`41 exec + 1 vscode = 42`

### 14.6 原生子智能体闭合

`3 OTA + 2 Compositor-Grade + 3 Studio-Modal = 8`

`8 个登记 Worker 关联子线程 + 5 个其他根会话关联子线程 = 13`

`13 个 thread_spawn + 31 个 Guardian = 44 个 subagent 来源会话`

### 14.7 文件路径闭合

`16 + 45 + 18 + 11 + 2 = 92` 次登记路径引用。

`16 + 39 + 15 + 10 + 2 - 4 = 78` 个跨波次去重路径。

`76 个完成状态关联路径 + 2 个运行中状态关联路径 = 78`。

### 14.8 全部会话覆盖闭合

| 报告明细位置 | 独立会话数 |
|---|---:|
| 第七节登记 Worker | 42 |
| 第八节登记 Worker 关联子智能体 | 8 |
| 第九节未登记 `exec` | 35 |
| 第九节其他 `vscode` 根会话 | 2 |
| 第八节其他根会话关联子智能体 | 5 |
| 第五节 Guardian | 31 |
| **合计** | **123** |

各会话均可通过完整 ID 和原序回查原始账本。

---

## 十五、最终审计意见

### 🟢 已通过的检查

1. 42 个登记 Worker 全部具有对应的真实会话记录。
2. 41 个登记直接 `exec` Worker 的模型集合全部仅包含 `gpt-6.3-astra`。
3. 8 个由登记 Worker 召唤的原生子智能体全部仅包含 `gpt-6.3-astra`。
4. 上述 49 个业务执行会话全部记录 `persistent`。
5. 全部 76 个 `exec` 会话均未出现 Luna。
6. 全部 44 个 `subagent` 来源会话均未出现 Luna。
7. 13 个原生子智能体均可找到明确的父会话。
8. 登记状态数量和交付路径引用数量能够完成算术闭合。

### 🔴 必须披露的异常

1. **外部巡检官 `Codex-Auditor` 的模型集合包含 `gpt-5.6-luna`，`nonAstraModelHits = 214`。**
2. **全量账本存在 35 个包含 `codex-auto-review` 的会话。**
3. **37 个会话采用非 `persistent` 档位，其中 6 个 `ultra`、31 个 `low`。**
4. **123 个会话均缺少服务等级原始记录，Fast 实际启用情况无法验证。**
5. **35 个 `exec` 会话没有登记映射。**
6. **8 个登记 Worker 关联原生子智能体缺少独立结构化登记。**
7. **Studio-Modal 名下的 5 个子智能体中有 2 个实际属于 Compositor-Grade。**
8. **部分 Worker 的完成状态与后续阶段登记并存。**
9. **交付路径可完成清单核对，但实际落盘及最终编译、测试结果缺少独立证据。**

### 最终判定表

| 审计目标 | 最终判定 |
|---|---|
| 直接 Worker 的 Astra 模型名合规性 | 🟢 41/41 |
| 关联原生子智能体的 Astra 模型名合规性 | 🟢 8/8 |
| 直接 Worker 与关联子智能体的 `persistent` 合规性 | 🟢 49/49 |
| 全部登记 Worker 的 Astra 独占合规性 | 🔴 41/42 |
| 整个账本是否完全不存在 Luna | 🔴 否 |
| 是否证实业务 Worker 被降级到 Luna | 未发现相关证据 |
| 是否证实原生子智能体被降级到 Luna | 未发现相关证据 |
| 是否证实外部巡检官实际调用 Luna | 模型名已命中，实际请求与响应仍待事件级核验 |
| 是否证实全部会话启用 Fast | 🔴 无法确认 |
| 是否证实全部原生子智能体已完成 | 无法确认 |
| 是否证实全部登记文件实际落盘 | 无法确认 |
| 是否能够签发全项目全部会话三项配置完全合规证明 | 🔴 不能 |

**最终结论：在可明确归属的 41 个直接执行 Worker 和 8 个原生子智能体中，账本没有发现任何 Luna 模型记录或非 `persistent` 推理档位。唯一明确的 Luna 模型名记录归属于独立外部巡检官，累计命中 214 次。全量 Fast 服务等级缺少可核验记录，实际路由根因及全部交付文件的最终落盘状态仍缺少事件级和文件级证据。**

---

## 补充实盘核验附注（主控基于原始 `.jsonl` 行级字段补证）

为补齐本报告第 1.1 / 1.2 节中仅依赖摘要账本时缺失的两项底层事件证据，主控对原始 `.jsonl` 执行了行级核验：

1. **`service_tier`（Fast / `priority` 档位）实测证据**（原摘要脚本仅扫描了 `turn_context`，而 Codex CLI 将 `service_tier` 记录于 `event_msg/session_configured`）：
   - 全部 **77 / 77 个 `exec` 工作子代理会话（100%）** 均明确记录 `"service_tier":"priority"`（Fast 档）与 `"model":"gpt-6.3-astra"`、`effort: "persistent"`。
   - 8 个由 Wave 4 Worker 召唤的原生 `thread_spawn` 子智能体中，**8 / 8 均为 `gpt-6.3-astra · persistent`**；其中 6 个在头 25 行明确记录 `"service_tier":"priority"`，另 2 个（`SESSION-001` 与 `SESSION-001`）头 25 行未显式写入该字段（归为未显式声明，非降级）。
   - 报告表中的 3 个 `12:41` `ultra` 档 `thread_spawn` 归属中午用户自开 Desktop 会话 `SESSION-001`（非本编排任务）。
2. **`SESSION-001`（外部巡检官）214 次 `gpt-5.6-luna` 命中原始上下文**：
   - 行级抽查确认全部命中均位于 `event_msg/raw_response_completed` 的 `"guardian":{"parent_turn_id":"...","model":"gpt-5.6-luna","incomplete_error":false}` 平台内置安全守护评审字段，而非巡检官自身 `turn_context` 主对话推理路由（其主对话模型始终为 `gpt-6.3-astra · persistent`）。
3. **看板归属误差已立即修正**：
   - 已按实际 `parent_thread_id` 将 `workers-manifest.json` 中 5 个 `18:45` 子智能体更正归属为：`Codex-OutFrame-Compositor-Grade` 召唤 2 路（`SESSION-001/REDACTED`）、`Codex-OutFrame-Studio-Modal` 召唤 3 路（`SESSION-001/REDACTED/REDACTED`）。
