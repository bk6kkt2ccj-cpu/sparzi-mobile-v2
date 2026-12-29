export type SparziSfxKind = 'post' | 'like' | 'comment' | 'repost' | 'message' | 'receive' | 'typing' | 'refresh';

export interface SfxToneSpec {
  id: SparziSfxKind;
  label: string;
  notesHz: readonly number[];
  durationMs: number;
  wave: 'sine' | 'triangle';
}

export const SPARZI_SFX_SPECS: Record<SparziSfxKind, SfxToneSpec> = {
  post: { id: 'post', label: 'Post', notesHz: [523.25, 659.25, 783.99, 1046.5], durationMs: 290, wave: 'triangle' },
  like: { id: 'like', label: 'Like', notesHz: [540, 1020, 1318.5], durationMs: 140, wave: 'sine' },
  comment: { id: 'comment', label: 'Comment', notesHz: [698.46, 880], durationMs: 170, wave: 'sine' },
  repost: { id: 'repost', label: 'Repost', notesHz: [783.99, 987.77, 1174.66], durationMs: 210, wave: 'triangle' },
  message: { id: 'message', label: 'Send', notesHz: [587.33, 880], durationMs: 150, wave: 'sine' },
  receive: { id: 'receive', label: 'Receive', notesHz: [783.99, 987.77, 1318.51], durationMs: 220, wave: 'sine' },
  typing: { id: 'typing', label: 'Typing', notesHz: [659.25, 783.99], durationMs: 55, wave: 'sine' },
  refresh: { id: 'refresh', label: 'Refresh', notesHz: [659.25, 783.99, 987.77, 1318.51], durationMs: 260, wave: 'sine' },
};

export function getSparziSfxSpec(kind: SparziSfxKind): SfxToneSpec {
  return SPARZI_SFX_SPECS[kind];
}
