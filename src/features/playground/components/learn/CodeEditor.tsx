import { useEffect, useRef } from "react";
import Editor, { type OnMount } from "@monaco-editor/react";

type MonacoEditor = Parameters<OnMount>[0];

interface CodeEditorProps {
  value:          string;
  language?:      string;
  readOnly?:      boolean;
  onChange?:      (value: string) => void;
  /** 1-based line to highlight and scroll to (used by the walkthrough). */
  highlightLine?: number | null;
  height?:        string | number;
}

/** Monaco with the playground's shared settings and an optional highlighted line. */
export function CodeEditor({
  value, language = "python", readOnly = false, onChange, highlightLine, height = "100%",
}: CodeEditorProps) {
  const editorRef      = useRef<MonacoEditor | null>(null);
  const decorationsRef = useRef<ReturnType<MonacoEditor["createDecorationsCollection"]> | null>(null);

  const applyHighlight = () => {
    const editor = editorRef.current;
    if (!editor) return;
    decorationsRef.current ??= editor.createDecorationsCollection();
    if (!highlightLine) {
      decorationsRef.current.clear();
      return;
    }
    decorationsRef.current.set([{
      range: { startLineNumber: highlightLine, startColumn: 1, endLineNumber: highlightLine, endColumn: 1 },
      options: {
        isWholeLine:          true,
        className:            "playground-step-line",
        linesDecorationsClassName: "playground-step-gutter",
      },
    }]);
    editor.revealLineInCenterIfOutsideViewport(highlightLine);
  };

  useEffect(applyHighlight, [highlightLine, value]);

  return (
    <Editor
      height={height}
      language={language === "csharp" ? "csharp" : language}
      value={value}
      theme="vs-dark"
      onChange={(v) => onChange?.(v ?? "")}
      onMount={(editor) => { editorRef.current = editor; applyHighlight(); }}
      options={{
        readOnly,
        domReadOnly:          readOnly,
        minimap:              { enabled: false },
        stickyScroll:         { enabled: false },
        fontSize:             14,
        lineHeight:           22,
        scrollBeyondLastLine: false,
        wordWrap:             "on",
        padding:              { top: 14, bottom: 14 },
        renderLineHighlight:  readOnly ? "none" : "line",
        fontFamily:           "'JetBrains Mono', 'Fira Code', Menlo, monospace",
        fontLigatures:        true,
        tabSize:              4,
        insertSpaces:         true,
        automaticLayout:      true,
      }}
    />
  );
}
