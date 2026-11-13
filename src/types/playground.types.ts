export type PlaygroundLanguage = "java" | "python" | "javascript" | "csharp";

export type PlaygroundCategory =
  | "OOP"
  | "SOLID"
  | "DesignPatterns"
  | "CleanCode"
  | "AcidPrinciples"
  | "CapTheorem"
  | "EngineeringPractices"
  | "SoftwareArchitecture"
  | "GameTheory"
  | "SoftwareTesting"
  | "SoftwareMethodologies";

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
  title:             string;
  description:       string;
  category:          PlaygroundCategory;
  orderIndex?:       number;
  isPublished?:      boolean;
  difficulty?:       string;
  estimatedMinutes?: number;
  groupName?:        string | null;
}

/** PUT /api-bo/playground/lessons/{id} */
export interface UpdateLessonRequest {
  title:            string;
  description:      string;
  difficulty:       string;
  estimatedMinutes: number;
  orderIndex:       number;
  groupName?:       string | null;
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

/** The five learning steps every lesson walks a student through. */
export type LessonStep = "Concept" | "Visualize" | "Walkthrough" | "TryIt" | "Quiz";

export const LESSON_STEPS: { key: LessonStep; label: string; hint: string }[] = [
  { key: "Concept",     label: "Concept",     hint: "Definition & terms" },
  { key: "Visualize",   label: "Visualize",   hint: "Diagrams & video" },
  { key: "Walkthrough", label: "Walkthrough", hint: "Step-by-step code" },
  { key: "TryIt",       label: "Try It",      hint: "Your own sandbox" },
  { key: "Quiz",        label: "Quiz",        hint: "Check understanding" },
];

export interface PlaygroundLesson {
  id: string;
  title: string;
  description: string;
  category: PlaygroundCategory;
  categoryName?: string;
  orderIndex: number;
  exampleCount: number;
  difficulty: string;
  estimatedMinutes: number;
  isPublished: boolean;
  /** Optional heading this lesson sits under in the menu. */
  groupName?: string | null;
}

/** One guided step of a code example walkthrough. */
export interface WalkthroughStep {
  line:        number;
  title?:      string;
  explanation: string;
  predict?:    string;
  answer?:     string;
  /** Everything printed so far at this step. */
  output?:     string;
  variables?:  { name: string; value: string }[];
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
  walkthroughSteps: WalkthroughStep[];
}

// ─── Content blocks (Concept / Visualize) ─────────────────────────────────────

export type ContentBlockType =
  | "Definition" | "RichText" | "Table" | "Image"
  | "Video" | "Diagram" | "Callout" | "KeyPoints";

export interface ContentBlockDataMap {
  Definition: { term: string; text: string };
  RichText:   { markdown: string };
  Table:      { headers: string[]; rows: string[][] };
  Image:      { url: string; caption?: string; alt?: string };
  Video:      { url: string; caption?: string };
  Diagram:    { plantUml: string; caption?: string };
  Callout:    { variant: "tip" | "warning" | "info"; text: string };
  KeyPoints:  { items: string[] };
}

export interface ContentBlock<T extends ContentBlockType = ContentBlockType> {
  id:         string;
  lessonId:   string;
  step:       LessonStep;
  blockType:  T;
  title?:     string | null;
  data:       ContentBlockDataMap[T];
  orderIndex: number;
}

// ─── Try It challenges ────────────────────────────────────────────────────────

export interface ChallengeTestCase {
  name:           string;
  /** Appended after the student's code; its stdout is compared with expectedOutput. */
  code:           string;
  expectedOutput: string;
}

export interface PlaygroundChallenge {
  id:           string;
  lessonId:     string;
  title:        string;
  instructions: string;
  difficulty:   string;
  language:     string;
  starterCode:  string;
  /** Only returned to teachers. */
  solutionCode?: string | null;
  hints:        string[];
  testCases:    ChallengeTestCase[];
  orderIndex:   number;
}

export interface TestCaseResult {
  name:           string;
  passed:         boolean;
  expectedOutput: string;
  actualOutput:   string;
  error:          string | null;
}

export interface ChallengeRunResult {
  allPassed: boolean;
  passed:    number;
  total:     number;
  results:   TestCaseResult[];
}

// ─── Quiz ─────────────────────────────────────────────────────────────────────

export interface PlaygroundQuizQuestion {
  id:          string;
  lessonId:    string;
  question:    string;
  codeSnippet?: string | null;
  options:     string[];
  /** Only returned to teachers. */
  correctOptionIndex?: number | null;
  /** Only returned to teachers. */
  explanation?: string | null;
  orderIndex:  number;
}

export interface QuizAnswerResult {
  questionId:         string;
  isCorrect:          boolean;
  correctOptionIndex: number;
  explanation:        string;
}

/** GET /api/playground/progress — the signed-in user's progress for one lesson. */
export interface LessonProgressResponse {
  lessonId:         string;
  visitedSteps:     LessonStep[];
  quizAnswers:      (QuizAnswerResult & { selected: number })[];
  challengesPassed: string[];
  quizDone:         boolean;
  isComplete:       boolean;
}

/** GET /api-bo/playground/analytics — student progress, staff excluded. */
export interface PlaygroundAnalytics {
  /** Students who have opened at least one lesson. */
  learners:         number;
  lessonsStarted:   number;
  lessonsCompleted: number;
  quizAnswers:      number;
  quizCorrect:      number;
  lessons:          LessonAnalytics[];
}

export interface LessonAnalytics {
  lessonId:    string;
  title:       string;
  category:    PlaygroundCategory;
  isPublished: boolean;
  started:     number;
  completed:   number;
  quizAnswers: number;
  quizCorrect: number;
}

export interface PlaygroundLessonDetail extends PlaygroundLesson {
  codeExamples:  PlaygroundCodeExample[];
  contentBlocks: ContentBlock[];
  challenges:    PlaygroundChallenge[];
  quizQuestions: PlaygroundQuizQuestion[];
}

// ─── Teacher authoring requests ───────────────────────────────────────────────

export interface ContentBlockRequest {
  step:       LessonStep;
  blockType:  ContentBlockType;
  title?:     string | null;
  data:       ContentBlockDataMap[ContentBlockType];
  orderIndex: number;
}

export interface ChallengeRequest {
  title:        string;
  instructions: string;
  difficulty:   string;
  starterCode:  string;
  solutionCode: string;
  hints:        string[];
  testCases:    ChallengeTestCase[];
  orderIndex:   number;
}

export interface QuizQuestionRequest {
  question:           string;
  codeSnippet?:       string | null;
  options:            string[];
  correctOptionIndex: number;
  explanation:        string;
  orderIndex:         number;
}
