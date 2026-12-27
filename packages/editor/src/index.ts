export type { Editor, JSONContent } from '@tiptap/core';
export { createEditor, type CreateEditorOptions } from './create-editor';
export { createEditorExtensions } from './extensions';
export { getEditorMode, setEditorMode, type EditorMode } from './mode';
export { getBodyText, stripProofs } from './proof/body';
export { proofDefinitions, type ProofDefinition } from './proof/definitions';
export { findProofIds } from './proof/find';
export type { ProofAttrs, ProofInsertionAttrs, ProofKind } from './proof/types';
