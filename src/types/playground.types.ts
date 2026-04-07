export type PlaygroundLanguage = "java" | "python" | "javascript" | "csharp";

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
