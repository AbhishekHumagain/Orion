import { useState } from "react";
import Editor from "@monaco-editor/react";
import type { CreateExampleRequest } from "@/types";

interface Props {
  open:     boolean;
  lessonId: string;           // passed from PlaygroundLayout, included in body per Swagger
  onClose:  () => void;
  onSubmit: (data: CreateExampleRequest) => void;
}

const LANGUAGES = ["python", "javascript", "java", "csharp"];

const STARTER: Record<string, string> = {
  python:     '# Write your Python example here\n\nprint("Hello, World!")\n',
  javascript: '// Write your JavaScript example here\n\nconsole.log("Hello, World!");\n',
  java:       'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, World!");\n    }\n}\n',
  csharp:     'using System;\n\nclass Program {\n    static void Main() {\n        Console.WriteLine("Hello, World!");\n    }\n}\n',
};

export function ExampleFormModal({ open, lessonId, onClose, onSubmit }: Props) {
  const [title, setTitle]               = useState("");
  const [description, setDescription]   = useState("");
  const [language, setLanguage]         = useState("python");
  const [code, setCode]                 = useState(STARTER.python);
  const [expectedOutput, setExpected]   = useState("");
  const [isEditable, setIsEditable]     = useState(true);

  if (!open) return null;

  const handleLangChange = (lang: string) => {
    setLanguage(lang);
    setCode(STARTER[lang] ?? "");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !code.trim()) return;
    onSubmit({
      lessonId,                                    // required by POST /api-bo/playground/examples
      title:          title.trim(),
      description:    description.trim(),
      language,
      code,
      expectedOutput: expectedOutput.trim() || undefined,
      isEditable,
    });
    // reset
    setTitle(""); setDescription(""); setLanguage("python");
    setCode(STARTER.python); setExpected(""); setIsEditable(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-base font-semibold text-slate-900">Add Code Example</h3>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Title *</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Basic class definition"
                required
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Language</label>
              <select
                value={language}
                onChange={(e) => handleLangChange(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-400"
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>{l.charAt(0).toUpperCase() + l.slice(1)}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="What does this example demonstrate?"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-400 resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Code *</label>
            <div className="rounded-lg overflow-hidden border border-slate-200" style={{ height: 260 }}>
              <Editor
                height="100%"
                language={language}
                value={code}
                theme="vs-dark"
                onChange={(v) => setCode(v ?? "")}
                options={{
                  minimap: { enabled: false }, fontSize: 13,
                  scrollBeyondLastLine: false, padding: { top: 8, bottom: 8 },
                  automaticLayout: true,
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 items-start">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Expected Output</label>
              <textarea
                value={expectedOutput}
                onChange={(e) => setExpected(e.target.value)}
                rows={3}
                placeholder="What should print when run correctly…"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-400 resize-none font-mono text-xs"
              />
            </div>
            <div className="pt-6">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isEditable}
                  onChange={(e) => setIsEditable(e.target.checked)}
                  className="w-4 h-4 rounded text-primary-600 border-slate-300 focus:ring-primary-400"
                />
                <span className="text-sm text-slate-700">Allow students to edit</span>
              </label>
              <p className="text-xs text-slate-400 mt-1 ml-6">If unchecked, code is read-only for students</p>
            </div>
          </div>

          <div className="flex gap-3 justify-end pt-2 border-t border-slate-100">
            <button type="button" onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors">
              Cancel
            </button>
            <button type="submit"
              className="px-4 py-2 rounded-lg text-sm font-medium bg-primary-600 theme-fixed text-white hover:bg-primary-700 transition-colors">
              Add Example
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
