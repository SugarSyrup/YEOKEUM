import type { Extensions } from '@tiptap/core';
import { Document } from '@tiptap/extension-document';
import { Paragraph } from '@tiptap/extension-paragraph';
import { Text } from '@tiptap/extension-text';
import { UndoRedo } from '@tiptap/extensions';
import { Mode, type EditorMode } from './mode';
import { Proof } from './proof/extension';

/** 웹, Electron, 모바일 WebView가 같은 스키마를 쓰도록 확장 목록을 한곳에서 만든다. */
export function createEditorExtensions({ mode = 'write' }: { mode?: EditorMode } = {}): Extensions {
  return [Document, Paragraph, Text, UndoRedo, Proof, Mode.configure({ initialMode: mode })];
}
