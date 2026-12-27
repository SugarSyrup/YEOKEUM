import '@yeokeum/editor/styles.css';
import './styles.css';
import { createBridge } from './bridge';

declare global {
  interface Window {
    ReactNativeWebView?: { postMessage: (data: string) => void };
    yeokeumEditor?: ReturnType<typeof createBridge>;
  }
}

const element = document.getElementById('editor');
if (!element) throw new Error('#editor 요소가 없습니다.');

window.yeokeumEditor = createBridge(element, (event) => {
  window.ReactNativeWebView?.postMessage(JSON.stringify(event));
});
