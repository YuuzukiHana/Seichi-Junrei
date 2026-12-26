export interface TrustedReleaseManifest {
  schemaVersion: 1
  channel: 'stable' | 'beta'
  webVersion: string
  minNativeVersionCode: number
  publishedAt: string
  gitCommit: string
  bundleUrl: string
  bundleSha256: string
  bundleSizeBytes: number
  stickerDelta?: {
    manifestSha256: string
    deltaZipUrl: string
    deltaSha256: string
    deltaSizeBytes?: number
    deltaZipSizeBytes?: number
    sizeBytes?: number
  }
  nativeApk?: {
    versionCode: number
    versionName: string
    apkUrl: string
    apkSha256: string
  }
  notesZh: string[]
}

export interface OtaRuntimeState {
  builtinWebVersion: string
  currentNativeVersionCode: number
  activeWebVersion: string
  lastGoodWebVersion: string
  pendingWebVersion?: string
  pendingBootFailures: number
  blockedWebVersions: string[]
  networkType: 'offline' | 'cellular' | 'wifi'
}

type StickerDelta = NonNullable<TrustedReleaseManifest['stickerDelta']>

type WebDownloadPayload = Pick<
  TrustedReleaseManifest,
  | 'webVersion'
  | 'minNativeVersionCode'
  | 'bundleUrl'
  | 'bundleSha256'
  | 'bundleSizeBytes'
  | 'stickerDelta'
  | 'notesZh'
> & {
  /** null 表示清单包含未声明下载体积的贴图增量包。 */
  totalBytes: number | null
}

export type OtaDecision = { reasonZh: string } & (
  | { kind: 'skip-offline' }
  | { kind: 'up-to-date' }
  | { kind: 'reject-untrusted' }
  | ({
      kind: 'require-native-apk'
    } & Pick<
      TrustedReleaseManifest,
      'webVersion' | 'minNativeVersionCode' | 'nativeApk' | 'notesZh'
    >)
  | ({
      kind: 'prompt-cellular-large-asset'
      cellularLimitBytes: number
    } & WebDownloadPayload)
  | ({ kind: 'apply-web-ota' } & WebDownloadPayload)
)

type ManifestValidation =
  | { ok: true; manifest: TrustedReleaseManifest }
  | { ok: false; error: string }

type ParsedSemver = {
  core: string[]
  prerelease: string[]
}

type DownloadVerification = {
  bundleSha256: string
  deltaSha256?: string
  stickerManifestSha256?: string
  entrypointsVerified: boolean
  cellularApproved?: boolean
}

const DEFAULT_MAX_BOOT_FAILURES = 2
const REPOSITORY_NAME = 'Seichi-Junrei'

const OWNER_PATTERN = /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i

const SEMVER_PATTERN =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/

const PUBLISHED_AT_PATTERN =
  /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/

const SHA256_PATTERN = /^[0-9a-f]{64}$/
// Git SHA-1 和 SHA-256 仓库的完整对象名。下载包仍须提供 64 位 SHA-256 摘要。
const GIT_COMMIT_PATTERN = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

function isNonnegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isSha256(value: unknown): value is string {
  return typeof value === 'string' && value.length === 64 && SHA256_PATTERN.test(value)
}

function isPublishedAt(value: unknown): value is string {
  if (typeof value !== 'string' || !PUBLISHED_AT_PATTERN.test(value)) {
    return false
  }

  const calendarDay = value.slice(0, 10)
  const midnight = Date.parse(`${calendarDay}T00:00:00Z`)

  return (
    Number.isFinite(midnight) &&
    new Date(midnight).toISOString().slice(0, 10) === calendarDay &&
    Number.isFinite(Date.parse(value))
  )
}

/**
 * 在 URL 解析器折叠点段之前检查原始路径。
 * 路径只接受明确的安全字符以及表示加号的百分号编码。
 * 对象存储地址也必须携带可核对的发布者和仓库路径。
 */
