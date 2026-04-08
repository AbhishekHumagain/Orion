export type PlaygroundLanguage = "java" | "python" | "javascript" | "csharp";

export type PlaygroundCategory = "OOP" | "SOLID" | "DesignPatterns";

export interface PlaygroundSession {
  id: string;
  userId: string;
  language: PlaygroundLanguage;
  code: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExecuteCodeRequest {
  language: PlaygroundLanguage;
  code: string;
  stdin?: string;
}

export interface ExecuteCodeResponse {
  stdout: string;
  stderr: string;
  exitCode: number;
  executionTimeMs: number;
}

export interface SaveSnippetRequest {
  title: string;
  language: PlaygroundLanguage;
  code: string;
}

export interface CodeSnippet {
  id: string;
  userId: string;
  title: string;
  language: PlaygroundLanguage;
  code: string;
  createdAt: string;
}

// ─── Lesson types (from /api/playground/lessons) ──────────────────────────────

export interface PlaygroundLesson {
  id: string;
  title: string;
  description: string;
  category: PlaygroundCategory;
  difficulty: string;
  orderIndex: number;
  isActive: boolean;
  codeExamplesCount: number;
}

export interface PlaygroundCodeExample {
  id: string;
  lessonId: string;
  title: string;
  description: string;
  code: string;
  language: string;
  expectedOutput: string;
  orderIndex: number;
  isEditable: boolean;
}

export interface PlaygroundLessonDetail extends PlaygroundLesson {
  codeExamples: PlaygroundCodeExample[];
}
