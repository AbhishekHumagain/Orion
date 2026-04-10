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
  success:  boolean;
  output:   string;
  error:    string | null;
  exitCode: number;
  language: string;
  version:  string;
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

// ─── Teacher CRUD request types (backed by /api-bo/playground/*) ──────────────

/** POST /api-bo/playground/lessons */
export interface CreateLessonRequest {
  title:        string;
  description:  string;
  category:     PlaygroundCategory;
  orderIndex?:  number;
  isPublished?: boolean;
}

/** POST /api-bo/playground/examples  (lessonId goes in the body) */
export interface CreateExampleRequest {
  lessonId:        string;
  title:           string;
  description:     string;
  code:            string;
  language:        string;
  expectedOutput?: string;
  orderIndex?:     number;
  isEditable?:     boolean;
}

/** PUT /api-bo/playground/examples/{id}  — full update */
export interface UpdateExampleRequest {
  title?:          string;
  description?:    string;
  code?:           string;
  expectedOutput?: string;
  orderIndex?:     number;
  isEditable?:     boolean;
}

/** PATCH /api-bo/playground/examples/{id}/save
 *  Only send the code — the API executes it automatically and stores stdout as ExpectedOutput.
 *  Returns 200 with the saved code + captured output.
 */
export interface SaveExampleRequest {
  code: string;
}

export interface SaveExampleResponse {
  code:           string;
  expectedOutput: string;   // the captured stdout stored by the backend
  output?:        string;   // may also be returned as "output"
}

// ─── Lesson types (from /api/playground/lessons) ──────────────────────────────

export interface PlaygroundLesson {
  id: string;
  title: string;
  description: string;
  category: PlaygroundCategory;
  categoryName?: string;
  orderIndex: number;
  exampleCount: number;
  // optional fields that may or may not be present
  difficulty?: string;
  isActive?: boolean;
}

export interface PlaygroundCodeExample {
  id: string;
  lessonId: string;
  title: string;
  description: string;
  code: string;
  language: string;
  expectedOutput?: string;
  orderIndex: number;
  isEditable: boolean;
}

export interface PlaygroundLessonDetail extends PlaygroundLesson {
  // API may return either field name
  codeExamples?: PlaygroundCodeExample[];
  examples?:     PlaygroundCodeExample[];
}
