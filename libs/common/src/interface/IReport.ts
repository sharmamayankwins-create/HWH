export interface ResponseItem {
  respondentType: string;
  highScore: number;
  lowScore: number;
  averageScore: number;
  responses: { respondentName: string; score: number }[];
}

export interface QuestionItem {
  questionText: string;
  questionId?: string;
  dimensionId?: string;
  categoryId?: string;
  dimensionName?: string;
  dimensionSortOrder?: number;
  respondentTypes: ResponseItem[];
  isLeadershipDimension?: boolean;
}
