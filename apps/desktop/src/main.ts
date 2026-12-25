import { join } from 'node:path';
import { app, BrowserWindow } from 'electron';

function createWindow() {
  const window = new BrowserWindow({ width: 1280, height: 800 });
  return window.loadFile(join(import.meta.dirname, 'web/index.html'));
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

await app.whenReady();
await createWindow();

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) void createWindow();
});
