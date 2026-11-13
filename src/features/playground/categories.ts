import type { PlaygroundCategory } from "@/types";

/**
 * Every subject area under Programming Concepts, in menu order.
 * The router, the sidebar and the lesson pages all read from this one list,
 * so adding a subject means adding a single entry here (plus its lessons in the
 * backend seed).
 */
export interface CategoryDefinition {
  category:    PlaygroundCategory;
  /** Route path — also the sidebar link. */
  path:        string;
  /** Short label in the menu. */
  label:       string;
  /** Page heading. */
  title:       string;
  description: string;
}

export const PLAYGROUND_CATEGORIES: CategoryDefinition[] = [
  {
    category: "OOP",
    path: "/playground/oop",
    label: "OOP",
    title: "OOP — Object-Oriented Programming",
    description: "Learn the four pillars of OOP through interactive Python examples. Edit and run the code to see how each concept works in practice.",
  },
  {
    category: "SOLID",
    path: "/playground/solid",
    label: "SOLID Principles",
    title: "SOLID Principles",
    description: "Five design principles that keep classes focused, extensible and easy to change.",
  },
  {
    category: "DesignPatterns",
    path: "/playground/design-patterns",
    label: "Design Patterns",
    title: "Design Patterns",
    description: "Proven solutions to problems that come up again and again in object-oriented design.",
  },
  {
    category: "CleanCode",
    path: "/playground/clean-code",
    label: "Clean Code",
    title: "Clean Code",
    description: "Naming, functions, comments and error handling — the habits from Robert C. Martin's Clean Code that make software readable.",
  },
  {
    category: "AcidPrinciples",
    path: "/playground/acid",
    label: "ACID Principles",
    title: "ACID — Database Transactions",
    description: "Atomicity, Consistency, Isolation and Durability: the guarantees that keep data correct when things go wrong.",
  },
  {
    category: "CapTheorem",
    path: "/playground/cap-theorem",
    label: "CAP Theorem",
    title: "CAP Theorem",
    description: "Consistency, Availability and Partition tolerance — why a distributed system can't promise all three at once.",
  },
  {
    category: "EngineeringPractices",
    path: "/playground/practices",
    label: "Engineering Practices",
    title: "Software Engineering Practices",
    description: "TDD, BDD, DDD and EDD — practices that shape how teams drive design and development.",
  },
  {
    category: "SoftwareArchitecture",
    path: "/playground/architecture",
    label: "Software Architecture",
    title: "Software Architecture",
    description: "Monolith, microservices, layered, event-driven and domain-centric styles, and the trade-offs between them.",
  },
  {
    category: "GameTheory",
    path: "/playground/game-theory",
    label: "Game Theory",
    title: "Game Theory",
    description: "Payoffs, equilibria and cooperation — reasoning about decisions when the outcome depends on others.",
  },
  {
    category: "SoftwareTesting",
    path: "/playground/testing",
    label: "Software Testing",
    title: "Software Testing",
    description: "Unit, integration, system and acceptance testing — what each level proves and where it stops.",
  },
  {
    category: "SoftwareMethodologies",
    path: "/playground/methodologies",
    label: "Methodologies",
    title: "Software Methodologies",
    description: "How teams organise work, from sequential models through agile frameworks to lean and DevOps.",
  },
];

export const categoryByPath = (path: string): CategoryDefinition | undefined =>
  PLAYGROUND_CATEGORIES.find((c) => c.path === path);

export const categoryLabel = (category: PlaygroundCategory): string =>
  PLAYGROUND_CATEGORIES.find((c) => c.category === category)?.label ?? category;

export const categoryByKey = (category: PlaygroundCategory): CategoryDefinition | undefined =>
  PLAYGROUND_CATEGORIES.find((c) => c.category === category);

/** Link that opens one lesson at its first step. Falls back to the index for an unknown subject. */
export const lessonPath = (category: PlaygroundCategory, lessonId: string): string => {
  const base = categoryByKey(category)?.path;
  return base ? `${base}?lesson=${lessonId}&step=Concept` : "/playground";
};
