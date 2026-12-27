import type { StickerAssetItem } from './stickerCatalog';
import { resetColorAdjust, type SimpleColorAdjust } from './outframeColorPresets';
import {
  clampTransform,
  createDefaultOutFrameCompositionState,
  type OutFrameCharacterTransform,
} from './outframeCompositor';

export type StickerArtwork =
  | { kind: 'coast' }
  | { kind: 'catalog'; item: StickerAssetItem; image: HTMLImageElement }
  | {
      kind: 'local';
      name: string;
      original: HTMLCanvasElement;
      transparent: boolean;
      cutout: HTMLCanvasElement | null;
    };

export interface StickerLayer {
  id: number;
  artwork: StickerArtwork;
  transform: OutFrameCharacterTransform;
  color: SimpleColorAdjust;
}

export interface StickerStack {
  layers: readonly StickerLayer[];
  selectedId: number | null;
  nextId: number;
}

export type TransformUpdater = (prior: OutFrameCharacterTransform) => OutFrameCharacterTransform;

export type StickerEdit =
  | { type: 'add'; artwork: StickerArtwork }
  | { type: 'dismiss-sample' }
  | { type: 'select'; id: number }
  | { type: 'transform'; update: TransformUpdater }
  | { type: 'color'; color: SimpleColorAdjust }
  | { type: 'cutout'; id: number; canvas: HTMLCanvasElement | null }
  | { type: 'move'; step: -1 | 1 }
  | { type: 'duplicate' }
  | { type: 'remove' };

const defaultTransform = createDefaultOutFrameCompositionState().characterTransform;

// Only the initial windsock is a placeholder. Restoring or copying it creates
// a real sticker that survives photo changes just like any other artwork.
export function initialStickerStack(): StickerStack {
  return {
    layers: [{ id: 0, artwork: { kind: 'coast' }, transform: { ...defaultTransform }, color: resetColorAdjust() }],
    selectedId: 0,
    nextId: 1,
  };
}

export function startingTransform(index: number): OutFrameCharacterTransform {
  if (index === 0) return { ...defaultTransform, scale: 0.74 };
  // Leave existing stickers exactly where the user placed them.
  const offsets = [[0.20, 0.04], [-0.20, 0.04], [0.16, -0.19], [-0.16, -0.19], [0, 0.17]];
  const [x, y] = offsets[(index - 1) % offsets.length];
  return { ...defaultTransform, x, y, scale: index < 3 ? 0.49 : 0.34 };
}

export function editStickerStack(stack: StickerStack, edit: StickerEdit): StickerStack {
  const { layers, selectedId, nextId } = stack;
  const index = layers.findIndex(layer => layer.id === selectedId);
  const active = layers[index];
  const withoutSample = selectedId === 0 ? [] : layers;

  switch (edit.type) {
    case 'dismiss-sample':
      return selectedId === 0 ? { ...stack, layers: [], selectedId: null } : stack;
    case 'add': {
      const layer: StickerLayer = {
        id: nextId, artwork: edit.artwork, color: resetColorAdjust(),
        transform: startingTransform(withoutSample.length),
      };
      return { layers: [...withoutSample, layer], selectedId: nextId, nextId: nextId + 1 };
    }
    case 'select':
      return edit.id !== selectedId && layers.some(layer => layer.id === edit.id)
        ? { ...stack, selectedId: edit.id } : stack;
    case 'cutout':
      return {
        ...stack,
        layers: layers.map(layer => layer.id === edit.id && layer.artwork.kind === 'local'
          ? { ...layer, artwork: { ...layer.artwork, cutout: edit.canvas } } : layer),
      };
  }
  if (!active) return stack;
  const result = [...layers];
  switch (edit.type) {
    case 'transform':
      result[index] = { ...active, transform: clampTransform(edit.update(active.transform)) };
      break;
    case 'color':
      result[index] = { ...active, color: edit.color };
      break;
    case 'move': {
      const to = index + edit.step;
      if (!layers[to]) return stack;
      result[index] = layers[to];
      result[to] = active;
      break;
    }
    case 'duplicate': {
      if (active.id === 0) return stack;
      const { x, y } = active.transform;
      const transform = clampTransform({
        ...active.transform, x: x + (x > 0.16 ? -0.10 : 0.10), y: y + (y > 0.10 ? -0.06 : 0.06),
      });
      // Images are immutable. A copy shares pixels, never subsequent edits.
      result.push({ ...active, id: nextId, transform, color: { ...active.color } });
      return { layers: result, selectedId: nextId, nextId: nextId + 1 };
    }
    case 'remove':
      result.splice(index, 1);
      return { ...stack, layers: result, selectedId: (result[index] ?? result[index - 1])?.id ?? null };
  }
  return { ...stack, layers: result };
}
