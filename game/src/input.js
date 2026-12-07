// Keyboard and mouse state for Tidewater Cup.

export function createInput(canvas) {
  const keys = new Set();
  const input = {
    moveX: 0,
    moveY: 0,
    sprint: false,
    passPressed: false,
    shootHeld: false,
    tacklePressed: false,
    aimX: 0,
    aimY: 0,
    mouseAimY: null,
    click: null,
    pausePressed: false,
    restartPressed: false,
    confirmPressed: false,
  };

  const down = (code) => keys.has(code);

  function refresh() {
    input.moveX = (down('KeyD') || down('ArrowRight') ? 1 : 0) - (down('KeyA') || down('ArrowLeft') ? 1 : 0);
    input.moveY = (down('KeyS') || down('ArrowDown') ? 1 : 0) - (down('KeyW') || down('ArrowUp') ? 1 : 0);
    input.sprint = down('ShiftLeft') || down('ShiftRight');
    input.shootHeld = down('KeyK') || down('KeyX') || mouseDown;
    input.aimX = input.moveX;
    input.aimY = input.moveY;
  }

  let mouseDown = false;

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space' || event.code === 'KeyJ') input.passPressed = true;
    if (event.code === 'KeyL' || event.code === 'KeyC') input.tacklePressed = true;
    if (event.code === 'KeyP' || event.code === 'Escape') input.pausePressed = true;
    if (event.code === 'KeyR') input.restartPressed = true;
    if (event.code === 'Enter') input.confirmPressed = true;
    refresh();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    refresh();
  });

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const point = canvasPoint(event);
    input.mouseAimY = point.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const point = canvasPoint(event);
    input.click = point;
    mouseDown = true;
    input.mouseAimY = point.y;
    refresh();
  });
  window.addEventListener('mouseup', () => {
    mouseDown = false;
    refresh();
  });

  input.consumeFrame = () => {
    const frame = { ...input };
    input.passPressed = false;
    input.tacklePressed = false;
    input.pausePressed = false;
    input.restartPressed = false;
    input.confirmPressed = false;
    input.click = null;
    return frame;
  };

  return input;
}
