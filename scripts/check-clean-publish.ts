import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = fs.realpathSync(process.cwd());

const FORBIDDEN_PATTERNS: ReadonlyArray<{ label: string; regex: RegExp }> = [
  { label: '本机绝对路径', regex: /[A-Za-z]:[/\\]Users[/\\][^/\\\s"'`]+|\/Users\/[^/\s"'`]+|source[/\\]_posts/i },
  { label: 'API Key / GitHub Token', regex: /sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}/ },
  { label: '私钥块', regex: /BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY/ },
  { label: '未脱敏 Codex 会话 UUID', regex: /\b01a2b[0-9a-f]{3}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i },
];

function gitLines(args: string[]): string[] {
  const out = execFileSync('git', ['-c', 'core.quotepath=false', ...args], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  return out
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function main() {
  const tracked = gitLines(['ls-files']);
  const untracked = gitLines(['ls-files', '--others', '--exclude-standard']);
  const candidates = Array.from(new Set([...tracked, ...untracked])).sort();

  let totalBytes = 0;
  const leaks: Array<{ file: string; label: string }> = [];

  for (const rel of candidates) {
    if (/^handoff\.md$/i.test(rel)) {
      leaks.push({ file: rel, label: '本地交接文档不能包含在发布清单中' });
      continue;
    }
    const abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs)) continue;
    const stat = fs.statSync(abs);
    if (!stat.isFile()) continue;
    totalBytes += stat.size;

    if (/\.(png|webp|jpg|jpeg|svg|ico|lock)$/i.test(rel)) continue;
    if (rel === 'scripts/check-clean-publish.ts') continue;
    const text = fs.readFileSync(abs, 'utf8');
    for (const rule of FORBIDDEN_PATTERNS) {
      if (rule.regex.test(text)) {
        leaks.push({ file: rel, label: rule.label });
      }
    }
  }

  const fullDir = path.join(ROOT, 'public', 'stickers', 'full');
  const thumbDir = path.join(ROOT, 'public', 'stickers', 'thumb');
  const fullFiles = fs.existsSync(fullDir)
    ? fs.readdirSync(fullDir).filter((f) => f.endsWith('.webp'))
    : [];
  const thumbFiles = fs.existsSync(thumbDir)
    ? fs.readdirSync(thumbDir).filter((f) => f.endsWith('.webp'))
    : [];

  let stickerBytes = 0;
  let over200KiB = 0;
  let maxFullBytes = 0;
  for (const f of fullFiles) {
    const sz = fs.statSync(path.join(fullDir, f)).size;
    stickerBytes += sz;
    if (sz > 204800) over200KiB += 1;
    if (sz > maxFullBytes) maxFullBytes = sz;
  }
  for (const f of thumbFiles) {
    stickerBytes += fs.statSync(path.join(thumbDir, f)).size;
  }

  console.log(
    JSON.stringify(
      {
        cleanCodeCandidateFiles: candidates.length,
        cleanCodeCandidateMiB: Number((totalBytes / (1024 * 1024)).toFixed(2)),
        stickerWebpFiles: fullFiles.length + thumbFiles.length,
        stickerWebpMiB: Number((stickerBytes / (1024 * 1024)).toFixed(2)),
        fullOver200KiBCount: over200KiB,
        maxFullWebpBytes: maxFullBytes,
        leaksFound: leaks.length,
        leaks,
      },
      null,
      2,
    ),
  );

  if (leaks.length > 0) {
    process.exit(1);
  }
}

main();
