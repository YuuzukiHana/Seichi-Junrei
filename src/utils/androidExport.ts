interface ExportHandle {
  session: string;
}

type ExportDestination =
  | { cancelled: true }
  | (ExportHandle & { album: boolean });

interface SeichiExport {
  begin(options: { filename: string; mimeType: string; size: number }): Promise<ExportDestination>;
  append(options: ExportHandle & { offset: number; data: string }): Promise<void>;
  finish(options: ExportHandle): Promise<void>;
  cancel(options: ExportHandle): Promise<void>;
}

let plugin: SeichiExport | undefined;

function readPart(part: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result;
      if (typeof url !== 'string' || !url.includes(',')) {
        reject(new Error('无法读取导出文件。'));
        return;
      }
      resolve(url.slice(url.indexOf(',') + 1));
    };
    reader.onerror = reader.onabort = () => reject(new Error('文件读取已中断，请重新保存。'));
    reader.readAsDataURL(part);
  });
}

// Transfer at most 256 KiB of base64 per call, even for multi-page PDF files
// or full-resolution PNGs. Only metadata crosses the system picker boundary.
const CHUNK_BYTES = 192 * 1024;

export async function writeAndroidFile(
  filename: string, blob: Blob,
): Promise<'album' | 'document' | 'cancelled'> {
  if (blob.size < 1 || blob.size > 0x7fffffff) throw new Error('文件为空或过大，请重新导出。');
  const { registerPlugin } = await import('@capacitor/core');
  // Capacitor's method proxy also intercepts "then". Never return it from a Promise.
  const writer = plugin ??= registerPlugin<SeichiExport>('SeichiExport');
  const destination = await writer.begin({
    filename,
    mimeType: blob.type.split(';')[0].trim().toLowerCase() || 'application/octet-stream',
    size: blob.size,
  });
  if ('cancelled' in destination) return 'cancelled';

  const { session } = destination;
  try {
    for (let offset = 0; offset < blob.size; offset += CHUNK_BYTES) {
      const data = await readPart(blob.slice(offset, offset + CHUNK_BYTES));
      await writer.append({ session, offset, data });
    }
    await writer.finish({ session });
    return destination.album ? 'album' : 'document';
  } catch (error) {
    await writer.cancel({ session }).catch(() => undefined);
    throw error;
  }
}

/** Call only from the Android shell. The browser retains its normal downloads. */
export async function saveAndroidFile(filename: string, blob: Blob): Promise<string> {
  const destination = await writeAndroidFile(filename, blob);
  if (destination === 'cancelled') return '已取消保存。';
  return destination === 'album' ? '已保存到相册「圣地巡礼」。' : '已保存到所选位置。';
}
