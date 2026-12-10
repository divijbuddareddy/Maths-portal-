export type MarksType = 1 | 2 | 3 | 4 | 5 | 6;

export interface FormulaItem {
  title: string;
  formula: string;
  explanation?: string;
  examTip?: string;
}

export interface FormulaSection {
  heading: string;
  items: FormulaItem[];
}

export interface FlowchartNode {
  id: string;
  label: string;
  sublabel?: string;
  type: 'start' | 'decision' | 'method' | 'formula' | 'warning';
  row: number;
  col: number; // 0 to 2 or 3
}

export interface FlowchartEdge {
  from: string;
  to: string;
  label?: string;
}

export interface RevisionFlowchart {
  title: string;
  subtitle: string;
  columns: number;
  nodes: FlowchartNode[];
  edges: FlowchartEdge[];
  quickChecklist: string[];
}

export interface SolutionStep {
  title: string;
  content: string;
}

export interface QuestionItem {
  id: string;
  label: string;
  kind: 'example' | 'exercise';
  exerciseName?: string;
  marks: MarksType;
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Board Important';
  question: string;
  formulaUsed: string;
  steps: SolutionStep[];
  finalAnswer: string;
}

export interface ExerciseGroup {
  exerciseName: string;
  description: string;
  questions: QuestionItem[];
}

export interface ChapterData {
  id: string;
  number: number;
  part: 'Part I' | 'Part II';
  title: string;
  subtitle: string;
  pucWeightage: string;
  examBlueprint: string[];
  lastMinutePoints: string[];
  formulaSheet: FormulaSection[];
  flowchart: RevisionFlowchart;
  examples: QuestionItem[];
  exercises: ExerciseGroup[];
}
