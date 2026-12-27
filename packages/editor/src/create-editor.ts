import { Editor, type JSONContent } from '@tiptap/core';
import { createEditorExtensions } from './extensions';
import type { EditorMode } from './mode';

export interface CreateEditorOptions {
  element?: HTMLElement;
  content?: JSONContent;
  mode?: EditorMode;
}

export function createEditor({ element, content, mode }: CreateEditorOptions = {}): Editor {
  return new Editor({
    element: element ?? document.createElement('div'),
    content: content ?? null,
    extensions: createEditorExtensions({ mode }),
  });
}
