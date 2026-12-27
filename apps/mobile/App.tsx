import type { EditorMode } from '@yeokeum/editor';
import { createSample } from '@yeokeum/editor/testing/sample';
import { parseEvent, toScript, type EditorCommand, type EditorStatus } from '@yeokeum/editor-webview';
import { editorHtml } from '@yeokeum/editor-webview/html';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

const source = { html: editorHtml };
const memos = ['비 오는 날의 서점 이야기로 시작한다.', '주인공은 편지를 끝까지 읽지 않는다.', '“그날은 창문이 열려 있었다.”'];
const DEFAULT_KEYBOARD_HEIGHT = 300;

/** 에디터 검증(T4)용 화면. 실제 모바일 화면은 4단계부터 만든다. */
export function App() {
  return (
    <SafeAreaProvider>
      <EditorTest />
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}

function EditorTest() {
  const insets = useSafeAreaInsets();
  const webView = useRef<WebView<object>>(null);
  const [status, setStatus] = useState<EditorStatus | null>(null);
  const [savedCount, setSavedCount] = useState(0);
  const [showsMemos, setShowsMemos] = useState(false);
  const keyboard = useKeyboardArea();

  const send = (command: EditorCommand) => webView.current?.injectJavaScript(toScript(command));
  const open = (characters: number) =>
    send({ type: 'open', content: createSample({ characters, withProofs: characters > 0 }), mode: 'write' });

  const mode: EditorMode = status?.mode ?? 'write';
  const proofId = status?.selectedProofIds[0];
  const { latency } = status ?? {};

  const closeMemos = () => {
    setShowsMemos(false);
    webView.current?.requestFocus();
    send({ type: 'showKeyboard' });
  };

  return (
    <View
      style={[styles.screen, { paddingTop: insets.top }]}
      onLayout={({ nativeEvent }) => keyboard.setScreenHeight(nativeEvent.layout.height)}
    >
      <View style={styles.row}>
        <Button
          label={mode === 'write' ? '퇴고 모드로' : '집필 모드로'}
          onPress={() => {
            setShowsMemos(false);
            send({ type: 'setMode', mode: mode === 'write' ? 'revise' : 'write' });
          }}
        />
        <Button label="예문" onPress={() => open(0)} />
        <Button label="5만 자" onPress={() => open(50_000)} />
        <Button label="실행 취소" onPress={() => send({ type: 'undo' })} />
      </View>
      <Text style={styles.status}>
        {mode === 'write' ? '집필' : '퇴고'} · 부호 {status?.proofCount ?? 0}개 · 저장 {savedCount}번 · 커서{' '}
        {status?.selection.from ?? 0}
        {'\n'}입력 {latency?.count ?? 0}번 · 중앙값 {latency?.median.toFixed(0) ?? 0}ms · 95%{' '}
        {latency?.p95.toFixed(0) ?? 0}ms
      </Text>

      <WebView<object>
        ref={webView}
        source={source}
        originWhitelist={['about:*']}
        keyboardDisplayRequiresUserAction={false}
        hideKeyboardAccessoryView
        webviewDebuggingEnabled={__DEV__}
        onMessage={({ nativeEvent }) => {
          const event = parseEvent(nativeEvent.data);
          if (event.type === 'ready') open(0);
          if (event.type === 'status') setStatus(event.status);
          if (event.type === 'content') setSavedCount((count) => count + 1);
        }}
      />

      <View style={styles.row}>
        {mode === 'revise' ? (
          <>
            <Button label="삭제" onPress={() => send({ type: 'addProof', kind: 'delete', round: 1 })} />
            <Button label="띄움" onPress={() => send({ type: 'addProof', kind: 'space', round: 1 })} />
            <Button label="반영" disabled={!proofId} onPress={() => proofId && send({ type: 'acceptProof', id: proofId })} />
            <Button label="취소" disabled={!proofId} onPress={() => proofId && send({ type: 'rejectProof', id: proofId })} />
          </>
        ) : (
          <Button
            label={showsMemos ? '키보드' : '메모'}
            onPress={() => {
              if (showsMemos) {
                closeMemos();
              } else {
                setShowsMemos(true);
                send({ type: 'hideKeyboard' });
              }
            }}
          />
        )}
      </View>

      {showsMemos ? (
        <ScrollView style={[styles.memos, { height: keyboard.lastHeight, flexGrow: 0 }]}>
          {memos.map((memo) => (
            <Pressable
              key={memo}
              style={styles.memo}
              onPress={() => {
                send({ type: 'insertText', text: memo });
                closeMemos();
              }}
            >
              <Text>{memo}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <View style={{ height: keyboard.isShown ? keyboard.coveredHeight : insets.bottom }} />
      )}
    </View>
  );
}

/**
 * 키보드가 화면을 얼마나 가리는지 구한다. Android는 상황에 따라 화면을 스스로 줄이기도 하므로,
 * 키보드 높이를 그대로 빼지 않고 실제로 겹친 만큼만 센다.
 */
function useKeyboardArea() {
  const [screenHeight, setScreenHeight] = useState(0);
  const [keyboardTop, setKeyboardTop] = useState<number | null>(null);
  const [lastHeight, setLastHeight] = useState(DEFAULT_KEYBOARD_HEIGHT);
  const fullHeight = useRef(0);

  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', ({ endCoordinates }) => {
      setKeyboardTop(endCoordinates.screenY);
      setLastHeight(Math.max(endCoordinates.height, fullHeight.current - endCoordinates.screenY));
    });
    const hidden = Keyboard.addListener('keyboardDidHide', () => setKeyboardTop(null));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);

  return {
    isShown: keyboardTop !== null,
    coveredHeight: keyboardTop === null ? 0 : Math.max(0, screenHeight - keyboardTop),
    lastHeight,
    setScreenHeight(height: number) {
      fullHeight.current = Math.max(fullHeight.current, height);
      setScreenHeight(height);
    },
  };
}

function Button({ label, disabled = false, onPress }: { label: string; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable disabled={disabled} onPress={onPress} style={[styles.button, disabled && styles.disabled]}>
      <Text>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'white' },
  row: { flexDirection: 'row', gap: 8, padding: 8 },
  status: { paddingHorizontal: 12, paddingBottom: 8, fontSize: 12 },
  button: { paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderRadius: 6 },
  disabled: { opacity: 0.3 },
  memos: { borderTopWidth: 1 },
  memo: { padding: 16, borderBottomWidth: StyleSheet.hairlineWidth },
});
