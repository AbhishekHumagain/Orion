export type ContentType =
  | "lesson"
  | "quiz"
  | "playground"
  | "srs-builder"
  | "uml-editor"
  | "wbs-planner"
  | "reading";

export type ContentTopic =
  | "oop-basics"
  | "oop-inheritance"
  | "oop-polymorphism"
  | "oop-encapsulation"
  | "oop-abstraction"
  | "sdm"
  | "srs"
  | "uml"
  | "wbs"
  | "testing"
  | "version-control"
  | "general";

export interface Content {
  id: string;
  title: string;
  description: string;
  type: ContentType;
  topic: ContentTopic;
  weekNumber?: number;
  estimatedMinutes: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LessonContent extends Content {
  type: "lesson";
  body: string; // Markdown
  codeExamples?: CodeExample[];
}

export interface QuizContent extends Content {
  type: "quiz";
  questions: QuizQuestion[];
  passingScore: number;
}

export interface QuizQuestion {
  id: string;
  text: string;
  options: QuizOption[];
  explanation?: string;
}

export interface QuizOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface CodeExample {
  id: string;
  language: "java" | "python" | "javascript" | "csharp";
  title: string;
  description?: string;
  starterCode: string;
  solutionCode?: string;
}

export interface StudentProgress {
  contentId: string;
  userId: string;
  isCompleted: boolean;
  score?: number;
  completedAt?: string;
  attempts: number;
}
