"use client";

import { javascript } from "@codemirror/lang-javascript";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { EditorView } from "@codemirror/view";
import { tags as t } from "@lezer/highlight";
import CodeMirror from "@uiw/react-codemirror";

// Brand-tinted dark editor: midnight charcoal background, mint text, green/tangerine syntax.
const theme = EditorView.theme(
  {
    "&": { backgroundColor: "#112121", color: "#e4f3e7", fontSize: "13px", borderRadius: "12px" },
    ".cm-content": { fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", padding: "12px 0", caretColor: "#6ed190" },
    ".cm-gutters": { backgroundColor: "#0c1919", color: "#8aa39e", border: "none", borderRadius: "12px 0 0 12px" },
    ".cm-activeLine": { backgroundColor: "rgb(110 209 144 / 0.07)" },
    ".cm-activeLineGutter": { backgroundColor: "rgb(110 209 144 / 0.12)", color: "#aff2c6" },
    "&.cm-focused": { outline: "2px solid #6ed190", outlineOffset: "2px" },
    ".cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection": { backgroundColor: "rgb(110 209 144 / 0.25) !important" },
    ".cm-cursor": { borderLeftColor: "#6ed190" },
    ".cm-matchingBracket": { backgroundColor: "rgb(246 175 101 / 0.25)", outline: "none" },
  },
  { dark: true },
);

const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.controlKeyword, t.definitionKeyword], color: "#6ed190", fontWeight: "600" },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: "#aff2c6" },
  { tag: [t.number, t.bool, t.null], color: "#f6af65" },
  { tag: t.string, color: "#fac995" },
  { tag: [t.comment, t.lineComment, t.blockComment], color: "#8aa39e", fontStyle: "italic" },
  { tag: [t.operator, t.punctuation, t.bracket], color: "#afcbb5" },
  { tag: [t.variableName, t.propertyName], color: "#e4f3e7" },
]);

const extensions = [javascript(), theme, syntaxHighlighting(highlight), EditorView.lineWrapping];

export function CodeEditor({ value, onChange, maxLength }: { value: string; onChange: (v: string) => void; maxLength: number }) {
  return (
    <CodeMirror
      value={value}
      onChange={(v) => onChange(v.slice(0, maxLength))}
      extensions={extensions}
      theme="none"
      minHeight="240px"
      maxHeight="420px"
      aria-label="Your binarySearch code"
      basicSetup={{ lineNumbers: true, foldGutter: false, highlightActiveLine: true, bracketMatching: true, closeBrackets: true, autocompletion: false, indentOnInput: true, tabSize: 2 }}
    />
  );
}
