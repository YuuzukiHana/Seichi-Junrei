import * as React from 'react';
import { useTravelStore } from '@/store/useTravelStore';
import type { PendingShareImport } from '@/types/store';
import { tripRangeLabel } from '@/utils/tripDates';

function formatTimestamp(iso: string): string {
  try {
    const date = new Date(iso);

    if (Number.isNaN(date.getTime())) {
      return '';
    }

    return date.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

interface PendingSharePreviewProps {
  pendingShareImport: PendingShareImport;
  onFeedback: (message: string) => void;
}

function PendingSharePreview({
  pendingShareImport,
  onFeedback,
}: PendingSharePreviewProps) {
  const confirmPendingShareImport = useTravelStore(
    (state) => state.confirmPendingShareImport,
  );

  const dismissPendingShareImport = useTravelStore(
    (state) => state.dismissPendingShareImport,
  );

  // 确认只属于当前预览对象，连续打开两份分享时不能沿用前一次勾选。
  const [acknowledgedPreview, setAcknowledgedPreview] =
    React.useState<PendingShareImport | null>(null);

  const warningId = React.useId();

  const requiresAcknowledgement =
    pendingShareImport.baselineMismatch === true;

  const acknowledged =
    acknowledgedPreview === pendingShareImport;

  const importDisabled =
    requiresAcknowledgement && !acknowledged;

  function handleImport(): void {
    if (
      importDisabled ||
      useTravelStore.getState().pendingShareImport !== pendingShareImport
    ) {
      return;
    }

    const ok = confirmPendingShareImport();

    onFeedback(
      ok
        ? '已导入分享手账，并在本地保留了导入前原存档备份，随时可一键还原。'
        : '导入未能完成，已安全保留你当前的本地存档。',
    );
  }

  function handleDismiss(): void {
    if (
      useTravelStore.getState().pendingShareImport !== pendingShareImport
    ) {
      return;
    }

    dismissPendingShareImport();
    onFeedback('已取消导入，当前本地行程与备注完全保留。');
  }

  return (
    <div
      className="sj-share-banner sj-share-banner--pending"
      role="alert"
    >
      <div className="sj-share-banner__copy">
        <span className="sj-share-banner__badge">
          分享预览 · 未覆盖本地存档
        </span>

        <strong>
          检测到一份分享手账（冬季改动{' '}
          {pendingShareImport.modifiedWinterDays} 天 / 夏季改动{' '}
          {pendingShareImport.modifiedSummerDays} 天 ·{' '}
          {pendingShareImport.stampCount} 枚朱印 ·{' '}
          {pendingShareImport.noteCount} 条备注）
        </strong>

        <p>
          {pendingShareImport.payload.tripStartDates
            ? `冬季 ${tripRangeLabel(pendingShareImport.payload.tripStartDates.winter)} · 夏季 ${tripRangeLabel(pendingShareImport.payload.tripStartDates.summer)}`
            : '这份旧版分享没有出发日，导入后沿用你的冬夏日期。'}
        </p>
        <p>
          当前你本地的行程、备注与撤销历史均保持安全未改动。确认导入前会自动保存一份可恢复备份。
        </p>

        {requiresAcknowledgement && (
          <div
            className="sj-share-banner__baseline-warning"
            role="group"
            aria-label="默认路线版本差异"
            style={{
              display: 'grid',
              gap: '0.625rem',
              marginTop: '0.75rem',
              padding: '0.875rem 1rem',
              border: '2px solid #b45309',
              borderRadius: '0.75rem',
              backgroundColor: '#fff7df',
              color: '#78350f',
              lineHeight: 1.65,
              overflowWrap: 'anywhere',
            }}
          >
            <strong
              style={{
                color: '#92400e',
                fontSize: '1rem',
                fontWeight: 750,
              }}
            >
              ⚠️ 检测到旧版默认路线分享码
            </strong>

            <p
              id={warningId}
              style={{
                margin: 0,
                color: '#78350f',
                opacity: 1,
              }}
            >
              {pendingShareImport.baselineWarning ||
                '该分享码基于旧版默认路线生成。未写入的景点顺序或酒店将采用当前版本的默认日程，请确认后再导入。'}
            </p>

            <label
              className="sj-share-banner__baseline-confirmation"
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.625rem',
                cursor: 'pointer',
                color: '#78350f',
                fontWeight: 650,
                lineHeight: 1.6,
              }}
            >
              <input
                type="checkbox"
                checked={acknowledged}
                aria-describedby={warningId}
                onChange={(event) => {
                  setAcknowledgedPreview(
                    event.currentTarget.checked
                      ? pendingShareImport
                      : null,
                  );
                }}
                style={{
                  flexShrink: 0,
                  width: '1.125rem',
                  height: '1.125rem',
                  margin: '0.2rem 0 0',
                  cursor: 'pointer',
                  accentColor: '#b45309',
                }}
              />
              <span>
                我已知晓该分享码基于旧版默认路线，确认按当前新版基线合并导入（自动备份本地存档）
              </span>
            </label>
          </div>
        )}
      </div>

      <div className="sj-share-banner__actions">
        <button
          type="button"
          className="sj-btn sj-btn--primary"
          disabled={importDisabled}
          aria-describedby={
            requiresAcknowledgement ? warningId : undefined
          }
          onClick={handleImport}
          style={
            importDisabled
              ? {
                  opacity: 0.5,
                  cursor: 'not-allowed',
                }
              : undefined
          }
        >
          备份原存档并导入
        </button>

        <button
          type="button"
          className="sj-btn sj-btn--ghost"
          onClick={handleDismiss}
        >
          保留本地，取消导入
        </button>
      </div>
    </div>
  );
}

