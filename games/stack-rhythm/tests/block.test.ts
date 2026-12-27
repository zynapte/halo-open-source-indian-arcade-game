import { describe, it, expect } from 'vitest';
import { sliceBlock, type Block } from '../src/logic/block';

describe('Stack Rhythm - Slicing Logic', () => {
  const topBlock: Block = { x: 0, z: 0, y: 0, w: 100, d: 100, colorLevel: 0 };

  it('detects a perfect alignment within tolerance', () => {
    const active: Block = { x: 2, z: 0, y: 1, w: 100, d: 100, colorLevel: 1 };
    const res = sliceBlock(active, topBlock, 'x');
    expect(res.perfect).toBe(true);
    expect(res.missed).toBe(false);
    expect(res.debris).toBeNull();
    expect(res.placed.x).toBe(0);
    expect(res.placed.w).toBe(100);
  });

  it('slices overhang on the positive X side', () => {
    const active: Block = { x: 20, z: 0, y: 1, w: 100, d: 100, colorLevel: 1 };
    const res = sliceBlock(active, topBlock, 'x');
    expect(res.perfect).toBe(false);
    expect(res.missed).toBe(false);
    expect(res.placed.w).toBe(80);
    expect(res.placed.x).toBe(10);
    expect(res.debris).not.toBeNull();
    expect(res.debris!.w).toBe(20);
    expect(res.debris!.x).toBe(60);
  });

  it('slices overhang on the negative Z side', () => {
    const active: Block = { x: 0, z: -30, y: 1, w: 100, d: 100, colorLevel: 1 };
    const res = sliceBlock(active, topBlock, 'z');
    expect(res.perfect).toBe(false);
    expect(res.placed.d).toBe(70);
    expect(res.placed.z).toBe(-15);
    expect(res.debris!.d).toBe(30);
  });

  it('detects a complete miss', () => {
    const active: Block = { x: 120, z: 0, y: 1, w: 100, d: 100, colorLevel: 1 };
    const res = sliceBlock(active, topBlock, 'x');
    expect(res.missed).toBe(true);
  });
});
