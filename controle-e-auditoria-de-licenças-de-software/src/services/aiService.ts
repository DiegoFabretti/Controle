import { ExactClassification, ConfidenceLevel, SuggestedAction } from '../types';

export interface AiAnalysisResult {
  rawName: string;
  normalizedName: string;
  vendor: string;
  category: string;
  classification: ExactClassification;
  confidence: ConfidenceLevel;
  reason: string;
  observation: string;
  suggestedAction: SuggestedAction;
  sourceRef?: string;
}

export async function analyzeWithGemini(
  softwareList: Array<{ rawName: string; vendor?: string; version?: string }>
): Promise<AiAnalysisResult[]> {
  const response = await fetch('/api/analyze-software-ai', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ softwareList }),
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || `Erro ${response.status} ao consultar serviço de IA.`);
  }

  const data = await response.json();
  return data.results || [];
}

