import { join } from 'node:path';
import { app, BrowserWindow } from 'electron';

function createWindow() {
  const window = new BrowserWindow({ width: 1280, height: 800 });
  return window.loadFile(join(import.meta.dirname, 'web/index.html'));
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// 최상위에서 await하면 안 된다. Electron은 이 파일을 모두 읽은 뒤에 ready를 알린다.
void app.whenReady().then(async () => {
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) void createWindow();
  });

  await createWindow();
});
