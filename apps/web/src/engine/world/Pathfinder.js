export class Pathfinder {
  constructor(tilemap, { diagonal = false } = {}) {
    this.tilemap = tilemap;
    this.diagonal = diagonal;
  }

  findPath(start, goal) {
    const { tilemap } = this;
    if (!tilemap.isInside(goal.col, goal.row) || tilemap.isBlocked(goal.col, goal.row)) return [];

    const key = point => `${point.col},${point.row}`;
    const heuristic = (from, to) => this.diagonal
      ? Math.max(Math.abs(from.col - to.col), Math.abs(from.row - to.row))
      : Math.abs(from.col - to.col) + Math.abs(from.row - to.row);
    const directions = this.diagonal
      ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]
      : [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const open = [start];
    const cameFrom = new Map();
    const gScore = new Map([[key(start), 0]]);
    const fScore = new Map([[key(start), heuristic(start, goal)]]);
    const closed = new Set();

    while (open.length > 0) {
      open.sort((left, right) => (fScore.get(key(left)) ?? Infinity) - (fScore.get(key(right)) ?? Infinity));
      const current = open.shift();
      const currentKey = key(current);

      if (current.col === goal.col && current.row === goal.row) {
        const path = [current];
        let cursor = currentKey;
        while (cameFrom.has(cursor)) {
          const previous = cameFrom.get(cursor);
          path.unshift(previous);
          cursor = key(previous);
        }
        return path.slice(1);
      }

      closed.add(currentKey);
      for (const [dx, dy] of directions) {
        const next = { col: current.col + dx, row: current.row + dy };
        const nextKey = key(next);
        if (!tilemap.isInside(next.col, next.row) || tilemap.isBlocked(next.col, next.row) || closed.has(nextKey)) continue;
        if (dx && dy && (tilemap.isBlocked(current.col + dx, current.row) || tilemap.isBlocked(current.col, current.row + dy))) continue;

        const tentative = (gScore.get(currentKey) ?? Infinity) + (dx && dy ? 1.414 : 1);
        if (tentative >= (gScore.get(nextKey) ?? Infinity)) continue;
        cameFrom.set(nextKey, current);
        gScore.set(nextKey, tentative);
        fScore.set(nextKey, tentative + heuristic(next, goal));
        if (!open.some(point => key(point) === nextKey)) open.push(next);
      }
    }

    return [];
  }
}
