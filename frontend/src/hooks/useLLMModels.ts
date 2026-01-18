import { useQuery } from '@tanstack/react-query'

interface LLMModel {
  model_id: string
  display_name: string
  max_tokens: number
  supports_vision: boolean
  cost_per_1k_input: number
  cost_per_1k_output: number
}

interface LLMProvider {
  id: string
  name: string
  description: string
  api_key_setting: string
}

interface ProvidersResponse {
  providers: LLMProvider[]
}

interface ModelsResponse {
  models: Record<string, LLMModel[]>
}

const API_BASE = '/api/settings'

async function fetchProviders(): Promise<ProvidersResponse> {
  const response = await fetch(`${API_BASE}/llm/providers`)
  if (!response.ok) {
    throw new Error('Failed to fetch LLM providers')
  }
  return response.json()
}

async function fetchModels(): Promise<ModelsResponse> {
  const response = await fetch(`${API_BASE}/llm/models`)
  if (!response.ok) {
    throw new Error('Failed to fetch LLM models')
  }
  return response.json()
}

export function useLLMProviders() {
  return useQuery({
    queryKey: ['llm-providers'],
    queryFn: fetchProviders,
    staleTime: 300000, // 5 minutes
  })
}

export function useLLMModels() {
  return useQuery({
    queryKey: ['llm-models'],
    queryFn: fetchModels,
    staleTime: 300000, // 5 minutes
  })
}

export function getModelsForProvider(
  models: Record<string, LLMModel[]> | undefined,
  provider: string
): LLMModel[] {
  if (!models) return []
  return models[provider] || []
}

export type { LLMModel, LLMProvider }
