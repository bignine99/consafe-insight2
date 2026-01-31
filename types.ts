
export enum RiskLevel {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL'
}

export interface ChecklistItem {
  id: number;
  text: string;
  category: string;
}

export interface FireHazard {
  object: string;
  description: string;
  riskLevel: string; // '낮음', '보통', '높음', '매우 위험' 등
  box_2d: [number, number, number, number]; // [ymin, xmin, ymax, xmax] (0-1000 scale)
  suggestion: string;
  legal_basis: string; // 각 객체별 법적 근거
}

export interface AnalysisResult {
  summary: string;
  overallGrade: 'A' | 'B' | 'C' | 'D' | 'E'; 
  reportMarkdown: string;
  hazards: FireHazard[];
  checklist: ChecklistItem[]; // 이미지 분석 기반 동적 체크리스트
}
