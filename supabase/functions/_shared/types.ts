// Tipos compartilhados para o sistema de chat

export interface ChatRequest {
  message?: string;
  session_id?: string;
  user_id: string;
  history?: Array<{ role: string; content: string }>;
  analysis_type?: 'quick_analysis';
  load_history_only?: boolean;
}

export interface ChatResponse {
  resposta: string;
  actions_taken?: Array<{
    type: string;
    description: string;
    data: any;
    success: boolean;
  }>;
  special_actions?: Array<{
    type: string;
    label: string;
    description: string;
    data: any;
  }>;
  context_used: {
    short_term_memory: boolean;
    long_term_search: boolean;
    essay_history: boolean;
    study_plan: boolean;
    rag_search: boolean;
  };
  suggested_actions?: string[];
}

export interface IntentionResult {
  type: 'question' | 'essay_submission' | 'study_request' | 'general';
  confidence: number;
  metadata?: any;
}

export interface HolisticContext {
  shortTermSummary?: string;
  longTermResults: Array<any>;
  essayHistory: Array<any>;
  studyPlan: any;
  studentProfile: any;
  ragResults: Array<any>;
}

export interface ContextNeeds {
  essays: boolean;
  studyPlan: boolean;
  rag: boolean;
  profile: boolean;
}

export interface EssayDetectionResult {
  isEssay: boolean;
  confidence: number;
  wordCount: number;
  metadata: {
    hasStructure: boolean;
    hasConnectives: boolean;
    hasArgumentativeStructure: boolean;
  };
}