export function SharePendingBanner() {
  const pendingShareImport = useTravelStore(
    (state) => state.pendingShareImport,
  );

  const preImportBackup = useTravelStore(
    (state) => state.preImportBackup,
  );

  const restorePreImportBackup = useTravelStore(
    (state) => state.restorePreImportBackup,
  );

  const clearPreImportBackup = useTravelStore(
    (state) => state.clearPreImportBackup,
  );

  const [feedback, setFeedback] = React.useState<string>('');

  React.useEffect(() => {
    if (!feedback) {
      return;
    }

    const timer = window.setTimeout(() => setFeedback(''), 4200);

    return () => window.clearTimeout(timer);
  }, [feedback]);

  if (!pendingShareImport && !preImportBackup && !feedback) {
    return null;
  }

  const backupTimestamp = preImportBackup
    ? formatTimestamp(preImportBackup.savedAt)
    : '';

  return (
    <div
      className="sj-share-banner-wrap"
      role="region"
      aria-label="分享链接与存档恢复提示"
    >
      {pendingShareImport && (
        <PendingSharePreview
          pendingShareImport={pendingShareImport}
          onFeedback={setFeedback}
        />
      )}

      {!pendingShareImport && preImportBackup && (
        <div
          className="sj-share-banner sj-share-banner--backup"
          role="status"
        >
          <div className="sj-share-banner__copy">
            <span className="sj-share-banner__badge">
              已自动备份原存档
            </span>

            <span>
              导入前原手账已妥善保存
              {backupTimestamp ? `（${backupTimestamp}）` : ''}
              ，如需切回原行程与备注可随时还原。
            </span>
          </div>

          <div className="sj-share-banner__actions">
            <button
              type="button"
              className="sj-btn sj-btn--primary"
              onClick={() => {
                const ok = restorePreImportBackup();

                setFeedback(
                  ok
                    ? '已恢复导入前的本地行程、备注与朱印。'
                    : '恢复备份失败，请检查浏览器存储状态。',
                );
              }}
            >
              一键恢复原存档
            </button>

            <button
              type="button"
              className="sj-btn sj-btn--ghost"
              onClick={() => {
                clearPreImportBackup();

                if (useTravelStore.getState().preImportBackup !== null) {
                  setFeedback('备份暂时无法删除，请检查浏览器存储状态。');
                }
              }}
            >
              保留当前，不再提示
            </button>
          </div>
        </div>
      )}

      {feedback && (
        <div
          className="sj-share-toast"
          role="status"
          aria-live="polite"
        >
          {feedback}
        </div>
      )}
    </div>
  );
}
