import {
  GRID_SIZE,
  TILE_HEIGHT,
  TILE_WIDTH,
  depthOf,
  gridBounds,
  gridToScreen,
  screenToGrid,
  tileAt,
} from '../iso';

describe('isometric projection', () => {
  it('maps the origin to the top corner', () => {
    expect(gridToScreen({ x: 0, y: 0 })).toEqual({ sx: 0, sy: 0 });
  });

  it('moves half a tile right/down per x step and left/down per y step', () => {
    expect(gridToScreen({ x: 1, y: 0 })).toEqual({ sx: TILE_WIDTH / 2, sy: TILE_HEIGHT / 2 });
    expect(gridToScreen({ x: 0, y: 1 })).toEqual({ sx: -TILE_WIDTH / 2, sy: TILE_HEIGHT / 2 });
  });

  it('round-trips every tile of the 12x12 grid', () => {
    for (let x = 0; x < GRID_SIZE; x++) {
      for (let y = 0; y < GRID_SIZE; y++) {
        const back = screenToGrid(gridToScreen({ x, y }));
        expect(back.x).toBeCloseTo(x);
        expect(back.y).toBeCloseTo(y);
      }
    }
  });

  it('finds the tile under a point at the centre of a tile', () => {
    const top = gridToScreen({ x: 3, y: 5 });
    expect(tileAt({ sx: top.sx, sy: top.sy + TILE_HEIGHT / 2 })).toEqual({ x: 3, y: 5 });
  });

  it('returns null outside the grid', () => {
    expect(tileAt({ sx: 0, sy: -10 })).toBeNull();
    expect(tileAt({ sx: 0, sy: GRID_SIZE * TILE_HEIGHT + 10 })).toBeNull();
  });

  it('draws tiles further down the screen in front', () => {
    expect(depthOf({ x: 1, y: 1 })).toBeGreaterThan(depthOf({ x: 1, y: 0 }));
    expect(depthOf({ x: 2, y: 0 })).toBeGreaterThan(depthOf({ x: 0, y: 1 }));
  });

  it('sorts a 2x2 building by its front-most tile', () => {
    expect(depthOf({ x: 0, y: 0 }, { w: 2, h: 2 })).toBe(depthOf({ x: 1, y: 1 }));
  });

  it('computes grid bounds', () => {
    expect(gridBounds()).toEqual({
      minX: -GRID_SIZE * 64,
      maxX: GRID_SIZE * 64,
      minY: 0,
      maxY: GRID_SIZE * TILE_HEIGHT,
    });
  });
});
