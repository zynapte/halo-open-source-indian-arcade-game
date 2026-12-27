import { CONFIG, TILE_STYLES } from '../config';
import type { Absorbed, Tile } from '../logic/types';

interface MoveFrame {
  tiles: readonly Tile[];
  absorbed: readonly Absorbed[];
  mergedIds: ReadonlySet<number>;
  spawnedId: number | null;
}

/** Draws tiles as absolutely-positioned elements so CSS transitions do the sliding. */
export class BoardView {
  readonly element = document.createElement('div');
  private readonly layer = document.createElement('div');
  private readonly nodes = new Map<number, HTMLElement>();
  private removals: number[] = [];

  constructor(size: number) {
    this.element.className = 'g48-board';
    this.element.style.setProperty('--n', String(size));
    const cells = document.createElement('div');
    cells.className = 'g48-cells';
    for (let i = 0; i < size * size; i++)
      cells.append(Object.assign(document.createElement('div'), { className: 'g48-cell' }));
    this.layer.className = 'g48-tiles';
    this.element.append(cells, this.layer);
  }

  /** Replace everything instantly (new game, undo, resume). */
  reset(tiles: readonly Tile[]): void {
    this.clearPending();
    this.nodes.forEach((node) => node.remove());
    this.nodes.clear();
    tiles.forEach((tile) => this.upsert(tile, false));
  }

  /** Animate a move: slide survivors, slide absorbed tiles into place then drop them, pop merges. */
  animate(frame: MoveFrame): void {
    frame.absorbed.forEach((gone) => this.slideAbsorbed(gone));
    frame.tiles.forEach((tile) => {
      const isNew = tile.id === frame.spawnedId;
      this.upsert(tile, isNew, frame.mergedIds.has(tile.id));
    });
  }

  private slideAbsorbed(gone: Absorbed): void {
    const node = this.nodes.get(gone.id);
    if (!node) return;
    this.nodes.delete(gone.id);
    this.place(node, gone.row, gone.col);
    this.removals.push(window.setTimeout(() => node.remove(), CONFIG.slideMs));
  }

  private upsert(tile: Tile, appear: boolean, pop = false): void {
    let node = this.nodes.get(tile.id);
    if (!node) {
      node = document.createElement('div');
      node.append(document.createElement('span'));
      this.layer.append(node);
      this.nodes.set(tile.id, node);
      node.className = 'g48-tile';
    }
    this.place(node, tile.row, tile.col);
    this.paint(node, tile.value);
    this.flag(node, 'appear', appear);
    this.flag(node, 'pop', pop);
  }

  private place(node: HTMLElement, row: number, col: number): void {
    node.style.setProperty('--r', String(row));
    node.style.setProperty('--c', String(col));
  }

  private paint(node: HTMLElement, value: number): void {
    const label = node.firstElementChild as HTMLElement;
    label.textContent = String(value);
    node.dataset['v'] = String(value);
    node.classList.toggle('beyond', !(value in TILE_STYLES));
    node.classList.toggle('big', value >= 1000);
    node.setAttribute('aria-label', `Tile ${value}`);
  }

  /** Restart a CSS animation by toggling its class off, forcing reflow, then on. */
  private flag(node: HTMLElement, name: string, on: boolean): void {
    node.classList.remove(name);
    if (!on) return;
    void node.offsetWidth;
    node.classList.add(name);
  }

  private clearPending(): void {
    this.removals.forEach((id) => window.clearTimeout(id));
    this.removals = [];
  }

  dispose(): void {
    this.clearPending();
    this.nodes.clear();
    this.element.remove();
  }
}
