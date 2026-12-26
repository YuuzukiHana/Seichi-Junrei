import { describe, expect, it } from 'vitest'
import {
  compareSemver,
  confirmOtaBootHealthy,
  evaluateOtaUpdate,
  handleOtaBootFailure,
  isTrustedGitHubReleaseUrl,
  SEICHI_OTA_DEFAULT_POLICY,
  stageOtaBoot,
  stageVerifiedOtaBoot,
  validateReleaseManifest,
  verifyBundleDigest,
  type OtaRuntimeState,
  type TrustedReleaseManifest,
} from '../../src/utils/otaUpdatePlan'

const OWNER = 'YuuzukiHana'
const REPOSITORY = 'Seichi-Junrei'
const RELEASE_PATH = `${REPOSITORY}/releases/download/v1.1.0`
const ASSETS = `https://github.com/${OWNER}/${RELEASE_PATH}`
const BUNDLE_URL = `${ASSETS}/seichi-web-bundle-v1.1.0.zip`
const BUNDLE_SHA256 = '0123456789abcdef'.repeat(4)
const STICKER_MANIFEST_SHA256 = 'b'.repeat(64)
const DELTA_SHA256 = 'c'.repeat(64)
const APK_SHA256 = 'd'.repeat(64)
const MIB = 1024 * 1024
const capped = { cellularLimitBytes: 15 * MIB }

function release(
  overrides: Partial<TrustedReleaseManifest> = {},
): TrustedReleaseManifest {
  return {
    schemaVersion: 1,
    channel: 'stable',
    webVersion: '1.1.0',
    minNativeVersionCode: 10000,
    publishedAt: '2027-01-10T12:00:00Z',
    gitCommit: 'a'.repeat(40),
    bundleUrl: BUNDLE_URL,
    bundleSha256: BUNDLE_SHA256,
    bundleSizeBytes: 2 * MIB,
    notesZh: ['更新京都机位与离线贴图'],
    ...overrides,
  }
}

function delta(
  deltaSizeBytes?: number,
): NonNullable<TrustedReleaseManifest['stickerDelta']> {
  return {
    manifestSha256: STICKER_MANIFEST_SHA256,
    deltaZipUrl: `${ASSETS}/stickers-delta-v1.1.0.zip`,
    deltaSha256: DELTA_SHA256,
    ...(deltaSizeBytes === undefined ? {} : { deltaSizeBytes }),
  }
}

function apk(): NonNullable<TrustedReleaseManifest['nativeApk']> {
  return {
    versionCode: 10001,
    versionName: '1.1.0',
    apkUrl: `${ASSETS}/Seichi-Junrei-v1.1.0.apk`,
    apkSha256: APK_SHA256,
  }
}

function runtime(overrides: Partial<OtaRuntimeState> = {}): OtaRuntimeState {
  return {
    builtinWebVersion: '0.9.0',
    currentNativeVersionCode: 10000,
    activeWebVersion: '1.0.0',
    lastGoodWebVersion: '1.0.0',
    pendingBootFailures: 0,
    blockedWebVersions: [],
    networkType: 'wifi',
    ...overrides,
  }
}

function verifiedFiles() {
  return {
    bundleSha256: BUNDLE_SHA256,
    deltaSha256: DELTA_SHA256,
    stickerManifestSha256: STICKER_MANIFEST_SHA256,
    entrypointsVerified: true,
  }
}

describe('GitHub 发布地址白名单', () => {
  it.each([
    BUNDLE_URL,
    `${BUNDLE_URL}?download=1`,
    `https://github.com/${OWNER}/${REPOSITORY}/releases/latest/download/release-manifest.json`,
    `https://github.com:443/${OWNER}/${RELEASE_PATH}/bundle.zip`,
    `https://github.com/${OWNER}/${REPOSITORY}/releases/download/v1.1.0%2Bbuild.5/bundle.zip`,
    `https://objects.githubusercontent.com/${OWNER}/${RELEASE_PATH}/bundle.zip`,
    `https://objects.githubusercontent.com/${OWNER}/${REPOSITORY}/bundles/web.zip`,
    `https://${OWNER}.github.io/${REPOSITORY}/release-manifest.json`,
    `https://${OWNER}.github.io/${REPOSITORY}/assets/web-bundle.zip`,
  ])('接受具有明确仓库归属的 HTTPS 地址 %s', (url) => {
    expect(isTrustedGitHubReleaseUrl(url)).toBe(true)
    expect(isTrustedGitHubReleaseUrl(url, OWNER)).toBe(true)
  })

  it('主机名与 GitHub 账号按大小写不敏感规则匹配', () => {
    const url = `HTTPS://GITHUB.COM/${OWNER.toUpperCase()}/${RELEASE_PATH}/bundle.zip`

    expect(isTrustedGitHubReleaseUrl(url, OWNER)).toBe(true)
    expect(isTrustedGitHubReleaseUrl(BUNDLE_URL, OWNER.toUpperCase())).toBe(true)
  })

  it.each([
    '',
    'javascript:alert(1)',
    'data:text/html,test',
    'file:///Seichi-Junrei/release-manifest.json',
    `http://github.com/${OWNER}/${RELEASE_PATH}/bundle.zip`,
    `ftp://github.com/${OWNER}/${RELEASE_PATH}/bundle.zip`,
    `//github.com/${OWNER}/${RELEASE_PATH}/bundle.zip`,
    `https://github.com.evil.com/${OWNER}/${RELEASE_PATH}/bundle.zip`,
    `https://evilgithub.com/${OWNER}/${RELEASE_PATH}/bundle.zip`,
    `https://github.com./${OWNER}/${RELEASE_PATH}/bundle.zip`,
    `https://cdn.example.org/${OWNER}/${RELEASE_PATH}/bundle.zip`,
    `https://raw.githubusercontent.com/${OWNER}/${REPOSITORY}/main/src/app.ts`,
    `https://github.com@evil.com/${OWNER}/${RELEASE_PATH}/bundle.zip`,
    `https://evil.com@github.com/${OWNER}/${RELEASE_PATH}/bundle.zip`,
    `https://user:password@github.com/${OWNER}/${RELEASE_PATH}/bundle.zip`,
    `https://@github.com/${OWNER}/${RELEASE_PATH}/bundle.zip`,
    `https://github.com:444/${OWNER}/${RELEASE_PATH}/bundle.zip`,
    `https://github.com/${OWNER}/Other/releases/download/v1.1.0/bundle.zip`,
    `https://github.com/${OWNER}/Seichi-Junrei-copy/releases/download/v1.1.0/bundle.zip`,
    `https://github.com/${OWNER}/Other/${RELEASE_PATH}/bundle.zip`,
    `https://github.com/${OWNER}/${REPOSITORY}/blob/main/src/app.ts`,
    `https://github.com/${OWNER}/${REPOSITORY}/raw/main/index.js`,
    `https://github.com/${OWNER}/${REPOSITORY}/archive/refs/heads/main.zip`,
    `https://github.com/${OWNER}/${REPOSITORY}/releases/download/v1.1.0/`,
    `https://github.com/${OWNER}/${REPOSITORY}/releases/download/v1.1.0/nested/bundle.zip`,
    `https://${OWNER}.github.io/Other/${REPOSITORY}/bundle.zip`,
    `https://${OWNER}.github.io.evil.org/${REPOSITORY}/bundle.zip`,
    `https://nested.${OWNER}.github.io/${REPOSITORY}/bundle.zip`,
    `https://github.io/${REPOSITORY}/bundle.zip`,
    `https://objects.githubusercontent.com/${OWNER}/Other/bundle.zip`,
    'https://objects.githubusercontent.com/github-production-release-asset/12345/bundle.zip',
    `https://objects.githubusercontent.com.evil.com/${OWNER}/${RELEASE_PATH}/bundle.zip`,
    `https://github.com/${OWNER}/Other?next=/${RELEASE_PATH}/bundle.zip`,
    `${BUNDLE_URL}#https://evil.com`,
    ` ${BUNDLE_URL}`,
    `${BUNDLE_URL}\n`,
    `${BUNDLE_URL}\t`,
    `https://git\nhub.com/${OWNER}/${RELEASE_PATH}/bundle.zip`,
  ])('拒绝非授权来源或非发布资源地址 %s', (url) => {
    expect(isTrustedGitHubReleaseUrl(url)).toBe(false)
  })

  it.each([
    `https://github.com/${OWNER}/Other/../${RELEASE_PATH}/bundle.zip`,
    `https://github.com/${OWNER}/Other/%2e%2E/${RELEASE_PATH}/bundle.zip`,
    `https://github.com/${OWNER}/${REPOSITORY}/releases/download/../bundle.zip`,
    `https://github.com/${OWNER}/${REPOSITORY}/releases/download/./bundle.zip`,
    `https://github.com/${OWNER}/${REPOSITORY}/releases/download/%2E%2e/bundle.zip`,
    `https://github.com/${OWNER}/${REPOSITORY}/releases/download/%252e%252e/bundle.zip`,
    `${ASSETS}/..%2Fbundle.zip`,
    `${ASSETS}/..%5cbundle.zip`,
    `${ASSETS}/%252e%252e%252fbundle.zip`,
    `${ASSETS}/..\\bundle.zip`,
    `${ASSETS}/%00bundle.zip`,
    `https://${OWNER}.github.io/${REPOSITORY}/../other/bundle.zip`,
    `https://${OWNER}.github.io/${REPOSITORY}/%2e%2e/other/bundle.zip`,
    `https://${OWNER}.github.io/${REPOSITORY}/assets//bundle.zip`,
    `https://objects.githubusercontent.com/${OWNER}/${REPOSITORY}/assets/../../bundle.zip`,
  ])('在路径规范化之前拦截穿越地址 %s', (url) => {
    expect(isTrustedGitHubReleaseUrl(url)).toBe(false)
  })

  it.each([
    `https://github.com/another-owner/${RELEASE_PATH}/bundle.zip`,
    `https://objects.githubusercontent.com/another-owner/${RELEASE_PATH}/bundle.zip`,
    `https://another-owner.github.io/${REPOSITORY}/bundle.zip`,
  ])('固定发布者后拒绝其他账号的资源 %s', (url) => {
    expect(isTrustedGitHubReleaseUrl(url, OWNER)).toBe(false)
  })

  it.each(['', '-owner', 'owner-', 'wrong.owner', 'a--b', 'a'.repeat(40)])(
    '拒绝非法发布者限制 %j',
    (owner) => {
      expect(isTrustedGitHubReleaseUrl(BUNDLE_URL, owner)).toBe(false)
    },
  )
})

