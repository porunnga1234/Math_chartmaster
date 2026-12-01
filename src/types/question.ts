export type SubjectId = 'math2' | 'mathB' | 'mathC';
export type ExampleCategory = 'basic' | 'important' | 'exercise';

export type TrapType =
  | 'common_mistake'
  | 'missing_condition'
  | 'calculation_swamp'
  | 'wrong_formula';

export interface SubjectMeta {
  id: SubjectId;
  label: string;
  shortLabel: string;
  accentVar: string;
  description: string;
}

export interface UnitCatalogEntry {
  unitId: string;
  subjectId: SubjectId;
  chapterNumber: number;
  chapterTitle: string;
  sectionNumber: number;
  sectionTitle: string;
  file: string | null;
  plannedQuestionCount: number;
  exampleRange: string;
  available: boolean;
  note?: string;
}

export interface CatalogManifest {
  version: string;
  updatedAt: string;
  subjects: SubjectMeta[];
  units: UnitCatalogEntry[];
}

export interface UnitDataset {
  unitId: string;
  subjectId: SubjectId;
  chapterNumber: number;
  chapterTitle: string;
  sectionNumber: number;
  sectionTitle: string;
  questions: QuestionItem[];
}

export interface QuestionItem {
  id: string;
  unitId?: string;
  subjectId?: SubjectId;
  sectionTitle?: string;
  exampleNumber: number;
  category: ExampleCategory;
  title: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  sourcePages: {
    bookPages: number[];
    pdfPages: number[];
  };
  problemStatement: string;
  problemSupplement?: {
    markdownTable?: string;
    svgDiagram?: string;
  };
  focusPrompt: string;
  choices: [ChoiceItem, ChoiceItem, ChoiceItem, ChoiceItem];
  approachCore: {
    originalChart?: string | null;
    chartSummary: string;
    triggerSignals: string[];
    pointerDetail: string;
  };
  practiceSolution: {
    finalAnswer: string;
    solutionSteps: string[];
    scoringCheckpoints: string[];
    reviewNotes?: string;
  };
  alternativeApproaches: AlternativeApproach[];
  tags: string[];
}

export interface ChoiceItem {
  id: 'a' | 'b' | 'c' | 'd';
  text: string;
  isCorrect: boolean;
  trapType?: TrapType;
  feedback: string;
}

export interface AlternativeApproach {
  id: string;
  title: string;
  firstStep: string;
  fullSteps?: string[];
  explanation: string;
}
