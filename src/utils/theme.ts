import type React from 'react';

/** Accent colour and a short maths "glyph" that give every chapter its own identity. */
export const CHAPTER_THEME: Record<string, { color: string; glyph: string }> = {
  ch01: { color: '#6366f1', glyph: 'f(x)' },
  ch02: { color: '#8b5cf6', glyph: 'sin⁻¹x' },
  ch03: { color: '#0ea5e9', glyph: '[aᵢⱼ]' },
  ch04: { color: '#0891b2', glyph: '|A|' },
  ch05: { color: '#059669', glyph: 'dy/dx' },
  ch06: { color: '#16a34a', glyph: 'f′(x)=0' },
  ch07: { color: '#d97706', glyph: '∫ f dx' },
  ch08: { color: '#ea580c', glyph: '∫ₐᵇ y dx' },
  ch09: { color: '#dc2626', glyph: 'y′+Py' },
  ch10: { color: '#db2777', glyph: 'a·b' },
  ch11: { color: '#c026d3', glyph: '(l,m,n)' },
  ch12: { color: '#0d9488', glyph: 'max Z' },
  ch13: { color: '#2563eb', glyph: 'P(A|B)' },
};

export const themeOf = (chapterId: string) =>
  CHAPTER_THEME[chapterId] ?? { color: '#4338ca', glyph: 'Σ' };

/** CSS variables for a chapter's accent, to put on an element's style. */
export const chapterVars = (chapterId: string) =>
  ({ '--ch': themeOf(chapterId).color } as React.CSSProperties);