describe('SemVer 2.0.0 版本比较', () => {
  it('按数字比较主版本、次版本与修订号', () => {
    expect(compareSemver('1.2.10', '1.2.2')).toBe(1)
    expect(compareSemver('1.12.0', '1.3.200')).toBe(1)
    expect(compareSemver('2.0.0', '11.0.0')).toBe(-1)
    expect(compareSemver('0.0.0', '0.0.0')).toBe(0)
  })

  it('遵循预发布版本的数字与字母标识符优先级', () => {
    const versions = [
      '1.0.0-alpha',
      '1.0.0-alpha.1',
      '1.0.0-alpha.beta',
      '1.0.0-beta',
      '1.0.0-beta.2',
      '1.0.0-beta.11',
      '1.0.0-rc.1',
      '1.0.0',
    ]

    versions.forEach((version, index) => {
      for (const later of versions.slice(index + 1)) {
        expect(compareSemver(version, later)).toBe(-1)
        expect(compareSemver(later, version)).toBe(1)
      }
    })
  })

  it('构建元数据不改变版本优先级', () => {
    expect(compareSemver('1.0.0+build.01', '1.0.0+build.99')).toBe(0)
    expect(compareSemver('1.0.0-rc.2+001', '1.0.0-rc.2')).toBe(0)
    expect(compareSemver('1.0.0+001', '1.0.0')).toBe(0)
  })

  it('超出 JavaScript 安全整数范围的标识符仍能精确比较', () => {
    expect(compareSemver('1.0.9007199254740993', '1.0.9007199254740992')).toBe(1)
    expect(compareSemver('1.0.0-9007199254740993', '1.0.0-9007199254740992')).toBe(1)
    expect(compareSemver('100000000000000000000.0.0', '99999999999999999999.0.0')).toBe(1)
  })

  it('允许包含连字符及字母的合法预发布标识符', () => {
    expect(compareSemver('1.2.3-alpha-1', '1.2.3-alpha-2')).toBe(-1)
    expect(compareSemver('1.2.3-01a', '1.2.3-01b')).toBe(-1)
    expect(compareSemver('1.2.3-Z', '1.2.3-a')).toBe(-1)
  })

  it.each([
    '',
    'v1.2.3',
    '1',
    '1.2',
    '1.2.3.4',
    '01.2.3',
    '1.02.3',
    '1.2.03',
    '1.2.3-01',
    '1.2.3-rc.01',
    '1.2.3-rc..1',
    '1.2.3-',
    '1.2.3+',
    '1.2.3+a..b',
    '1.2.3-alpha_1',
    '1.2.3+build+more',
    '1.2.3-中文',
    '-1.2.3',
    ' 1.2.3',
    '1.2.3 ',
    '1.2.3\n',
  ])('拒绝非法语义化版本 %j', (version) => {
    expect(() => compareSemver(version, '1.0.0')).toThrow(TypeError)
    expect(() => compareSemver('1.0.0', version)).toThrow(TypeError)
  })
})

