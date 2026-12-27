import { describe, expect, it } from 'vitest';
import { checkStarPickup, checkSwitcherPickup, isObstacleColliding } from '../src/logic/obstacles';
import type { Obstacle, Player } from '../src/logic/types';

describe('obstacles collision and pickups', () => {
  const baseObstacle: Obstacle = {
    id: 1,
    type: 'single-ring',
    x: 180,
    y: -240,
    angle: 0,
    rotSpeed: 0.03,
    radius: 70,
    thickness: 14,
    hasStar: true,
    hasSwitcher: true,
    switcherY: -120,
    passedStar: false,
    passedSwitcher: false,
    colorOffset: 0,
  };

  it('detects ring collision when player touches non-matching segment', () => {
    // Top of ring: angle = 3*PI/2 (sector 3). colorOffset = 0 -> sector color = 3 (Purple).
    // Player color = 0 (Yellow) -> non-matching!
    const player: Player = {
      x: 180,
      y: -240 - 70, // right on top arc
      vy: -5,
      color: 0,
      alive: true,
    };

    const hit = isObstacleColliding(player, baseObstacle, 8.5);
    expect(hit).toBe(true);
  });

  it('allows safe passage when player matches segment color', () => {
    // Top of ring: sector color = 3 (Purple). Player color = 3 -> safe!
    const player: Player = {
      x: 180,
      y: -240 - 70,
      vy: -5,
      color: 3,
      alive: true,
    };

    const hit = isObstacleColliding(player, baseObstacle, 8.5);
    expect(hit).toBe(false);
  });

  it('does not collide when player is inside the ring center', () => {
    const player: Player = {
      x: 180,
      y: -240, // center
      vy: 0,
      color: 0,
      alive: true,
    };

    const hit = isObstacleColliding(player, baseObstacle, 8.5);
    expect(hit).toBe(false);
  });

  it('detects star pickup at center', () => {
    const player: Player = {
      x: 180,
      y: -240,
      vy: 0,
      color: 0,
      alive: true,
    };

    expect(checkStarPickup(player, baseObstacle, 8.5, 12)).toBe(true);
  });

  it('detects switcher pickup at switcher position', () => {
    const player: Player = {
      x: 180,
      y: -120,
      vy: 0,
      color: 0,
      alive: true,
    };

    expect(checkSwitcherPickup(player, baseObstacle, 8.5, 14)).toBe(true);
  });
});
