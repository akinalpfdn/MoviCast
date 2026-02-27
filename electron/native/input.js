/**
 * Input simulation module — Mouse and keyboard control via nut.js.
 * Receives relative coordinates (0-1 range) and converts to absolute screen coords
 * based on monitor geometry. Handles mouse movement, clicks, keyboard, and scroll.
 */
const { mouse, keyboard, Point, Button, Key, straightTo } = require('@nut-tree-fork/nut-js');
const { screen } = require('electron');

// Configure nut.js for low latency
mouse.config.autoDelayMs = 0;
keyboard.config.autoDelayMs = 0;

/**
 * Process an input command from the remote client.
 * Converts relative coordinates to absolute screen positions.
 * @param {object} command - Input command from data channel
 * @param {string} command.type - mousemove|mousedown|mouseup|keydown|keyup|scroll
 * @param {number} command.monitorId - Target monitor display ID
 * @param {number} [command.x] - Relative X position (0-1)
 * @param {number} [command.y] - Relative Y position (0-1)
 * @param {number} [command.button] - Mouse button (0=left, 1=middle, 2=right)
 * @param {string} [command.key] - Key name for keyboard events
 * @param {string} [command.code] - Key code for keyboard events
 * @param {object} [command.modifiers] - {ctrl, shift, alt, meta}
 * @param {number} [command.deltaX] - Scroll horizontal delta
 * @param {number} [command.deltaY] - Scroll vertical delta
 */
async function simulateInput(command) {
  try {
    switch (command.type) {
      case 'mousemove': {
        const pos = toAbsolute(command);
        if (pos) await mouse.setPosition(new Point(pos.x, pos.y));
        break;
      }

      case 'mousedown': {
        const pos = toAbsolute(command);
        if (pos) {
          await mouse.setPosition(new Point(pos.x, pos.y));
          await mouse.pressButton(mapButton(command.button));
        }
        break;
      }

      case 'mouseup': {
        const pos = toAbsolute(command);
        if (pos) {
          await mouse.setPosition(new Point(pos.x, pos.y));
          await mouse.releaseButton(mapButton(command.button));
        }
        break;
      }

      case 'keydown': {
        const keys = buildKeyCombo(command);
        for (const k of keys) {
          await keyboard.pressKey(k);
        }
        break;
      }

      case 'keyup': {
        const keys = buildKeyCombo(command);
        for (const k of keys.reverse()) {
          await keyboard.releaseKey(k);
        }
        break;
      }

      case 'scroll': {
        const amount = Math.abs(command.deltaY || 0);
        const lines = Math.max(1, Math.round(amount / 100));

        if (command.deltaY > 0) {
          await mouse.scrollDown(lines);
        } else if (command.deltaY < 0) {
          await mouse.scrollUp(lines);
        }

        if (command.deltaX > 0) {
          await mouse.scrollRight(Math.max(1, Math.round(Math.abs(command.deltaX) / 100)));
        } else if (command.deltaX < 0) {
          await mouse.scrollLeft(Math.max(1, Math.round(Math.abs(command.deltaX) / 100)));
        }
        break;
      }
    }
  } catch (err) {
    console.error('Input simulation error:', err.message);
  }
}

/**
 * Convert relative coordinates to absolute screen position.
 * @param {object} command - Command with monitorId, x, y
 * @returns {{x: number, y: number}|null}
 */
function toAbsolute(command) {
  const displays = screen.getAllDisplays();
  const display = displays.find((d) => d.id === command.monitorId);

  if (!display) return null;

  return {
    x: Math.round(display.bounds.x + command.x * display.size.width),
    y: Math.round(display.bounds.y + command.y * display.size.height),
  };
}

/**
 * Map browser mouse button number to nut.js Button.
 * @param {number} button - 0=left, 1=middle, 2=right
 * @returns {number}
 */
function mapButton(button) {
  switch (button) {
    case 0: return Button.LEFT;
    case 1: return Button.MIDDLE;
    case 2: return Button.RIGHT;
    default: return Button.LEFT;
  }
}

/**
 * Build key combination array from command modifiers and key.
 * @param {object} command - Command with key, code, modifiers
 * @returns {number[]}
 */
function buildKeyCombo(command) {
  const keys = [];

  if (command.modifiers?.ctrl) keys.push(Key.LeftControl);
  if (command.modifiers?.shift) keys.push(Key.LeftShift);
  if (command.modifiers?.alt) keys.push(Key.LeftAlt);
  if (command.modifiers?.meta) keys.push(Key.LeftSuper);

  const mapped = mapKey(command.code || command.key);
  if (mapped != null) keys.push(mapped);

  return keys;
}

/**
 * Map browser key code to nut.js Key constant.
 * @param {string} code - Browser key code (e.g., 'KeyA', 'Enter', 'ArrowUp')
 * @returns {number|null}
 */
function mapKey(code) {
  // Letter keys
  if (code?.startsWith('Key')) {
    const letter = code.slice(3);
    return Key[letter] ?? null;
  }

  // Digit keys
  if (code?.startsWith('Digit')) {
    const num = code.slice(5);
    return Key[`Num${num}`] ?? null;
  }

  // Special keys mapping
  const specialKeys = {
    Enter: Key.Enter,
    Escape: Key.Escape,
    Backspace: Key.Backspace,
    Tab: Key.Tab,
    Space: Key.Space,
    Delete: Key.Delete,
    Insert: Key.Insert,
    Home: Key.Home,
    End: Key.End,
    PageUp: Key.PageUp,
    PageDown: Key.PageDown,
    ArrowUp: Key.Up,
    ArrowDown: Key.Down,
    ArrowLeft: Key.Left,
    ArrowRight: Key.Right,
    F1: Key.F1, F2: Key.F2, F3: Key.F3, F4: Key.F4,
    F5: Key.F5, F6: Key.F6, F7: Key.F7, F8: Key.F8,
    F9: Key.F9, F10: Key.F10, F11: Key.F11, F12: Key.F12,
  };

  return specialKeys[code] ?? null;
}

module.exports = { simulateInput };