describe('可信发布清单校验', () => {
  it('接受包含原生 APK 和未声明体积的贴图增量的完整清单', () => {
    const raw = release({ stickerDelta: delta(), nativeApk: apk() })

    expect(validateReleaseManifest(raw, OWNER)).toEqual({
      ok: true,
      manifest: raw,
    })
  })

  it('接受 beta 渠道和不含可选资源的清单', () => {
    const raw = release({
      channel: 'beta',
      webVersion: '1.2.0-beta.3+build.7',
    })

    expect(validateReleaseManifest(raw, OWNER)).toEqual({
      ok: true,
      manifest: raw,
    })
  })

  it('接受合法的闰日和带时区偏移的发布时间', () => {
    const raw = release({ publishedAt: '2028-02-29T23:45:00.123+08:00' })

    expect(validateReleaseManifest(raw).ok).toBe(true)
  })

  it('允许同一账号的 Releases、Pages 和对象存储资源组合', () => {
    const raw = release({
      stickerDelta: {
        ...delta(1024),
        deltaZipUrl: `https://${OWNER}.github.io/${REPOSITORY}/stickers/delta.zip`,
      },
      nativeApk: {
        ...apk(),
        apkUrl: `https://objects.githubusercontent.com/${OWNER}/${REPOSITORY}/app.apk`,
      },
    })

    expect(validateReleaseManifest(raw, OWNER).ok).toBe(true)
  })

  it('拒绝非对象清单', () => {
    for (const raw of [null, undefined, false, '1.0.0', [], 1]) {
      const result = validateReleaseManifest(raw)

      expect(result.ok).toBe(false)

      if (result.ok === false) {
        expect(result.error.length).toBeGreaterThan(0)
      }
    }
  })

  it.each([
    'schemaVersion',
    'channel',
    'webVersion',
    'minNativeVersionCode',
    'publishedAt',
    'gitCommit',
    'bundleUrl',
    'bundleSha256',
    'bundleSizeBytes',
    'notesZh',
  ])('拒绝缺少必填字段 %s 的清单', (field) => {
    const raw: Record<string, unknown> = { ...release() }
    delete raw[field]

    const result = validateReleaseManifest(raw)

    expect(result.ok).toBe(false)

    if (result.ok === false) {
      expect(result.error.length).toBeGreaterThan(0)
    }
  })

  it.each([
    { field: 'schemaVersion', value: 2 },
    { field: 'schemaVersion', value: '1' },
    { field: 'channel', value: 'nightly' },
    { field: 'webVersion', value: 'v1.1.0' },
    { field: 'webVersion', value: '1.01.0' },
    { field: 'webVersion', value: '1.1.0-beta.01' },
    { field: 'webVersion', value: 110 },
    { field: 'minNativeVersionCode', value: 0 },
    { field: 'minNativeVersionCode', value: -1 },
    { field: 'minNativeVersionCode', value: 1.5 },
    { field: 'minNativeVersionCode', value: '10000' },
    { field: 'minNativeVersionCode', value: Number.MAX_SAFE_INTEGER + 1 },
    { field: 'minNativeVersionCode', value: Number.NaN },
    { field: 'publishedAt', value: 'not-a-date' },
    { field: 'publishedAt', value: '2027-02-29T12:00:00Z' },
    { field: 'publishedAt', value: '2027-04-31T12:00:00Z' },
    { field: 'publishedAt', value: '2027-01-10T12:00:00' },
    { field: 'publishedAt', value: '2027-01-10T25:00:00Z' },
    { field: 'gitCommit', value: 'a'.repeat(39) },
    { field: 'gitCommit', value: 'a'.repeat(41) },
    { field: 'gitCommit', value: 'x'.repeat(40) },
    { field: 'gitCommit', value: 'A'.repeat(40) },
    { field: 'bundleUrl', value: 'https://cdn.example.org/bundle.zip' },
    { field: 'bundleUrl', value: `${ASSETS}/source.ts` },
    { field: 'bundleUrl', value: `${ASSETS}/bundle.zip.exe` },
    { field: 'bundleSha256', value: BUNDLE_SHA256.toUpperCase() },
    { field: 'bundleSha256', value: BUNDLE_SHA256.slice(1) },
    { field: 'bundleSha256', value: `${BUNDLE_SHA256}0` },
    { field: 'bundleSha256', value: `${BUNDLE_SHA256.slice(1)}g` },
    { field: 'bundleSha256', value: `${BUNDLE_SHA256}\n` },
    { field: 'bundleSizeBytes', value: 0 },
    { field: 'bundleSizeBytes', value: -1 },
    { field: 'bundleSizeBytes', value: Number.NaN },
    { field: 'bundleSizeBytes', value: Infinity },
    { field: 'bundleSizeBytes', value: 1.1 },
    { field: 'bundleSizeBytes', value: '2450000' },
    { field: 'bundleSizeBytes', value: Number.MAX_SAFE_INTEGER + 1 },
    { field: 'notesZh', value: '更新说明' },
    { field: 'notesZh', value: ['说明', 1] },
    { field: 'notesZh', value: ['   '] },
    { field: 'notesZh', value: new Array<string>(2) },
    { field: 'stickerDelta', value: null },
    { field: 'stickerDelta', value: [] },
    { field: 'stickerDelta', value: {} },
    { field: 'stickerDelta', value: { ...delta(), deltaSha256: 'x'.repeat(64) } },
    { field: 'stickerDelta', value: { ...delta(), manifestSha256: 'abc' } },
    { field: 'stickerDelta', value: { ...delta(), deltaZipUrl: 'https://evil.com/patch.zip' } },
    { field: 'stickerDelta', value: { ...delta(), deltaZipUrl: `${ASSETS}/patch.js` } },
    { field: 'stickerDelta', value: delta(-1) },
    { field: 'stickerDelta', value: delta(0) },
    { field: 'stickerDelta', value: delta(1.5) },
    { field: 'stickerDelta', value: delta(Number.NaN) },
    { field: 'stickerDelta', value: { ...delta(1024), sizeBytes: 2048 } },
    { field: 'nativeApk', value: null },
    { field: 'nativeApk', value: {} },
    { field: 'nativeApk', value: { ...apk(), apkUrl: 'https://evil.com/app.apk' } },
    { field: 'nativeApk', value: { ...apk(), apkUrl: `${ASSETS}/app.zip` } },
    { field: 'nativeApk', value: { ...apk(), apkSha256: 'a'.repeat(63) } },
    { field: 'nativeApk', value: { ...apk(), apkSha256: 'A'.repeat(64) } },
    { field: 'nativeApk', value: { ...apk(), versionCode: 0 } },
    { field: 'nativeApk', value: { ...apk(), versionCode: 1.5 } },
    { field: 'nativeApk', value: { ...apk(), versionName: '1.2.' } },
  ])('拒绝非法字段 $field = $value', ({ field, value }) => {
    const result = validateReleaseManifest({ ...release(), [field]: value })

    expect(result.ok).toBe(false)

    if (result.ok === false) {
      expect(result.error).toMatch(/[\u4e00-\u9fff]/)
    }
  })

  it('拒绝资源总大小发生安全整数溢出的清单', () => {
    const raw = release({
      bundleSizeBytes: Number.MAX_SAFE_INTEGER,
      stickerDelta: delta(1),
    })

    expect(validateReleaseManifest(raw).ok).toBe(false)
  })

  it('主包、贴图增量和原生包均受到发布者约束', () => {
    const other = `https://github.com/another-owner/${RELEASE_PATH}`
    const stickerDelta = { ...delta(), deltaZipUrl: `${other}/stickers.zip` }
    const nativeApk = { ...apk(), apkUrl: `${other}/app.apk` }

    expect(validateReleaseManifest(release(), 'another-owner').ok).toBe(false)
    expect(validateReleaseManifest(release({ stickerDelta }), OWNER).ok).toBe(false)
    expect(validateReleaseManifest(release({ nativeApk }), OWNER).ok).toBe(false)
    expect(validateReleaseManifest(release({ stickerDelta })).ok).toBe(false)
    expect(validateReleaseManifest(release({ nativeApk })).ok).toBe(false)
  })

  it('拒绝仅通过原型链提供的必填字段', () => {
    const inherited: unknown = Object.create(release())

    expect(validateReleaseManifest(inherited).ok).toBe(false)
  })

  it('验证清单时不执行数据访问器', () => {
    const raw = release()
    let reads = 0

    Object.defineProperty(raw, 'bundleUrl', {
      enumerable: true,
      get() {
        reads += 1
        return BUNDLE_URL
      },
    })

    expect(validateReleaseManifest(raw).ok).toBe(false)
    expect(reads).toBe(0)
  })

  it('输入对象无法安全读取时返回校验失败且不抛出异常', () => {
    const raw = new Proxy(release(), {
      ownKeys() {
        throw new Error('清单不可读取')
      },
    })

    expect(validateReleaseManifest(raw).ok).toBe(false)
  })

  it('校验结果与原始对象隔离，并剔除未授权字段', () => {
    const raw = {
      ...release(),
      stickerDelta: delta(1024),
      nativeApk: apk(),
      untrustedRedirect: 'https://evil.com/other.zip',
    }

    const result = validateReleaseManifest(raw, OWNER)

    if (result.ok === false) {
      throw new Error(result.error)
    }

    raw.bundleUrl = 'https://evil.com/modified.zip'
    raw.notesZh.push('外部修改')
    raw.stickerDelta.deltaZipUrl = 'https://evil.com/stickers.zip'
    raw.nativeApk.apkUrl = 'https://evil.com/modified.apk'

    expect(result.manifest).toEqual(
      release({ stickerDelta: delta(1024), nativeApk: apk() }),
    )
    expect(result.manifest).not.toHaveProperty('untrustedRedirect')
  })
})

