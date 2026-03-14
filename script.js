const canvas = document.getElementById('pad');
const ctx = canvas.getContext('2d');
const stats = document.getElementById('stats');
const clearBtn = document.getElementById('clearBtn');
const pressureWidth = document.getElementById('pressureWidth');

const active = new Map();
const latest = {};

function fitCanvas() {
  const ratio = Math.max(window.devicePixelRatio || 1, 1);
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.floor(rect.width * ratio);
  canvas.height = Math.floor(rect.height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, rect.width, rect.height);
}

function drawPoint(x, y, p) {
  const radius = pressureWidth.checked ? Math.max(1.5, 2 + p * 14) : 3;
  ctx.beginPath();
  ctx.arc(x, y, radius / 2, 0, Math.PI * 2);
  ctx.fillStyle = '#111';
  ctx.fill();
}

function drawSegment(a, b) {
  const pressure = b.pressure ?? 0.5;
  ctx.strokeStyle = '#111';
  ctx.lineWidth = pressureWidth.checked ? Math.max(1.25, 1 + pressure * 10) : 2.5;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

function capture(ev) {
  latest.pointerType = ev.pointerType;
  latest.pressure = ev.pressure;
  latest.tiltX = ev.tiltX;
  latest.tiltY = ev.tiltY;
  latest.twist = ev.twist;
  latest.altitudeAngle = ev.altitudeAngle;
  latest.azimuthAngle = ev.azimuthAngle;
  latest.buttons = ev.buttons;
  latest.width = ev.width;
  latest.height = ev.height;
  latest.x = ev.clientX;
  latest.y = ev.clientY;
  renderStats();
}

function pointForEvent(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ev.clientX - rect.left,
    y: ev.clientY - rect.top,
    pressure: ev.pressure || 0
  };
}

function handleMove(ev) {
  capture(ev);
  const events = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [ev];
  for (const sample of events) {
    const p = pointForEvent(sample);
    const prev = active.get(ev.pointerId);
    if (!prev) {
      active.set(ev.pointerId, p);
      drawPoint(p.x, p.y, p.pressure);
    } else {
      drawSegment(prev, p);
      active.set(ev.pointerId, p);
    }
  }
}

canvas.addEventListener('pointerdown', ev => {
  canvas.setPointerCapture(ev.pointerId);
  const p = pointForEvent(ev);
  active.set(ev.pointerId, p);
  capture(ev);
  drawPoint(p.x, p.y, p.pressure);
});
canvas.addEventListener('pointermove', ev => {
  if (!active.has(ev.pointerId) && ev.pointerType !== 'pen') {
    capture(ev);
    return;
  }
  handleMove(ev);
});
canvas.addEventListener('pointerup', ev => {
  handleMove(ev);
  active.delete(ev.pointerId);
});
canvas.addEventListener('pointercancel', ev => active.delete(ev.pointerId));
canvas.addEventListener('pointerleave', ev => capture(ev));
canvas.addEventListener('pointerenter', ev => capture(ev));

clearBtn.addEventListener('click', fitCanvas);
window.addEventListener('resize', fitCanvas);

function f(v, digits = 3) {
  return Number.isFinite(v) ? Number(v).toFixed(digits) : 'n/a';
}

function renderStats() {
  const items = [
    ['Pointer type', latest.pointerType ?? 'n/a'],
    ['Pressure', f(latest.pressure)],
    ['Tilt X', f(latest.tiltX, 1)],
    ['Tilt Y', f(latest.tiltY, 1)],
    ['Twist', f(latest.twist, 1)],
    ['Altitude angle', f(latest.altitudeAngle)],
    ['Azimuth angle', f(latest.azimuthAngle)],
    ['Buttons', latest.buttons ?? 'n/a'],
    ['Contact width', f(latest.width, 1)],
    ['Contact height', f(latest.height, 1)],
    ['Supports PointerEvent', 'PointerEvent' in window ? 'yes' : 'no'],
    ['Supports coalesced events', typeof PointerEvent !== 'undefined' && PointerEvent.prototype.getCoalescedEvents ? 'yes' : 'no']
  ];
  stats.innerHTML = items.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
}

fitCanvas();
renderStats();
