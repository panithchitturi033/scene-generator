export interface ProductAnalysis {
  category: 'Adult Fashion' | 'Kidswear' | 'Home' | 'Other';
  item: string;
  color: string;
  audience: string;
}

export interface CreativeBrief {
  detailedPrompt: string;
}

export interface GeneratedImage {
  imageUrl: string;
  promptUsed: string;
}

export interface WorkflowState {
  step: 'idle' | 'analyzing' | 'briefing' | 'generating' | 'complete' | 'error';
  productImage: File | null;
  analysisResult: ProductAnalysis | null;
  creativeBrief: CreativeBrief | null;
  finalImage: GeneratedImage | null;
  errorMessage: string | null;
}