describe('OTA 更新决策与双层分流', () => {
  it('离线时直接跳过，损坏的清单不影响本地启动', () => {
    const state = runtime({ networkType: 'offline' })
    const decision = evaluateOtaUpdate(release({ bundleSha256: 'invalid' }), state)

    expect(decision.kind).toBe('skip-offline')
    expect(decision.reasonZh).toMatch(/离线/)
    expect(decision).not.toHaveProperty('bundleUrl')
    expect(decision).not.toHaveProperty('nativeApk')
    expect(state).toEqual(runtime({ networkType: 'offline' }))
  })

  it('离线分支在读取清单字段之前返回', () => {
    const raw = new Proxy(release(), {
      ownKeys() {
        throw new Error('离线时不应读取清单')
      },
      get() {
        throw new Error('离线时不应访问清单属性')
      },
    })

    const decision = evaluateOtaUpdate(raw, runtime({ networkType: 'offline' }))

    expect(decision.kind).toBe('skip-offline')
  })

  it('决策时重新校验清单摘要、下载路径和允许的发布者', () => {
    const badDigest = evaluateOtaUpdate(release({ bundleSha256: 'x' }), runtime())
    const badUrl = evaluateOtaUpdate(
      release({ bundleUrl: 'https://evil.com/bundle.zip' }),
      runtime(),
    )
    const wrongOwner = evaluateOtaUpdate(release(), runtime(), {
      allowedOwner: 'another-owner',
    })

    for (const decision of [badDigest, badUrl, wrongOwner]) {
      expect(decision.kind).toBe('reject-untrusted')
      expect(decision).not.toHaveProperty('bundleUrl')
      expect(decision).not.toHaveProperty('nativeApk')
    }
  })

  it.each(['1.1.0', '1.1.0+device.2', '1.2.0', '2.0.0'])(
    '当前版本 %s 大于或等于目标版本时结束更新',
    (activeWebVersion) => {
      const state = runtime({
        activeWebVersion,
        lastGoodWebVersion: activeWebVersion,
      })

      const decision = evaluateOtaUpdate(
        release({ minNativeVersionCode: 10001 }),
        state,
      )

      expect(decision.kind).toBe('up-to-date')
      expect(decision).not.toHaveProperty('bundleUrl')
      expect(decision).not.toHaveProperty('nativeApk')
    },
  )

  it('目标版本在黑名单中时优先拒绝更新', () => {
    const state = runtime({
      activeWebVersion: '1.1.0',
      blockedWebVersions: ['1.1.0'],
    })

    const decision = evaluateOtaUpdate(release(), state)

    expect(decision.kind).toBe('reject-untrusted')
    expect(decision.reasonZh).toMatch(/黑名单/)
    expect(decision).not.toHaveProperty('bundleUrl')
  })

  it('改变构建元数据无法绕过坏版本黑名单', () => {
    const state = runtime({ blockedWebVersions: ['1.1.0+build.1'] })
    const decision = evaluateOtaUpdate(
      release({ webVersion: '1.1.0+build.2' }),
      state,
    )

    expect(decision.kind).toBe('reject-untrusted')
  })

  it('非法本地版本信息不会导致决策函数抛出异常', () => {
    expect(evaluateOtaUpdate(release(), runtime({ activeWebVersion: 'dev' })).kind)
      .toBe('reject-untrusted')

    expect(
      evaluateOtaUpdate(release(), runtime({ currentNativeVersionCode: Number.NaN })).kind,
    ).toBe('reject-untrusted')
  })

  it('较新的预发布版本可进入 Web 更新流程', () => {
    const state = runtime({ activeWebVersion: '1.1.0-beta.2' })
    const raw = release({ channel: 'beta', webVersion: '1.1.0-beta.10' })

    expect(evaluateOtaUpdate(raw, state).kind).toBe('apply-web-ota')
  })

  it('原生版本不足时优先提示官方签名 APK，禁止 Web 热更', () => {
    const raw = release({
      minNativeVersionCode: 10001,
      nativeApk: apk(),
      stickerDelta: delta(20 * MIB),
    })

    const decision = evaluateOtaUpdate(raw, runtime({ networkType: 'cellular' }))

    expect(decision).toMatchObject({
      kind: 'require-native-apk',
      minNativeVersionCode: 10001,
      webVersion: '1.1.0',
      nativeApk: apk(),
      notesZh: raw.notesZh,
    })
    expect(decision.reasonZh).toMatch(/签名/)
    expect(decision.reasonZh).toMatch(/APK/)
    expect(decision).not.toHaveProperty('bundleUrl')
    expect(decision).not.toHaveProperty('bundleSha256')
    expect(decision).not.toHaveProperty('stickerDelta')
  })

  it('缺少 APK 资产时仍阻止旧版原生壳加载不兼容资源', () => {
    const decision = evaluateOtaUpdate(
      release({ minNativeVersionCode: 10001 }),
      runtime(),
    )

    expect(decision.kind).toBe('require-native-apk')
    expect(decision.reasonZh).toContain('GitHub Releases')
    expect(decision).not.toHaveProperty('nativeApk')
    expect(decision).not.toHaveProperty('bundleUrl')
  })

  it('不会向用户推荐低于最低兼容版本的 APK', () => {
    const decision = evaluateOtaUpdate(
      release({ minNativeVersionCode: 10002, nativeApk: apk() }),
      runtime(),
    )

    expect(decision.kind).toBe('require-native-apk')
    expect(decision).not.toHaveProperty('nativeApk')
    expect(decision).not.toHaveProperty('bundleUrl')
  })

  it('原生版本恰好达到最低要求时允许 Web 更新', () => {
    const decision = evaluateOtaUpdate(
      release({ minNativeVersionCode: 10000, nativeApk: apk() }),
      runtime({ currentNativeVersionCode: 10000 }),
    )

    expect(decision).toMatchObject({
      kind: 'apply-web-ota',
      webVersion: '1.1.0',
      bundleUrl: BUNDLE_URL,
      bundleSha256: BUNDLE_SHA256,
      bundleSizeBytes: 2 * MIB,
      totalBytes: 2 * MIB,
    })
    expect(decision).not.toHaveProperty('nativeApk')
    expect(decision.reasonZh).toMatch(/[\u4e00-\u9fff]/)
  })

  it('蜂窝网络下允许小体积纯 Web 更新包', () => {
    const decision = evaluateOtaUpdate(
      release(),
      runtime({ networkType: 'cellular' }),
    )

    expect(decision).toMatchObject({
      kind: 'apply-web-ota',
      totalBytes: 2 * MIB,
    })
  })

  it('默认策略固定目标仓库并要求下次启动生效，原生安装单独确认', () => {
    expect(SEICHI_OTA_DEFAULT_POLICY).toMatchObject({
      owner: OWNER,
      repo: REPOSITORY,
      autoCheckOnLaunch: true,
      autoDownloadOnAllNetworks: true,
      activateOn: 'next-launch',
      nativeInstallRequiresUserConfirm: true,
    })
    const other = release({ bundleUrl: BUNDLE_URL.replace(OWNER, 'other-owner') })
    expect(evaluateOtaUpdate(other, runtime()).kind).toBe('reject-untrusted')
  })

  it.each(['cellular', 'wifi'] as const)('%s 默认允许已验证的大包和未标明大小的贴图增量', (networkType) => {
    for (const stickerDelta of [delta(205 * MIB), delta()]) {
      const raw = release({ stickerDelta, gitCommit: 'e'.repeat(64) })
      const state = runtime({ networkType })
      expect(evaluateOtaUpdate(raw, state).kind).toBe('apply-web-ota')
      expect(evaluateOtaUpdate(raw, state, SEICHI_OTA_DEFAULT_POLICY).kind).toBe('apply-web-ota')
    }
  })

  it('接受完整 Git 对象名且不改变更新包摘要格式', () => {
    for (const size of [40, 64]) {
      expect(validateReleaseManifest(release({ gitCommit: 'e'.repeat(size) })).ok).toBe(true)
    }
    for (const size of [63, 65]) {
      expect(validateReleaseManifest(release({ gitCommit: 'e'.repeat(size) })).ok).toBe(false)
    }
    expect(validateReleaseManifest(release({ bundleSha256: 'e'.repeat(40) })).ok).toBe(false)
  })

  it('显式设置 15 MiB 上限时允许恰好到达上限', () => {
    const raw = release({ stickerDelta: delta(13 * MIB) })
    const decision = evaluateOtaUpdate(raw, runtime({ networkType: 'cellular' }), capped)

    expect(decision).toMatchObject({
      kind: 'apply-web-ota',
      totalBytes: 15 * MIB,
      stickerDelta: delta(13 * MIB),
    })
  })

  it('主包与贴图增量合计超过显式上限一字节时要求确认', () => {
    const raw = release({ stickerDelta: delta(13 * MIB + 1) })
    const decision = evaluateOtaUpdate(raw, runtime({ networkType: 'cellular' }), capped)

    expect(decision).toMatchObject({
      kind: 'prompt-cellular-large-asset',
      totalBytes: 15 * MIB + 1,
      cellularLimitBytes: 15 * MIB,
    })
    expect(decision.reasonZh).toMatch(/蜂窝/)
  })

  it('蜂窝网络设置流量上限后大体积贴图增量包需要用户确认', () => {
    const raw = release({ stickerDelta: delta(100 * MIB) })
    const decision = evaluateOtaUpdate(raw, runtime({ networkType: 'cellular' }), capped)

    expect(decision).toMatchObject({
      kind: 'prompt-cellular-large-asset',
      totalBytes: 102 * MIB,
    })
  })

  it('Wi-Fi 下允许同一份大体积贴图增量包', () => {
    const raw = release({ stickerDelta: delta(100 * MIB) })
    const decision = evaluateOtaUpdate(raw, runtime({ networkType: 'wifi' }))

    expect(decision).toMatchObject({
      kind: 'apply-web-ota',
      totalBytes: 102 * MIB,
      stickerDelta: delta(100 * MIB),
    })
  })

  it('蜂窝网络设置流量上限后未知体积的增量包需要确认', () => {
    const decision = evaluateOtaUpdate(
      release({ stickerDelta: delta() }),
      runtime({ networkType: 'cellular' }),
      capped,
    )

    expect(decision).toMatchObject({
      kind: 'prompt-cellular-large-asset',
      totalBytes: null,
    })
    expect(decision.reasonZh).toMatch(/未知/)
  })

  it('Wi-Fi 下允许文档中未声明增量大小的清单', () => {
    const decision = evaluateOtaUpdate(
      release({ stickerDelta: delta() }),
      runtime(),
    )

    expect(decision).toMatchObject({
      kind: 'apply-web-ota',
      totalBytes: null,
    })
  })

  it('兼容明确声明的增量 ZIP 体积字段并准确计算总量', () => {
    for (const stickerDelta of [
      { ...delta(), deltaZipSizeBytes: 14 * MIB },
      { ...delta(), sizeBytes: 14 * MIB },
      { ...delta(14 * MIB), sizeBytes: 14 * MIB },
    ]) {
      const decision = evaluateOtaUpdate(
        release({ stickerDelta }),
        runtime({ networkType: 'cellular' }),
        capped,
      )

      expect(decision).toMatchObject({
        kind: 'prompt-cellular-large-asset',
        totalBytes: 16 * MIB,
      })
    }
  })

  it('支持自定义蜂窝阈值，纯 Web 包同样计入限制', () => {
    const state = runtime({ networkType: 'cellular' })

    expect(
      evaluateOtaUpdate(release(), state, { cellularLimitBytes: 2 * MIB - 1 }).kind,
    ).toBe('prompt-cellular-large-asset')

    expect(
      evaluateOtaUpdate(release(), state, { cellularLimitBytes: 2 * MIB }).kind,
    ).toBe('apply-web-ota')

    expect(
      evaluateOtaUpdate(release(), state, { cellularLimitBytes: 0 }).kind,
    ).toBe('prompt-cellular-large-asset')
  })

  it.each([-1, 1.5, Number.NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])(
    '拒绝无效的蜂窝网络字节上限 %s',
    (cellularLimitBytes) => {
      const decision = evaluateOtaUpdate(
        release(),
        runtime({ networkType: 'cellular' }),
        { cellularLimitBytes },
      )

      expect(decision.kind).toBe('reject-untrusted')
      expect(decision).not.toHaveProperty('bundleUrl')
    },
  )

  it('决策载荷与原清单隔离，不修改运行时状态', () => {
    const stickerDelta = delta(1024)
    const raw = release({ stickerDelta })
    const state = runtime({ blockedWebVersions: ['0.9.1'] })

    Object.freeze(state.blockedWebVersions)
    Object.freeze(state)

    const decision = evaluateOtaUpdate(raw, state)

    raw.notesZh.push('外部修改')
    stickerDelta.deltaZipUrl = 'https://evil.com/other.zip'

    expect(decision).toMatchObject({
      kind: 'apply-web-ota',
      stickerDelta: delta(1024),
      notesZh: ['更新京都机位与离线贴图'],
    })
    expect(state).toEqual(runtime({ blockedWebVersions: ['0.9.1'] }))
  })
})

