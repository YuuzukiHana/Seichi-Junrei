// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { editStickerStack, initialStickerStack, type StickerArtwork, type StickerEdit } from '../../src/utils/outframeLayers';
import { createDefaultOutFrameCompositionState, stickerSourcePoint } from '../../src/utils/outframeCompositor';

const original = { width: 100, height: 200 } as HTMLCanvasElement;
const artwork: StickerArtwork = { kind: 'local', original, name: '试拍.png', transparent: false, cutout: null };
const add = { type: 'add', artwork } as const;
const stack = (...edits: StickerEdit[]) => edits.reduce(editStickerStack, initialStickerStack());

describe('同一照片上的独立贴图', () => {
  it('首张图替换样例，换照片不会抹掉真实贴图', () => {
    expect(stack({ type: 'dismiss-sample' }).layers).toHaveLength(0);
    const two = stack(add, add, { type: 'dismiss-sample' });
    expect(two.layers.map(layer => layer.id)).toEqual([1, 2]);
    expect(two.selectedId).toBe(2);
    expect(two.layers[0].transform).not.toEqual(two.layers[1].transform);
    expect(stack({ type: 'remove' }, { type: 'add', artwork: { kind: 'coast' } }, add).layers).toHaveLength(2);
  });

  it('选中底层单独缩放、旋转、镜像和调色，顶层保持不变', () => {
    const initial = stack(add, add);
    const first = editStickerStack(initial, { type: 'select', id: 1 });
    const changed = editStickerStack(first, {
      type: 'transform', update: p => ({ ...p, x: 2, scale: 0.45, rotationDeg: 382, opacity: 0.4, flipX: true }),
    });
    const colored = editStickerStack(changed, {
      type: 'color', color: { brightness: 120, contrast: 90, saturation: 50 },
    });
    expect(colored.layers[0].transform).toMatchObject({ x: 0.8, scale: 0.45, rotationDeg: 22, opacity: 0.4, flipX: true });
    expect(colored.layers[0].color.brightness).toBe(120);
    expect(initial.layers[0].color.brightness).toBe(100);
    expect(colored.layers[1]).toBe(initial.layers[1]);
    expect(initial.layers[0].transform.scale).not.toBe(0.45);
  });

  it('复制后共享原图，错位并保留独立的抠底与几何参数', () => {
    const duplicate = stack(add, { type: 'duplicate' });
    expect(duplicate.layers[0].artwork).toBe(duplicate.layers[1].artwork);
    expect(duplicate.layers[0].transform.x).not.toBe(duplicate.layers[1].transform.x);
    const canvas = { width: 20 } as HTMLCanvasElement;
    const cut = editStickerStack(duplicate, { type: 'cutout', id: 1, canvas });
    expect(cut.layers[0].artwork).toMatchObject({ cutout: canvas });
    expect(cut.layers[1].artwork).toMatchObject({ original, cutout: null });
    const single = editStickerStack(cut, { type: 'remove' });
    expect(single.selectedId).toBe(1);
    expect(single.layers[0].artwork).toMatchObject({ cutout: canvas });
  });

  it('移动层级不改变选中对象，删除不会复用旧 ID', () => {
    const moved = stack(add, add, add, { type: 'move', step: -1 });
    expect(moved.layers.map(layer => layer.id)).toEqual([1, 3, 2]);
    expect(moved.selectedId).toBe(3);
    const removed = editStickerStack(moved, { type: 'remove' });
    expect(removed.layers.map(layer => layer.id)).toEqual([1, 2]);
    expect(removed.selectedId).toBe(2);
    expect(editStickerStack(removed, add).selectedId).toBe(4);
    expect(editStickerStack(removed, { type: 'move', step: 1 })).toBe(removed);
    expect(stack(add, { type: 'remove' }).selectedId).toBeNull();
  });

  it('画布点选按旋转、镜像、偏移及透明度反算源像素', () => {
    const transform = { ...createDefaultOutFrameCompositionState().characterTransform, scale: 1 };
    const originalSticker = { image: original, transform };
    expect(stickerSourcePoint(originalSticker, 200, 200, { x: 70, y: 40 })).toEqual({ x: 20, y: 40 });
    expect(stickerSourcePoint(originalSticker, 200, 200, { x: 30, y: 40 })).toBeNull();
    const turned = { image: original, transform: { ...transform, rotationDeg: 90, x: 0.1, flipX: true } };
    expect(stickerSourcePoint(turned, 200, 200, { x: 120, y: 75 })).toEqual({ x: 75, y: 100 });
    expect(stickerSourcePoint({ image: original, transform: { ...transform, opacity: 0 } },
      200, 200, { x: 100, y: 100 })).toBeNull();
  });
});
