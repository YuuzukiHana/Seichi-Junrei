import * as React from 'react';
import { CheckCircle2, Download, Pause, X } from 'lucide-react';
import { pauseOffline, saveOffline, useOffline, webPacks } from './offline';
import './offline.css';

const mib = (bytes: number) => Math.ceil(bytes / 1048576);
const fmt = (value: number) => value.toLocaleString('zh-CN');
const bundled = Number(import.meta.env.SEICHI_BUNDLED_STICKERS) || 0;

function PackControls({ compact = false }: { compact?: boolean }) {
  const browser = useOffline();
  const data = bundled ? { ...browser, ready: true, checking: false, available: bundled,
    total: bundled, bytes: 1, totalBytes: 1 } : browser;
  const complete = data.available === data.total;
  const percent = Math.floor(100 * data.bytes / data.totalBytes);
  return (
    <div className="sj-pack" data-complete={complete} data-ready={data.ready}>
      {!compact && (
        <div className="sj-pack-line">
          <strong>地图、行程及全部工具</strong>
          <span>{data.ready ? '已保存' : data.checking ? '准备中' : '仅当前页'}</span>
        </div>
      )}
      <div className="sj-pack-line">
        <strong>{complete ? '贴图已全部保存' : '离线贴图'}</strong>
        <span>{fmt(data.available)} / {fmt(data.total)} 张</span>
      </div>
      <progress max={data.totalBytes} value={data.bytes} aria-label="贴图离线下载进度" />
      {!complete && (
        <button type="button" className="sj-pack-save" data-action="save-offline"
          disabled={!data.online && !data.downloading}
          onClick={() => data.downloading ? pauseOffline() : void saveOffline()}>
          {data.downloading ? <Pause size={15} /> : <Download size={15} />}
          {data.downloading ? '暂停下载 · ' + percent + '%'
            : !data.online ? '联网后可继续下载'
            : (data.bytes > 4 * 1048576 ? '继续下载' : '下载全部贴图') + ' · 约 ' + mib(data.totalBytes - data.bytes) + ' MiB'}
        </button>
      )}
      <div className="sj-pack-notes" role="status">
        {data.warning && <p>{data.warning}</p>}
        {!data.ready && !data.checking && <p>当前页仍可使用。要离线重开，请在支持离线存储的浏览器中联网打开本站并等候保存。</p>}
        {data.downloading && <p>请保持网页打开。可关闭此面板，已完成的分包会保留。</p>}
        {!compact && bundled > 0 && (
          <p>应用资源第 {import.meta.env.VITE_OTA_RELEASE || '1'} 版 · 贴图和工具均在本机，可离线使用。联网时自动检查资源更新，下次冷启动生效。</p>
        )}
        {!compact && !bundled && !data.downloading && (
          <p>{complete ? '可以离线搜索、合成和导出全部贴图。' : '基础包为每部作品保留一张贴图。出发前可下载其余原图与缩略图。'} 清理网站数据会移除离线文件。</p>
        )}
        {!compact && <p>断网时地图显示本地线路。街道图、实时信息与外部导航需要网络。</p>}
      </div>
    </div>
  );
}

export function LibraryOffline() {
  return webPacks || bundled ? <PackControls compact /> : null;
}

export function HomeOffline() {
  const dialog = React.useRef<HTMLDialogElement>(null);
  const data = useOffline();
  if (!webPacks && !bundled) return null;
  const done = bundled > 0 || (data.ready && data.available === data.total);
  return (
    <>
      <button type="button" className="hm-guide sj-pack-open" data-action="open-offline"
        onClick={() => dialog.current?.showModal()} aria-label="管理离线包">
        {done ? <CheckCircle2 size={16} /> : <Download size={16} />}
        {done ? '已保存' : data.downloading ? Math.floor(data.bytes / data.totalBytes * 100) + '%' : '离线包'}
      </button>
      <dialog ref={dialog} aria-labelledby="sj-pack-title" className="sj-pack-dialog"
        onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
        <div>
          <header><h2 id="sj-pack-title">离线使用</h2>
            <button type="button" aria-label="关闭离线包" onClick={() => dialog.current?.close()}><X size={20}/></button>
          </header>
          <PackControls />
        </div>
      </dialog>
    </>
  );
}