describe('SHA-256 摘要与试启动完整性门禁', () => {
  it('接受两个完全相同的 64 位小写十六进制摘要', () => {
    expect(verifyBundleDigest(BUNDLE_SHA256, BUNDLE_SHA256)).toBe(true)
    expect(verifyBundleDigest('0'.repeat(64), '0'.repeat(64))).toBe(true)
    expect(verifyBundleDigest('f'.repeat(64), 'f'.repeat(64))).toBe(true)
  })

  it.each([
    '',
    'a'.repeat(63),
    'a'.repeat(65),
    'x'.repeat(64),
    'A'.repeat(64),
    BUNDLE_SHA256.toUpperCase(),
    `${BUNDLE_SHA256}\n`,
    `${BUNDLE_SHA256.slice(0, 63)} `,
    `${BUNDLE_SHA256.slice(0, 63)}:`,
    `${BUNDLE_SHA256.slice(0, 63)}g`,
    `${BUNDLE_SHA256.slice(0, 63)}中`,
  ])('即使内容相同也拒绝不符合格式的摘要 %j', (invalid) => {
    expect(verifyBundleDigest(invalid, invalid)).toBe(false)
    expect(verifyBundleDigest(BUNDLE_SHA256, invalid)).toBe(false)
    expect(verifyBundleDigest(invalid, BUNDLE_SHA256)).toBe(false)
  })

  it('检测摘要任意位置的单字符篡改', () => {
    for (let index = 0; index < BUNDLE_SHA256.length; index += 1) {
      const replacement = BUNDLE_SHA256[index] === '0' ? '1' : '0'
      const changed =
        BUNDLE_SHA256.slice(0, index) +
        replacement +
        BUNDLE_SHA256.slice(index + 1)

      expect(verifyBundleDigest(BUNDLE_SHA256, changed)).toBe(false)
      expect(verifyBundleDigest(changed, BUNDLE_SHA256)).toBe(false)
    }
  })

  it('下载主包摘要不匹配时拒绝切换并保留当前稳定包', () => {
    const state = runtime({ blockedWebVersions: ['0.9.1'] })
    const decision = evaluateOtaUpdate(release(), state)

    expect(decision.kind).toBe('apply-web-ota')

    const next = stageVerifiedOtaBoot(state, decision, {
      ...verifiedFiles(),
      bundleSha256: 'f'.repeat(64),
    })

    expect(next).toEqual(state)
    expect(next.pendingWebVersion).toBeUndefined()
    expect(next.activeWebVersion).toBe('1.0.0')
    expect(next.lastGoodWebVersion).toBe('1.0.0')
    expect(next.blockedWebVersions).toEqual(['0.9.1'])
  })

  it('主包摘要匹配但入口文件检查失败时拒绝切换', () => {
    const state = runtime()
    const decision = evaluateOtaUpdate(release(), state)

    const next = stageVerifiedOtaBoot(state, decision, {
      ...verifiedFiles(),
      entrypointsVerified: false,
    })

    expect(next).toEqual(state)
    expect(next.pendingWebVersion).toBeUndefined()
  })

  it('贴图增量包摘要不匹配时拒绝切换', () => {
    const state = runtime()
    const decision = evaluateOtaUpdate(
      release({ stickerDelta: delta(1024) }),
      state,
    )

    const next = stageVerifiedOtaBoot(state, decision, {
      ...verifiedFiles(),
      deltaSha256: 'e'.repeat(64),
    })

    expect(next).toEqual(state)
    expect(next.pendingWebVersion).toBeUndefined()
  })

  it('贴图清单摘要不匹配时拒绝切换', () => {
    const state = runtime()
    const decision = evaluateOtaUpdate(
      release({ stickerDelta: delta(1024) }),
      state,
    )

    const next = stageVerifiedOtaBoot(state, decision, {
      ...verifiedFiles(),
      stickerManifestSha256: '0'.repeat(64),
    })

    expect(next).toEqual(state)
    expect(next.pendingWebVersion).toBeUndefined()
  })

  it('存在贴图增量时缺失其实际摘要也不能暂存', () => {
    const state = runtime()
    const decision = evaluateOtaUpdate(
      release({ stickerDelta: delta(1024) }),
      state,
    )

    const next = stageVerifiedOtaBoot(state, decision, {
      bundleSha256: BUNDLE_SHA256,
      entrypointsVerified: true,
    })

    expect(next).toEqual(state)
  })

  it('所有资源摘要与入口文件校验通过后进入试启动', () => {
    const state = runtime()
    const decision = evaluateOtaUpdate(
      release({ stickerDelta: delta(1024) }),
      state,
    )

    const next = stageVerifiedOtaBoot(state, decision, verifiedFiles())

    expect(next).toEqual({
      ...state,
      pendingWebVersion: '1.1.0',
      pendingBootFailures: 0,
    })
    expect(next.activeWebVersion).toBe('1.0.0')
    expect(next.lastGoodWebVersion).toBe('1.0.0')
  })

  it('没有贴图增量时只需要主包摘要和入口文件检查', () => {
    const state = runtime()
    const decision = evaluateOtaUpdate(release(), state)

    const next = stageVerifiedOtaBoot(state, decision, {
      bundleSha256: BUNDLE_SHA256,
      entrypointsVerified: true,
    })

    expect(next.pendingWebVersion).toBe('1.1.0')
  })

  it('显式流量上限触发提示后须确认才能进入试启动', () => {
    const state = runtime({ networkType: 'cellular' })
    const decision = evaluateOtaUpdate(
      release({ stickerDelta: delta(20 * MIB) }),
      state,
      capped,
    )

    expect(decision.kind).toBe('prompt-cellular-large-asset')

    const unapproved = stageVerifiedOtaBoot(state, decision, verifiedFiles())
    const approved = stageVerifiedOtaBoot(state, decision, {
      ...verifiedFiles(),
      cellularApproved: true,
    })

    expect(unapproved).toEqual(state)
    expect(approved.pendingWebVersion).toBe('1.1.0')
  })

  it('非 Web 下载决策不能通过完整性门禁写入待确认状态', () => {
    const state = runtime()
    const decisions = [
      evaluateOtaUpdate(release(), runtime({ networkType: 'offline' })),
      evaluateOtaUpdate(release(), runtime({ activeWebVersion: '1.1.0' })),
      evaluateOtaUpdate(release({ bundleSha256: 'invalid' }), state),
      evaluateOtaUpdate(release({ minNativeVersionCode: 10001 }), state),
    ]

    for (const decision of decisions) {
      expect(stageVerifiedOtaBoot(state, decision, verifiedFiles())).toEqual(state)
    }
  })

  it('试启动前再次确认原生版本兼容性', () => {
    const decision = evaluateOtaUpdate(release(), runtime())
    const changedState = runtime({ currentNativeVersionCode: 9999 })

    expect(stageVerifiedOtaBoot(changedState, decision, verifiedFiles()))
      .toEqual(changedState)
  })

  it('下载期间被拉黑的版本无法通过旧决策进入试启动', () => {
    const decision = evaluateOtaUpdate(release(), runtime())
    const changedState = runtime({ blockedWebVersions: ['1.1.0'] })

    expect(stageVerifiedOtaBoot(changedState, decision, verifiedFiles()))
      .toEqual(changedState)
  })
})

