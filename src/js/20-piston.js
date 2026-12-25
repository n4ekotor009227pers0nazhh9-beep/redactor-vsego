/* ===== ЛОГИКА ПОРШНЯ =====
   Сигнальные события приходят из общей сети в recordPistonInput.
   Здесь хранятся фронты сигналов, очередь ходов и перемещение деталей.
*/
function trackPistonPosition(piston, now) {
  var position = key(piston.gx, piston.gy);
  if (piston._pistonKey !== position) {
    var wasTracked = piston._pistonKey != null;
    if (piston._pistonSignalWakeTimer != null) clearTimeout(piston._pistonSignalWakeTimer);
    piston._pistonSignalWakeTimer = null;
    piston._pistonSignalWakeAt = null;
    piston._pistonKey = position;
    piston._pistonBornAt = now;
    piston._pistonSeen = piston._pistonSeen || new Map();
    piston._pistonMovedAt = wasTracked ? now : null;
  }
  if (!Number.isSafeInteger(piston._pistonQueue)) piston._pistonQueue = 0;
  return position;
}

function pistonSignalSignature(piston, position, now) {
  var movement = piston._pistonMoveAt != null && now < piston._pistonMoveAt + 1000 ? 'moving' : 'settled';
  return 'p:' + position + ':' + piston._pistonQueue + ':' + movement;
}

function schedulePistonSignalWake(piston, readyAt) {
  if (piston._pistonSignalWakeAt != null && piston._pistonSignalWakeAt <= readyAt) return;
  if (piston._pistonSignalWakeTimer != null) clearTimeout(piston._pistonSignalWakeTimer);
  piston._pistonSignalWakeAt = readyAt;
  piston._pistonSignalWakeTimer = setTimeout(function () {
    piston._pistonSignalWakeTimer = null;
    piston._pistonSignalWakeAt = null;
    if (decorations.get(key(piston.gx, piston.gy)) !== piston) return;
    activeSignalCacheSignature = null;
    activeSignalCacheUntil = 0;
    render();
  }, Math.max(0, readyAt - performance.now()) + 1);
}

function recordPistonInput(piston, event, sourceToken, sourceStart, now, outgoingWires) {
  // Координаты меняются сразу, но новый сосед касается поршня лишь после секундного сдвига.
  var readyAt = piston._pistonBornAt;
  if (piston._pistonMoveAt != null) {
    var previousX = piston.gx - piston._pistonMoveDx;
    var previousY = piston.gy - piston._pistonMoveDy;
    var from = event.from && event.from.split(',');
    var oldNeighbor = from && Math.abs(Number(from[0]) - previousX) <= PROX &&
      Math.abs(Number(from[1]) - previousY) <= PROX;
    var oldArrow = (outgoingWires.get(event.from) || []).some(function (wire) {
      return wire.attachToTarget !== false && key(wire.bx, wire.by) === event.k;
    });
    if (!oldNeighbor && !oldArrow) readyAt = Math.max(readyAt, piston._pistonMoveAt + 1000);
  }
  if (now < readyAt) {
    if (event.b > readyAt) schedulePistonSignalWake(piston, readyAt);
    return;
  }
  if (event.b <= readyAt) return;

  var enteredActiveSignal = piston._pistonMovedAt === piston._pistonBornAt &&
    event.a <= now && event.b > readyAt;
  if (sourceStart < piston._pistonBornAt && !enteredActiveSignal) return;

  var seen = piston._pistonSeen || (piston._pistonSeen = new Map());
  if (seen.has(sourceToken)) return;
  seen.set(sourceToken, event.a);
  if (seen.size > 4096) seen.delete(seen.keys().next().value);
  piston._pistonQueue = (piston._pistonQueue || 0) + 1;
  if (piston._pistonSignalWakeTimer != null) clearTimeout(piston._pistonSignalWakeTimer);
  piston._pistonSignalWakeTimer = null;
  piston._pistonSignalWakeAt = null;
}

function pistonDirection(piston) {
  var turn = ((Math.round((piston.rotation || 0) / 90) % 4) + 4) % 4;
  return [[1, 0], [0, 1], [-1, 0], [0, -1]][turn];
}

function firePiston(piston) {
  var now = performance.now();
  var current = piston._pistonAnimAt == null ? (piston.pistonExtended ? 1 : 0) :
    piston._pistonAnimFrom + ((piston.pistonExtended ? 1 : 0) - piston._pistonAnimFrom) *
      clamp((now - piston._pistonAnimAt) / 1000, 0, 1);

  if (!piston.pistonExtended) {
    var direction = pistonDirection(piston);
    var dx = direction[0], dy = direction[1], chain = [];
    for (var distance = 1; distance <= 11; distance++) {
      var block = decorations.get(key(piston.gx + dx * distance, piston.gy + dy * distance));
      if (!block) break;
      if (distance > 10 || block.type === 'text') return false;
      chain.push(block);
    }
    if (chain.length === 10 && decorations.has(key(piston.gx + dx * 11, piston.gy + dy * 11))) return false;

    var before = cmdCapture(cmdBoard());
    chain.forEach(function (block) { decorations.delete(key(block.gx, block.gy)); });
    chain.forEach(function (block) {
      block.gx += dx;
      block.gy += dy;
      block._pistonMoveAt = now;
      block._pistonMoveDx = dx;
      block._pistonMoveDy = dy;
      decorations.set(key(block.gx, block.gy), block);
    });
    segments.forEach(function (segment) {
      if (!segment.isWire || segment.attachToTarget === false) return;
      var movesA = chain.some(function (block) { return block.gx - dx === segment.ax && block.gy - dy === segment.ay; });
      var movesB = chain.some(function (block) { return block.gx - dx === segment.bx && block.gy - dy === segment.by; });
      if (movesA) { segment.ax += dx; segment.ay += dy; }
      if (movesB) { segment.bx += dx; segment.by += dy; }
      if (movesA || movesB) {
        segment._pistonMoveAt = now;
        segment._pistonMoveAx = movesA ? dx : 0;
        segment._pistonMoveAy = movesA ? dy : 0;
        segment._pistonMoveBx = movesB ? dx : 0;
        segment._pistonMoveBy = movesB ? dy : 0;
      }
    });

    piston.pistonExtended = true;
    piston._pistonAnimFrom = current;
    piston._pistonAnimAt = now;
    activeSignalCacheSignature = null;
    var after = cmdCapture(cmdBoard());
    pushHistory({ type: 'PISTON_PUSH', target: { gx: piston.gx, gy: piston.gy }, ops: [
      { u() { cmdRestore(before); }, d() { cmdRestore(after); } }
    ] });
  } else {
    piston.pistonExtended = false;
    piston._pistonAnimFrom = current;
    piston._pistonAnimAt = now;
  }
  animUntil = Math.max(animUntil, now + 1000);
  return true;
}

function processPistonQueue(piston) {
  var fired = false;
  while (piston._pistonQueue > 0) {
    piston._pistonQueue--;
    if (firePiston(piston)) fired = true;
  }
  if (piston._pistonAnimAt != null && performance.now() < piston._pistonAnimAt + 1000) {
    animUntil = Math.max(animUntil, performance.now() + 60);
  }
  return fired;
}
