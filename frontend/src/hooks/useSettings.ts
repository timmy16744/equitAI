import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

interface Setting {
  value: unknown
  value_type: string
  description: string
  is_sensitive: boolean
  updated_at: string | null
}

interface SettingsResponse {
  settings: Record<string, Record<string, Setting>>
}

interface CategoryResponse {
  category: string
  settings: Record<string, Setting>
}

const API_BASE = '/api/settings'

async function fetchSettings(category?: string): Promise<SettingsResponse | CategoryResponse> {
  const url = category ? `${API_BASE}/${category}` : API_BASE
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error('Failed to fetch settings')
  }
  return response.json()
}

async function updateSetting(
  category: string,
  key: string,
  value: unknown,
  value_type?: string
): Promise<void> {
  const response = await fetch(`${API_BASE}/${category}/${key}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ value, value_type }),
  })
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.detail || 'Failed to update setting')
  }
}

async function resetSettings(category?: string): Promise<{ count: number }> {
  const url = category
    ? `${API_BASE}/reset?category=${category}&confirm=true`
    : `${API_BASE}/reset?confirm=true`
  const response = await fetch(url, { method: 'POST' })
  if (!response.ok) {
    throw new Error('Failed to reset settings')
  }
  return response.json()
}

export function useSettings(category?: string) {
  return useQuery({
    queryKey: ['settings', category],
    queryFn: () => fetchSettings(category),
    staleTime: 60000,
  })
}

export function useUpdateSetting() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      category,
      key,
      value,
      value_type,
    }: {
      category: string
      key: string
      value: unknown
      value_type?: string
    }) => updateSetting(category, key, value, value_type),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['settings'] })
      toast.success(`Updated ${variables.key}`)
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })
}

export function useResetSettings() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (category?: string) => resetSettings(category),
    onSuccess: (data, _category) => {
      queryClient.invalidateQueries({ queryKey: ['settings'] })
      toast.success(`Reset ${data.count} settings to defaults`)
    },
    onError: (error: Error) => {
      toast.error(error.message)
    },
  })
}