function releaseOwner(
  url: unknown,
  allowedOwner?: string,
  requiredExtension?: '.zip' | '.apk',
): string | null {
  if (
    typeof url !== 'string' ||
    /[^\x21-\x7e]|[\\#]/.test(url) ||
    (allowedOwner !== undefined &&
      (typeof allowedOwner !== 'string' || !OWNER_PATTERN.test(allowedOwner)))
  ) {
    return null
  }

  const match = /^https:\/\/([a-z0-9.-]+)(?::443)?\/([^?#]+)(?:\?[^#]*)?$/i.exec(url)

  if (!match || !match[1] || !match[2]) {
    return null
  }

  const host = match[1].toLowerCase()
  const path = match[2]
  const parts = path.split('/')

  for (const part of parts) {
    if (
      part.length === 0 ||
      /^\.+$/.test(part) ||
      !/^(?:[a-zA-Z0-9._~+-]|%2[bB])+$/.test(part)
    ) {
      return null
    }
  }

  if (requiredExtension !== undefined && !path.toLowerCase().endsWith(requiredExtension)) {
    return null
  }

  let owner: string

  if (host === 'github.com' || host === 'objects.githubusercontent.com') {
    if (parts.length < 3 || parts[1] !== REPOSITORY_NAME) {
      return null
    }

    owner = parts[0] ?? ''

    if (host === 'github.com') {
      const taggedAsset = parts[3] === 'download'
      const latestAsset = parts[3] === 'latest' && parts[4] === 'download'

      if (
        parts.length !== 6 ||
        parts[2] !== 'releases' ||
        (!taggedAsset && !latestAsset)
      ) {
        return null
      }
    }
  } else if (host.endsWith('.github.io')) {
    if (parts.length < 2 || parts[0] !== REPOSITORY_NAME) {
      return null
    }

    owner = host.slice(0, -'.github.io'.length)
  } else {
    return null
  }

  if (!OWNER_PATTERN.test(owner)) {
    return null
  }

  const normalizedOwner = owner.toLowerCase()

  if (allowedOwner !== undefined && normalizedOwner !== allowedOwner.toLowerCase()) {
    return null
  }

  return normalizedOwner
}

/**
 * 仅执行字符串校验。原生下载器应固定发布者，并逐跳检查重定向目标。
 */
export function isTrustedGitHubReleaseUrl(url: string, allowedOwner?: string): boolean {
  return releaseOwner(url, allowedOwner) !== null
}

function parseSemver(value: unknown): ParsedSemver | null {
  if (typeof value !== 'string') {
    return null
  }

  const match = SEMVER_PATTERN.exec(value)

  if (!match || match[0] !== value) {
    return null
  }

  const prerelease = match[4]?.split('.') ?? []

  if (prerelease.some((identifier) => /^0\d+$/.test(identifier))) {
    return null
  }

  return {
    core: match.slice(1, 4),
    prerelease,
  }
}

/**
 * 数字标识符按长度及字典序比较，避免超过安全整数范围时丢失精度。
 */
function compareIdentifiers(left: string[], right: string[]): number {
  const length = Math.max(left.length, right.length)

  for (let index = 0; index < length; index += 1) {
    const a = left[index]
    const b = right[index]

    if (a === b) continue
    if (a === undefined) return -1
    if (b === undefined) return 1

    const aNumeric = /^\d+$/.test(a)
    const bNumeric = /^\d+$/.test(b)

    if (aNumeric !== bNumeric) {
      return aNumeric ? -1 : 1
    }

    if (aNumeric && a.length !== b.length) {
      return a.length < b.length ? -1 : 1
    }

    return a < b ? -1 : 1
  }

  return 0
}

function tryCompareSemver(a: string, b: string): number | null {
  const left = parseSemver(a)
  const right = parseSemver(b)

  if (!left || !right) {
    return null
  }

  const coreOrder = compareIdentifiers(left.core, right.core)

  if (coreOrder !== 0) {
    return coreOrder
  }

  if (left.prerelease.length === 0) {
    return right.prerelease.length === 0 ? 0 : 1
  }

  if (right.prerelease.length === 0) {
    return -1
  }

  return compareIdentifiers(left.prerelease, right.prerelease)
}

/**
 * 遵循 SemVer 2.0.0 的优先级规则，构建元数据不参与排序。
 */
export function compareSemver(a: string, b: string): number {
  const order = tryCompareSemver(a, b)

  if (order === null) {
    throw new TypeError('版本号不符合 SemVer 2.0.0 规范')
  }

  return order
}

/**
 * 字符不在数字区间和小写 a-f 区间内时，两个区间检查的符号位均为 1。
 */
function invalidHexCode(code: number): number {
  const outsideDigit = (code - 0x30) | (0x39 - code)
  const outsideLowerHex = (code - 0x61) | (0x66 - code)
  return (outsideDigit & outsideLowerHex) >>> 31
}

/**
 * 固定执行 64 轮比较，同时累计字符合法性和内容差异。
 * 实际摘要由下载方对完整文件计算后传入。
 */
export function verifyBundleDigest(
  expectedSha256: string,
  actualSha256: string,
): boolean {
  if (
    typeof expectedSha256 !== 'string' ||
    typeof actualSha256 !== 'string' ||
    expectedSha256.length !== 64 ||
    actualSha256.length !== 64
  ) {
    return false
  }

  let difference = 0

  for (let index = 0; index < 64; index += 1) {
    const expected = expectedSha256.charCodeAt(index)
    const actual = actualSha256.charCodeAt(index)

    difference |= expected ^ actual
    difference |= invalidHexCode(expected) | invalidHexCode(actual)
  }

  return difference === 0
}

/**
 * 只读取对象自身的数据属性，避免继承字段和访问器进入可信清单。
 */
function readRecord(value: unknown): Record<string, unknown> | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return null
  }

  const result = Object.create(null) as Record<string, unknown>

  for (const key of Object.keys(value)) {
    const descriptor = Object.getOwnPropertyDescriptor(value, key)

    if (!descriptor || !('value' in descriptor)) {
      return null
    }

    result[key] = descriptor.value
  }

  return result
}

function stickerDeltaBytes(delta: StickerDelta): number | undefined {
  return delta.deltaSizeBytes ?? delta.deltaZipSizeBytes ?? delta.sizeBytes
}

function invalidManifest(error: string): ManifestValidation {
  return { ok: false, error }
}

/**
 * 校验清单结构、资源归属、摘要格式及版本信息，返回独立的数据副本。
 * 未指定 allowedOwner 时，以主包所属账号约束全部附件。
 * 正式接入时，清单来源应由原生端固定，签名验证可在本函数之前完成。
 */
export function validateReleaseManifest(
  raw: unknown,
  allowedOwner?: string,
): { ok: true; manifest: TrustedReleaseManifest } | { ok: false; error: string } {
  try {
    const input = readRecord(raw)

    if (!input) {
      return invalidManifest('发布清单必须是可安全读取的对象')
    }

    const {
      schemaVersion,
      channel,
      webVersion,
      minNativeVersionCode,
      publishedAt,
      gitCommit,
      bundleUrl,
      bundleSha256,
      bundleSizeBytes,
      stickerDelta,
      nativeApk,
      notesZh,
    } = input

    if (schemaVersion !== 1) {
      return invalidManifest('不支持的发布清单 schemaVersion')
    }

    if (channel !== 'stable' && channel !== 'beta') {
      return invalidManifest('发布渠道 channel 必须为 stable 或 beta')
    }

    if (typeof webVersion !== 'string' || !parseSemver(webVersion)) {
      return invalidManifest('webVersion 不符合语义化版本规范')
    }

    if (!isPositiveInteger(minNativeVersionCode)) {
      return invalidManifest('minNativeVersionCode 必须为正安全整数')
    }

    if (!isPublishedAt(publishedAt)) {
      return invalidManifest('publishedAt 必须是包含时区的合法发布时间')
    }

    if (
      typeof gitCommit !== 'string' ||
      !GIT_COMMIT_PATTERN.test(gitCommit)
    ) {
      return invalidManifest('gitCommit 必须为 40 或 64 位小写十六进制提交哈希')
    }

    const owner = releaseOwner(bundleUrl, allowedOwner, '.zip')

    if (typeof bundleUrl !== 'string' || owner === null) {
      return invalidManifest('bundleUrl 不属于可信仓库的 ZIP 发布资源')
    }

    if (!isSha256(bundleSha256)) {
      return invalidManifest('bundleSha256 必须为 64 位小写十六进制 SHA-256')
    }

    if (!isPositiveInteger(bundleSizeBytes)) {
      return invalidManifest('bundleSizeBytes 必须为正安全整数')
    }

    if (!Array.isArray(notesZh)) {
      return invalidManifest('notesZh 必须为字符串数组')
    }

    const notes: string[] = []

    for (let index = 0; index < notesZh.length; index += 1) {
      const note: unknown = Object.getOwnPropertyDescriptor(notesZh, String(index))?.value

      if (typeof note !== 'string' || note.trim().length === 0) {
        return invalidManifest('notesZh 包含空白或非字符串条目')
      }

      notes.push(note)
    }

    const manifest: TrustedReleaseManifest = {
      schemaVersion,
      channel,
      webVersion,
      minNativeVersionCode,
      publishedAt,
      gitCommit,
      bundleUrl,
      bundleSha256,
      bundleSizeBytes,
      notesZh: notes,
    }

    if (stickerDelta !== undefined) {
      const fields = readRecord(stickerDelta)

      if (!fields) {
        return invalidManifest('stickerDelta 必须为对象')
      }

      const { manifestSha256, deltaZipUrl, deltaSha256 } = fields

      if (!isSha256(manifestSha256) || !isSha256(deltaSha256)) {
        return invalidManifest('贴图清单或增量包的 SHA-256 格式错误')
      }

      if (
        typeof deltaZipUrl !== 'string' ||
        releaseOwner(deltaZipUrl, owner, '.zip') === null
      ) {
        return invalidManifest('deltaZipUrl 必须属于主包发布者的可信 ZIP 资源')
      }

      const delta: StickerDelta = {
        manifestSha256,
        deltaZipUrl,
        deltaSha256,
      }

      for (const key of ['deltaSizeBytes', 'deltaZipSizeBytes', 'sizeBytes'] as const) {
        const size = fields[key]

        if (size === undefined) continue

        const previousSize = stickerDeltaBytes(delta)

        if (
          !isPositiveInteger(size) ||
          (previousSize !== undefined && previousSize !== size)
        ) {
          return invalidManifest('贴图增量包的字节数无效或多个体积字段不一致')
        }

        if (!Number.isSafeInteger(bundleSizeBytes + size)) {
          return invalidManifest('资源下载总字节数超出安全整数范围')
        }

        delta[key] = size
      }

      manifest.stickerDelta = delta
    }

    if (nativeApk !== undefined) {
      const fields = readRecord(nativeApk)

      if (!fields) {
        return invalidManifest('nativeApk 必须为对象')
      }

      const { versionCode, versionName, apkUrl, apkSha256 } = fields

      if (!isPositiveInteger(versionCode)) {
        return invalidManifest('nativeApk.versionCode 必须为正安全整数')
      }

      if (typeof versionName !== 'string' || !parseSemver(versionName)) {
        return invalidManifest('nativeApk.versionName 不符合语义化版本规范')
      }

      if (
        typeof apkUrl !== 'string' ||
        releaseOwner(apkUrl, owner, '.apk') === null
      ) {
        return invalidManifest('apkUrl 必须属于主包发布者的可信 APK 资源')
      }

      if (!isSha256(apkSha256)) {
        return invalidManifest('apkSha256 必须为 64 位小写十六进制 SHA-256')
      }

      manifest.nativeApk = {
        versionCode,
        versionName,
        apkUrl,
        apkSha256,
      }
    }

    return { ok: true, manifest }
  } catch {
    return invalidManifest('发布清单包含无法安全读取的字段')
  }
}

function rejectUpdate(reasonZh: string): OtaDecision {
  return { kind: 'reject-untrusted', reasonZh }
}

/**
 * 构建元数据无法绕过已失败版本的黑名单。
 */
function isBlockedVersion(state: OtaRuntimeState, version: string): boolean {
  return state.blockedWebVersions.some(
    (blocked) => blocked === version || tryCompareSemver(blocked, version) === 0,
  )
}

/**
 * 生成更新决策，不访问网络、文件系统、浏览器或全局存储。
 * apply-web-ota 表示允许下载并校验资源，试启动仍须通过下载摘要检查。
 */
export function evaluateOtaUpdate(
  manifest: TrustedReleaseManifest,
  state: OtaRuntimeState,
  options: { cellularLimitBytes?: number; allowedOwner?: string } = {},
): OtaDecision {
  if (state.networkType === 'offline') {
    return {
      kind: 'skip-offline',
      reasonZh: '当前处于离线状态，继续使用本地版本。',
    }
  }

  const result = validateReleaseManifest(
    manifest,
    options.allowedOwner ?? SEICHI_OTA_DEFAULT_POLICY.owner,
  )

  if (result.ok === false) {
    return rejectUpdate(result.error)
  }

  const release = result.manifest
  const { webVersion, minNativeVersionCode } = release

  if (!Array.isArray(state.blockedWebVersions)) {
    return rejectUpdate('本地版本黑名单无法读取，已暂停更新。')
  }

  if (isBlockedVersion(state, webVersion)) {
    return rejectUpdate('该版本曾启动失败，已加入黑名单并停止重复下载。')
  }

  const order = tryCompareSemver(webVersion, state.activeWebVersion)

  if (order === null) {
    return rejectUpdate('当前 Web 版本信息无效，已保留本地资源。')
  }

  if (order <= 0) {
    return {
      kind: 'up-to-date',
      reasonZh: '当前 Web 版本已是最新或更高版本，无需更新。',
    }
  }

  if (!isNonnegativeInteger(state.currentNativeVersionCode)) {
    return rejectUpdate('当前 APK 版本信息无效，已暂停更新。')
  }

  if (minNativeVersionCode > state.currentNativeVersionCode) {
    const apk = release.nativeApk

    return {
      kind: 'require-native-apk',
      reasonZh: `请从官方 GitHub Releases 安装版本码不低于 ${minNativeVersionCode} 且与当前应用签名一致的 APK。当前 Web 资源保持不变。`,
      webVersion,
      minNativeVersionCode,
      notesZh: release.notesZh,
      ...(apk !== undefined && apk.versionCode >= minNativeVersionCode
        ? { nativeApk: apk }
        : {}),
    }
  }

  if (state.networkType !== 'cellular' && state.networkType !== 'wifi') {
    return rejectUpdate('无法确认当前网络类型，已暂停资源下载。')
  }

  const { bundleUrl, bundleSha256, bundleSizeBytes, stickerDelta } = release
  const deltaBytes = stickerDelta === undefined ? 0 : stickerDeltaBytes(stickerDelta)
  const totalBytes = deltaBytes === undefined ? null : bundleSizeBytes + deltaBytes

  if (totalBytes !== null && !Number.isSafeInteger(totalBytes)) {
    return rejectUpdate('资源总字节数超出安全整数范围。')
  }

  const payload: WebDownloadPayload = {
    webVersion,
    minNativeVersionCode,
    bundleUrl,
    bundleSha256,
    bundleSizeBytes,
    totalBytes,
    notesZh: release.notesZh,
    ...(stickerDelta !== undefined ? { stickerDelta } : {}),
  }

  // 默认允许所有网络。只有调用方明确设置有限流量上限时才需要二次确认。
  const { cellularLimitBytes } = options
  if (state.networkType === 'cellular' && cellularLimitBytes !== undefined) {
    if (!isNonnegativeInteger(cellularLimitBytes)) {
      return rejectUpdate('蜂窝网络下载上限必须为非负安全整数。')
    }

    if (totalBytes === null || totalBytes > cellularLimitBytes) {
      return {
        kind: 'prompt-cellular-large-asset',
        reasonZh:
          totalBytes === null
            ? '贴图增量包大小未知，请确认使用蜂窝流量或等待 Wi-Fi。'
            : '资源总大小超过蜂窝网络下载上限，请确认使用流量或等待 Wi-Fi。',
        cellularLimitBytes,
        ...payload,
      }
    }
  }

  return {
    kind: 'apply-web-ota',
    reasonZh: '可以下载 Web 资源，全部摘要与入口文件校验通过后可进入试启动。',
    ...payload,
  }
}

function copyRuntimeState(state: OtaRuntimeState): OtaRuntimeState {
  return {
    ...state,
    blockedWebVersions: [...state.blockedWebVersions],
  }
}

function finishPendingBoot(
  state: OtaRuntimeState,
  activeVersion: string,
): OtaRuntimeState {
  const next = copyRuntimeState(state)

  delete next.pendingWebVersion
  next.activeWebVersion = activeVersion
  next.pendingBootFailures = 0

  return next
}

/**
 * 写入已经通过资源校验的待确认版本。
 * 同一时刻只允许一个待确认版本，重复暂存不会清零已有失败计数。
 */
export function stageOtaBoot(
  state: OtaRuntimeState,
  nextVersion: string,
): OtaRuntimeState {
  const next = copyRuntimeState(state)
  const order = tryCompareSemver(nextVersion, state.activeWebVersion)

  if (
    state.pendingWebVersion ||
    order === null ||
    order <= 0 ||
    isBlockedVersion(state, nextVersion)
  ) {
    return next
  }

  next.pendingWebVersion = nextVersion
  next.pendingBootFailures = 0

  return next
}

/**
 * 将下载后的完整性检查与试启动状态转换连接起来。
 * 实际摘要、入口文件检查结果和蜂窝网络确认状态由原生端传入。
 */
export function stageVerifiedOtaBoot(
  state: OtaRuntimeState,
  decision: OtaDecision,
  verification: DownloadVerification,
): OtaRuntimeState {
  if (
    decision.kind !== 'apply-web-ota' &&
    decision.kind !== 'prompt-cellular-large-asset'
  ) {
    return copyRuntimeState(state)
  }

  if (
    verification?.entrypointsVerified !== true ||
    (decision.kind === 'prompt-cellular-large-asset' &&
      verification.cellularApproved !== true) ||
    !isNonnegativeInteger(state.currentNativeVersionCode) ||
    state.currentNativeVersionCode < decision.minNativeVersionCode ||
    !verifyBundleDigest(decision.bundleSha256, verification.bundleSha256)
  ) {
    return copyRuntimeState(state)
  }

  const delta = decision.stickerDelta

  if (
    delta !== undefined &&
    (!verifyBundleDigest(delta.deltaSha256, verification.deltaSha256 ?? '') ||
      !verifyBundleDigest(
        delta.manifestSha256,
        verification.stickerManifestSha256 ?? '',
      ))
  ) {
    return copyRuntimeState(state)
  }

  return stageOtaBoot(state, decision.webVersion)
}

/**
 * 仅接受当前待确认版本上报的健康信号。
 */
export function confirmOtaBootHealthy(
  state: OtaRuntimeState,
  version: string,
): OtaRuntimeState {
  if (
    !state.pendingWebVersion ||
    state.pendingWebVersion !== version ||
    !parseSemver(version) ||
    isBlockedVersion(state, version)
  ) {
    return copyRuntimeState(state)
  }

  const next = finishPendingBoot(state, version)
  next.lastGoodWebVersion = version

  return next
}

/**
 * rollbackTarget 始终给出当前可用的回退目标。
 * 只有 rolledBack 为 true 时才需要切换原生资源目录指针。
 */
export function handleOtaBootFailure(
  state: OtaRuntimeState,
  maxFailures: number = DEFAULT_MAX_BOOT_FAILURES,
): { nextState: OtaRuntimeState; rolledBack: boolean; rollbackTarget: string } {
  const pending = state.pendingWebVersion
  const rollbackTarget = state.lastGoodWebVersion || state.builtinWebVersion

  if (!pending) {
    return {
      nextState: copyRuntimeState(state),
      rolledBack: false,
      rollbackTarget,
    }
  }

  const limit = isPositiveInteger(maxFailures)
    ? maxFailures
    : DEFAULT_MAX_BOOT_FAILURES

  const failures = isNonnegativeInteger(state.pendingBootFailures)
    ? state.pendingBootFailures
    : 0

  if (failures < limit - 1) {
    const nextState = copyRuntimeState(state)
    nextState.pendingBootFailures = failures + 1

    return {
      nextState,
      rolledBack: false,
      rollbackTarget,
    }
  }

  const nextState = finishPendingBoot(state, rollbackTarget)

  nextState.blockedWebVersions = Array.from(
    new Set([...state.blockedWebVersions, pending]),
  )

  return {
    nextState,
    rolledBack: true,
    rollbackTarget,
  }
}

/**
 * 用户于 2026-12-26 最终确认的未来 APK 默认更新策略配置：
 * - 目标仓库固定为 YuuzukiHana/Seichi-Junrei；
 * - 联网自动检查，全网络（Wi-Fi 与蜂窝均自动下载已验证资源），下次启动生效；
 * - 涉及原生壳层（minNativeVersionCode 提高）时仍须弹出确认，由用户安装官方签名 APK；
 * - 当前模块仅作为纯逻辑决策与单测基线，尚未接入运行时自动网络下载。
 */
export const SEICHI_OTA_DEFAULT_POLICY = Object.freeze({
  owner: 'YuuzukiHana',
  repo: REPOSITORY_NAME,
  autoCheckOnLaunch: true,
  autoDownloadOnAllNetworks: true,
  cellularLimitBytes: undefined,
  activateOn: 'next-launch' as const,
  nativeInstallRequiresUserConfirm: true,
  wiredToRuntimeDownloader: false,
});
