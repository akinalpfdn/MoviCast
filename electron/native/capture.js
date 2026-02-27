/**
 * Screen capture module — Multi-monitor desktop capture.
 * Uses Electron's desktopCapturer to enumerate and capture screen sources.
 * Maps captured sources to display geometry from screen.getAllDisplays().
 */
const { desktopCapturer, screen } = require('electron');

/** Active capture streams keyed by display ID. */
const activeStreams = new Map();

/**
 * Get all available monitors with geometry information.
 * @returns {Array<{id: number, name: string, width: number, height: number, x: number, y: number, primary: boolean}>}
 */
function getMonitors() {
  const displays = screen.getAllDisplays();
  const primary = screen.getPrimaryDisplay();

  return displays.map((display, index) => ({
    id: display.id,
    name: `Monitor ${index + 1}`,
    width: display.size.width,
    height: display.size.height,
    x: display.bounds.x,
    y: display.bounds.y,
    primary: display.id === primary.id,
  }));
}

/**
 * Start screen capture for selected monitor IDs.
 * Returns source IDs that can be used with getUserMedia.
 * @param {number[]} monitorIds - Display IDs to capture
 * @returns {Promise<Array<{monitorId: number, sourceId: string, metadata: object}>>}
 */
async function startCapture(monitorIds) {
  const sources = await desktopCapturer.getSources({ types: ['screen'] });
  const displays = screen.getAllDisplays();
  const results = [];

  for (const display of displays) {
    if (!monitorIds.includes(display.id)) continue;

    // Match source to display by display_id in source.id
    const source = sources.find((s) =>
      s.display_id === String(display.id) || s.id.includes(String(display.id))
    );

    if (source) {
      results.push({
        monitorId: display.id,
        sourceId: source.id,
        metadata: {
          monitorId: display.id,
          width: display.size.width,
          height: display.size.height,
          x: display.bounds.x,
          y: display.bounds.y,
          primary: display.id === screen.getPrimaryDisplay().id,
        },
      });
    }
  }

  return results;
}

/**
 * Stop all active captures.
 */
function stopCapture() {
  for (const [id, stream] of activeStreams) {
    stream.getTracks().forEach((track) => track.stop());
  }
  activeStreams.clear();
}

module.exports = { getMonitors, startCapture, stopCapture };