describe('OTA 两阶段启动健康确认与故障回退', () => {
  it('暂存版本时保留 active 和 lastGood，清零旧失败计数', () => {
    const state = runtime({
      pendingBootFailures: 1,
      blockedWebVersions: ['0.9.1'],
    })

    Object.freeze(state.blockedWebVersions)
    Object.freeze(state)

    const pending = stageOtaBoot(state, '1.1.0')

    expect(pending).toEqual({
      ...state,
      pendingWebVersion: '1.1.0',
      pendingBootFailures: 0,
    })
    expect(pending.activeWebVersion).toBe('1.0.0')
    expect(pending.lastGoodWebVersion).toBe('1.0.0')
    expect(pending.blockedWebVersions).not.toBe(state.blockedWebVersions)
    expect(state.pendingWebVersion).toBeUndefined()
    expect(state.pendingBootFailures).toBe(1)
  })

  it.each(['1.0.0', '0.9.0', 'v1.1.0', '1.1', '1.1.0-01', ''])(
    '不暂存同版本、低版本或非法版本 %j',
    (version) => {
      const state = runtime()

      expect(stageOtaBoot(state, version)).toEqual(state)
    },
  )

  it('黑名单中的坏版本不能被直接暂存', () => {
    const state = runtime({ blockedWebVersions: ['1.1.0'] })

    expect(stageOtaBoot(state, '1.1.0')).toEqual(state)
    expect(stageOtaBoot(state, '1.1.0+build.2')).toEqual(state)
  })

  it('重复暂存不能清除已有失败计数或覆盖正在观察的版本', () => {
    const pending = stageOtaBoot(runtime(), '1.1.0')
    const failed = handleOtaBootFailure(pending).nextState

    expect(stageOtaBoot(failed, '1.1.0')).toEqual(failed)
    expect(stageOtaBoot(failed, '1.2.0')).toEqual(failed)
    expect(failed.pendingBootFailures).toBe(1)
    expect(failed.pendingWebVersion).toBe('1.1.0')
  })

  it('健康确认同时晋升 active 和 lastGood 并清理待确认状态', () => {
    const pending = stageOtaBoot(runtime(), '1.1.0')
    const failed = handleOtaBootFailure(pending).nextState
    const healthy = confirmOtaBootHealthy(failed, '1.1.0')

    expect(healthy).toEqual(
      runtime({
        activeWebVersion: '1.1.0',
        lastGoodWebVersion: '1.1.0',
      }),
    )
    expect(healthy).not.toHaveProperty('pendingWebVersion')
    expect(healthy.pendingBootFailures).toBe(0)
    expect(failed.pendingWebVersion).toBe('1.1.0')
    expect(failed.pendingBootFailures).toBe(1)
  })

  it('拒绝非当前待确认版本和未经试启动的健康回调', () => {
    const pending = stageOtaBoot(runtime(), '1.1.0')

    expect(confirmOtaBootHealthy(pending, '1.0.0')).toEqual(pending)
    expect(confirmOtaBootHealthy(pending, '1.1.0+other')).toEqual(pending)
    expect(confirmOtaBootHealthy(pending, '1.2.0')).toEqual(pending)
    expect(confirmOtaBootHealthy(runtime(), '1.1.0')).toEqual(runtime())
  })

  it('已被拉黑的待确认版本不能上报健康并重新激活', () => {
    const state = runtime({
      pendingWebVersion: '1.1.0',
      blockedWebVersions: ['1.1.0'],
    })

    expect(confirmOtaBootHealthy(state, '1.1.0')).toEqual(state)
  })

  it('没有待确认版本时失败通知不改变稳定状态', () => {
    const state = runtime()
    const result = handleOtaBootFailure(state)

    expect(result.rolledBack).toBe(false)
    expect(result.rollbackTarget).toBe('1.0.0')
    expect(result.nextState).toEqual(state)
    expect(result.nextState.blockedWebVersions).toEqual([])
  })

  it('第一次启动失败继续观察，保留待确认版本且不拉黑', () => {
    const pending = stageOtaBoot(runtime(), '1.1.0')
    const first = handleOtaBootFailure(pending)

    expect(first.rolledBack).toBe(false)
    expect(first.rollbackTarget).toBe('1.0.0')
    expect(first.nextState).toEqual({
      ...pending,
      pendingBootFailures: 1,
    })
    expect(first.nextState.blockedWebVersions).toEqual([])
    expect(pending.pendingBootFailures).toBe(0)
  })

  it('连续两次启动失败后回退到 lastGood，并禁止重复拉取坏版本', () => {
    const state = runtime({
      networkType: 'cellular',
      blockedWebVersions: ['0.9.1'],
    })

    const pending = stageOtaBoot(state, '1.1.0')
    const first = handleOtaBootFailure(pending)

    Object.freeze(first.nextState.blockedWebVersions)
    Object.freeze(first.nextState)

    const second = handleOtaBootFailure(first.nextState)

    expect(second.rolledBack).toBe(true)
    expect(second.rollbackTarget).toBe('1.0.0')
    expect(second.nextState).toEqual({
      ...state,
      blockedWebVersions: ['0.9.1', '1.1.0'],
    })
    expect(second.nextState).not.toHaveProperty('pendingWebVersion')
    expect(second.nextState.pendingBootFailures).toBe(0)
    expect(first.nextState.blockedWebVersions).toEqual(['0.9.1'])
    expect(first.nextState.pendingBootFailures).toBe(1)
    expect(evaluateOtaUpdate(release(), second.nextState).kind)
      .toBe('reject-untrusted')
    expect(stageOtaBoot(second.nextState, '1.1.0')).toEqual(second.nextState)
  })

  it('回退以 lastGood 为准，即使当前目录指针已经指向新版本', () => {
    const state = runtime({
      activeWebVersion: '1.1.0',
      lastGoodWebVersion: '1.0.0',
      pendingWebVersion: '1.1.0',
      pendingBootFailures: 1,
    })

    const result = handleOtaBootFailure(state)

    expect(result.rolledBack).toBe(true)
    expect(result.rollbackTarget).toBe('1.0.0')
    expect(result.nextState.activeWebVersion).toBe('1.0.0')
    expect(result.nextState.lastGoodWebVersion).toBe('1.0.0')
    expect(result.nextState.blockedWebVersions).toEqual(['1.1.0'])
  })

  it('没有上一稳定版本时回退出厂内置包', () => {
    const state = runtime({
      lastGoodWebVersion: '',
      pendingWebVersion: '1.1.0',
      pendingBootFailures: 1,
    })

    const result = handleOtaBootFailure(state)

    expect(result.rolledBack).toBe(true)
    expect(result.rollbackTarget).toBe(state.builtinWebVersion)
    expect(result.nextState.activeWebVersion).toBe(state.builtinWebVersion)
    expect(result.nextState.builtinWebVersion).toBe('0.9.0')
    expect(result.nextState).not.toHaveProperty('pendingWebVersion')
    expect(result.nextState.pendingBootFailures).toBe(0)
    expect(result.nextState.blockedWebVersions).toEqual(['1.1.0'])
    expect(evaluateOtaUpdate(release(), result.nextState).kind)
      .toBe('reject-untrusted')
  })

  it('回退时黑名单去重并保留已有的其他坏版本', () => {
    const state = runtime({
      blockedWebVersions: ['0.9.1', '1.1.0', '0.9.1'],
      pendingWebVersion: '1.1.0',
      pendingBootFailures: 1,
    })

    const result = handleOtaBootFailure(state)

    expect(result.rolledBack).toBe(true)
    expect(result.nextState.blockedWebVersions).toEqual(['0.9.1', '1.1.0'])
    expect(state.blockedWebVersions).toEqual(['0.9.1', '1.1.0', '0.9.1'])
    expect(handleOtaBootFailure(result.nextState).nextState).toEqual(result.nextState)
  })

  it('回退后迟到的健康回调无法恢复坏版本', () => {
    const pending = stageOtaBoot(runtime(), '1.1.0')
    const rolledBack = handleOtaBootFailure(pending, 1).nextState
    const lateCallback = confirmOtaBootHealthy(rolledBack, '1.1.0')

    expect(lateCallback).toEqual(rolledBack)
    expect(lateCallback.activeWebVersion).toBe('1.0.0')
    expect(lateCallback.blockedWebVersions).toEqual(['1.1.0'])
  })

  it('支持一次失败立即回退', () => {
    const pending = stageOtaBoot(runtime(), '1.1.0')
    const result = handleOtaBootFailure(pending, 1)

    expect(result.rolledBack).toBe(true)
    expect(result.nextState.activeWebVersion).toBe('1.0.0')
    expect(result.nextState.blockedWebVersions).toEqual(['1.1.0'])
    expect(result.nextState.pendingBootFailures).toBe(0)
  })

  it('支持三次失败后回退的自定义阈值', () => {
    const pending = stageOtaBoot(runtime(), '1.1.0')
    const first = handleOtaBootFailure(pending, 3)
    const second = handleOtaBootFailure(first.nextState, 3)
    const third = handleOtaBootFailure(second.nextState, 3)

    expect(first.rolledBack).toBe(false)
    expect(first.nextState.pendingBootFailures).toBe(1)
    expect(second.rolledBack).toBe(false)
    expect(second.nextState.pendingBootFailures).toBe(2)
    expect(third.rolledBack).toBe(true)
    expect(third.nextState.pendingBootFailures).toBe(0)
    expect(third.nextState.blockedWebVersions).toEqual(['1.1.0'])
  })

  it.each([0, -1, 1.5, Number.NaN, Infinity])(
    '非法失败阈值 %s 恢复为默认两次',
    (maxFailures) => {
      const pending = stageOtaBoot(runtime(), '1.1.0')
      const first = handleOtaBootFailure(pending, maxFailures)
      const second = handleOtaBootFailure(first.nextState, maxFailures)

      expect(first.rolledBack).toBe(false)
      expect(first.nextState.pendingBootFailures).toBe(1)
      expect(second.rolledBack).toBe(true)
    },
  )

  it('损坏的失败次数不会产生 NaN 或永久阻止回退', () => {
    const state = runtime({
      pendingWebVersion: '1.1.0',
      pendingBootFailures: Number.NaN,
    })

    const first = handleOtaBootFailure(state)
    const second = handleOtaBootFailure(first.nextState)

    expect(first.nextState.pendingBootFailures).toBe(1)
    expect(second.rolledBack).toBe(true)
  })

  it('回退保留网络、原生版本、内置版本及额外本地数据', () => {
    const localData = {
      travelNotes: ['京都酒店', '镰仓行程'],
      budgetEntries: [1500, 3200],
      stampCount: 28,
      oledMode: true,
      stickerCache: ['kyoto.webp', 'kamakura.webp'],
    }

    const state = {
      ...runtime({
        builtinWebVersion: '0.8.0',
        currentNativeVersionCode: 12500,
        activeWebVersion: '1.2.0',
        lastGoodWebVersion: '1.2.0',
        networkType: 'offline',
        blockedWebVersions: ['1.1.0'],
      }),
      localData,
    }

    const pending = stageOtaBoot(state, '1.3.0')
    const first = handleOtaBootFailure(pending)
    const second = handleOtaBootFailure(first.nextState)

    expect(second.rolledBack).toBe(true)
    expect(second.rollbackTarget).toBe('1.2.0')
    expect(second.nextState).toEqual({
      ...state,
      blockedWebVersions: ['1.1.0', '1.3.0'],
    })
    expect(state.localData).toEqual(localData)
    expect(state.blockedWebVersions).toEqual(['1.1.0'])
    expect(state.pendingWebVersion).toBeUndefined()
  })

  it('坏版本回退后允许更高版本重新进入完整更新流程', () => {
    const initial = runtime()
    const failed = stageOtaBoot(initial, '1.1.0')
    const rolledBack = handleOtaBootFailure(failed, 1).nextState

    const newer = release({
      webVersion: '1.2.0',
      bundleUrl: `https://github.com/${OWNER}/${REPOSITORY}/releases/download/v1.2.0/seichi-web-bundle-v1.2.0.zip`,
    })

    const decision = evaluateOtaUpdate(newer, rolledBack, { allowedOwner: OWNER })
    const pending = stageVerifiedOtaBoot(rolledBack, decision, verifiedFiles())
    const healthy = confirmOtaBootHealthy(pending, '1.2.0')

    expect(decision.kind).toBe('apply-web-ota')
    expect(pending.pendingWebVersion).toBe('1.2.0')
    expect(healthy.activeWebVersion).toBe('1.2.0')
    expect(healthy.lastGoodWebVersion).toBe('1.2.0')
    expect(healthy.blockedWebVersions).toEqual(['1.1.0'])
    expect(healthy.pendingBootFailures).toBe(0)
    expect(healthy).not.toHaveProperty('pendingWebVersion')
    expect(evaluateOtaUpdate(newer, healthy).kind).toBe('up-to-date')
  })

  it('健康确认后下一轮更新回退到刚刚确认的稳定版本', () => {
    const firstPending = stageOtaBoot(runtime(), '1.1.0')
    const firstHealthy = confirmOtaBootHealthy(firstPending, '1.1.0')
    const secondPending = stageOtaBoot(firstHealthy, '1.2.0')
    const firstFailure = handleOtaBootFailure(secondPending)
    const secondFailure = handleOtaBootFailure(firstFailure.nextState)

    expect(secondFailure.rolledBack).toBe(true)
    expect(secondFailure.rollbackTarget).toBe('1.1.0')
    expect(secondFailure.nextState.activeWebVersion).toBe('1.1.0')
    expect(secondFailure.nextState.lastGoodWebVersion).toBe('1.1.0')
    expect(secondFailure.nextState.blockedWebVersions).toEqual(['1.2.0'])
    expect(secondFailure.nextState.builtinWebVersion).toBe('0.9.0')
  })
})
