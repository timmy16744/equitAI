import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import { useSettings, useUpdateSetting, useResetSettings } from '../hooks/useSettings'
import { useLLMProviders, useLLMModels, getModelsForProvider, LLMModel } from '../hooks/useLLMModels'
import { staggerContainerVariants, slideUpVariants } from '../lib/motion'

const CATEGORIES = [
  { id: 'api_config', name: 'API Configuration', icon: KeyIcon, description: 'API keys and external service settings' },
  { id: 'agent_config', name: 'Agent Configuration', icon: AgentIcon, description: 'Enable/disable agents and set parameters' },
  { id: 'risk_management', name: 'Risk Management', icon: ShieldIcon, description: 'Position limits and risk thresholds' },
  { id: 'scheduling', name: 'Scheduling', icon: ClockIcon, description: 'Analysis timing and automation' },
  { id: 'performance', name: 'Performance & Cost', icon: ChartIcon, description: 'Token budgets and cost controls' },
  { id: 'ui_preferences', name: 'UI Preferences', icon: PaletteIcon, description: 'Display and interface options' },
  { id: 'system', name: 'System', icon: CogIcon, description: 'Logging and infrastructure' },
]

// Icons
function KeyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
    </svg>
  )
}

function AgentIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  )
}

function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
  )
}

function ClockIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </svg>
  )
}

function ChartIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  )
}

function PaletteIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
    </svg>
  )
}

function CogIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

interface SettingValue {
  value: unknown
  value_type: string
  description: string
  is_sensitive: boolean
  updated_at: string | null
}

interface LLMProviderOption {
  id: string
  name: string
}

const PROVIDERS: LLMProviderOption[] = [
  { id: 'anthropic', name: 'Anthropic (Claude)' },
  { id: 'openai', name: 'OpenAI (GPT)' },
  { id: 'google', name: 'Google (Gemini)' },
]

function SettingInput({
  settingKey,
  setting,
  onSave,
  allSettings,
  models,
}: {
  settingKey: string
  setting: SettingValue
  onSave: (value: unknown) => void
  allSettings?: Record<string, SettingValue>
  models?: Record<string, LLMModel[]>
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [localValue, setLocalValue] = useState(String(setting.value ?? ''))

  // Check if this is a provider or model setting
  const isProviderSetting = settingKey.endsWith('_provider') || settingKey === 'default_llm_provider'
  const isModelSetting = settingKey.endsWith('_model') || settingKey === 'default_llm_model'

  // Get the current provider for model dropdowns
  const currentProvider = useMemo(() => {
    if (!isModelSetting || !allSettings) return 'anthropic'

    // For agent model settings, look for the corresponding provider setting
    const agentPrefix = settingKey.replace('_model', '')
    const providerKey = `${agentPrefix}_provider`

    if (allSettings[providerKey]) {
      return String(allSettings[providerKey].value || 'anthropic')
    }

    // For default_llm_model, look for default_llm_provider
    if (settingKey === 'default_llm_model' && allSettings['default_llm_provider']) {
      return String(allSettings['default_llm_provider'].value || 'anthropic')
    }

    return 'anthropic'
  }, [settingKey, isModelSetting, allSettings])

  // Get available models for the current provider
  const availableModels = useMemo(() => {
    if (!models || !isModelSetting) return []
    return getModelsForProvider(models, currentProvider)
  }, [models, currentProvider, isModelSetting])

  const handleSave = () => {
    let parsedValue: unknown = localValue

    if (setting.value_type === 'integer') {
      parsedValue = parseInt(localValue, 10)
      if (isNaN(parsedValue as number)) {
        toast.error('Invalid integer value')
        return
      }
    } else if (setting.value_type === 'float') {
      parsedValue = parseFloat(localValue)
      if (isNaN(parsedValue as number)) {
        toast.error('Invalid float value')
        return
      }
    } else if (setting.value_type === 'boolean') {
      parsedValue = localValue.toLowerCase() === 'true'
    }

    onSave(parsedValue)
    setIsEditing(false)
  }

  const displayValue = setting.is_sensitive && !isEditing
    ? '••••••••••••'
    : String(setting.value ?? '')

  // Get display name for model
  const getModelDisplayName = (modelId: string) => {
    if (!models) return modelId
    for (const providerModels of Object.values(models)) {
      const model = providerModels.find(m => m.model_id === modelId)
      if (model) return model.display_name
    }
    return modelId
  }

  const typeColors: Record<string, string> = {
    string: 'text-neutral-signal',
    integer: 'text-agent-macro',
    float: 'text-agent-macro',
    boolean: 'text-bull',
    json: 'text-agent-sentiment',
  }

  // Render provider dropdown
  const renderProviderDropdown = () => (
    <select
      value={localValue}
      onChange={(e) => setLocalValue(e.target.value)}
      className="input w-48 text-sm"
      autoFocus
    >
      {PROVIDERS.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </select>
  )

  // Render model dropdown
  const renderModelDropdown = () => (
    <select
      value={localValue}
      onChange={(e) => setLocalValue(e.target.value)}
      className="input w-64 text-sm"
      autoFocus
    >
      {availableModels.length > 0 ? (
        availableModels.map((m) => (
          <option key={m.model_id} value={m.model_id}>
            {m.display_name} (${m.cost_per_1k_input.toFixed(4)}/1k in)
          </option>
        ))
      ) : (
        <option value={localValue}>{localValue}</option>
      )}
    </select>
  )

  // Render the appropriate input type
  const renderInput = () => {
    if (isProviderSetting) {
      return renderProviderDropdown()
    }
    if (isModelSetting) {
      return renderModelDropdown()
    }
    if (setting.value_type === 'boolean') {
      return (
        <select
          value={localValue}
          onChange={(e) => setLocalValue(e.target.value)}
          className="input w-28 text-sm"
          autoFocus
        >
          <option value="true">true</option>
          <option value="false">false</option>
        </select>
      )
    }
    return (
      <input
        type={setting.is_sensitive ? 'password' : 'text'}
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        className="input w-48 font-mono text-sm"
        autoFocus
      />
    )
  }

  // Get display value with model name if applicable
  const getDisplayValue = () => {
    if (isModelSetting && models) {
      return getModelDisplayName(String(setting.value ?? ''))
    }
    if (isProviderSetting) {
      const provider = PROVIDERS.find(p => p.id === setting.value)
      return provider?.name || setting.value
    }
    return displayValue
  }

  return (
    <motion.div
      layout
      className="group p-4 rounded-lg bg-white border-2 border-ink hover:shadow-brutal-sm transition-all"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-sm text-ink">{settingKey}</span>
            <span className={`text-2xs ${typeColors[setting.value_type] || 'text-slate'}`}>
              {isProviderSetting ? 'provider' : isModelSetting ? 'model' : setting.value_type}
            </span>
            {setting.is_sensitive && (
              <span className="signal signal-bearish text-2xs">
                sensitive
              </span>
            )}
          </div>
          <p className="text-xs text-slate">{setting.description}</p>
        </div>

        <div className="flex items-center gap-3">
          <AnimatePresence mode="wait">
            {isEditing ? (
              <motion.div
                key="editing"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                className="flex items-center gap-2"
              >
                {renderInput()}
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleSave}
                  className="btn btn-primary py-2 px-3"
                >
                  Save
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    setLocalValue(String(setting.value ?? ''))
                    setIsEditing(false)
                  }}
                  className="btn btn-ghost py-2 px-3"
                >
                  Cancel
                </motion.button>
              </motion.div>
            ) : (
              <motion.div
                key="display"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="flex items-center gap-3"
              >
                <span className="font-mono text-sm bg-white border-2 border-ink px-3 py-1.5 rounded min-w-[100px] text-right text-ink">
                  {getDisplayValue() || <span className="text-slate italic">empty</span>}
                </span>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setIsEditing(true)}
                  className="btn btn-secondary py-2 px-3 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  Edit
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  )
}


export default function Settings() {
  const [activeCategory, setActiveCategory] = useState('api_config')
  const { data, isLoading, refetch } = useSettings(activeCategory)
  const updateSetting = useUpdateSetting()
  const resetSettings = useResetSettings()
  const { data: modelsData } = useLLMModels()

  const settings = data && 'settings' in data
    ? (data as { category: string; settings: Record<string, SettingValue> }).settings
    : {}

  const models = modelsData?.models

  const activeCat = CATEGORIES.find((c) => c.id === activeCategory)

  const handleReset = () => {
    if (confirm(`Reset all ${activeCat?.name} settings to defaults?`)) {
      resetSettings.mutate(activeCategory)
      toast.success('Settings reset to defaults')
    }
  }

  const handleExport = async () => {
    try {
      const res = await fetch('/api/settings/export')
      const data = await res.json()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'equities-ai-settings.json'
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Settings exported')
    } catch {
      toast.error('Failed to export settings')
    }
  }

  return (
    <div className="flex gap-6 h-[calc(100vh-180px)]">
      {/* Category Sidebar */}
      <div className="w-64 shrink-0 space-y-4">
        <div className="card p-2">
          {CATEGORIES.map((cat) => {
            const isActive = activeCategory === cat.id
            return (
              <motion.button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`
                  w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left
                  transition-all duration-200
                  ${isActive
                    ? 'bg-ink text-white'
                    : 'text-slate hover:text-ink hover:bg-ash/50'
                  }
                `}
                whileHover={{ x: 2 }}
                whileTap={{ scale: 0.98 }}
              >
                <cat.icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate'}`} />
                <span className="text-sm font-medium">{cat.name}</span>
              </motion.button>
            )
          })}
        </div>

        {/* Actions */}
        <div className="card p-4 space-y-3">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleExport}
            className="btn btn-secondary w-full"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
            </svg>
            Export All Settings
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleReset}
            className="btn btn-ghost w-full text-bear hover:bg-bear/10"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Reset Category
          </motion.button>
        </div>

        {/* Help */}
        <div className="p-4 rounded-lg bg-white border-2 border-ink">
          <h4 className="text-xs font-medium text-ink mb-2">Tips</h4>
          <ul className="text-2xs text-slate space-y-1.5">
            <li className="flex items-start gap-2">
              <span className="text-ink">-</span>
              Changes apply immediately
            </li>
            <li className="flex items-start gap-2">
              <span className="text-ink">-</span>
              Sensitive values are masked
            </li>
            <li className="flex items-start gap-2">
              <span className="text-ink">-</span>
              Export for backups
            </li>
          </ul>
        </div>
      </div>

      {/* Settings Panel */}
      <div className="flex-1 card p-6 overflow-auto">
        <div className="flex items-start justify-between mb-6">
          <div>
            <div className="flex items-center gap-3 mb-1">
              {activeCat && <activeCat.icon className="w-5 h-5 text-ink" />}
              <h2 className="text-h2">{activeCat?.name}</h2>
            </div>
            <p className="text-sm text-slate">{activeCat?.description}</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => refetch()}
            className="btn btn-ghost"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </motion.button>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="p-4 rounded-lg bg-white border-2 border-ink">
                <div className="skeleton h-4 w-40 mb-2" />
                <div className="skeleton h-3 w-64" />
              </div>
            ))}
          </div>
        ) : Object.keys(settings).length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 rounded-2xl bg-ash border-2 border-ink flex items-center justify-center mx-auto mb-4">
              {activeCat && <activeCat.icon className="w-8 h-8 text-slate" />}
            </div>
            <h3 className="text-lg font-medium text-ink mb-2">No Settings Found</h3>
            <p className="text-sm text-slate">
              No settings configured for this category yet.
            </p>
          </div>
        ) : (
          <motion.div
            variants={staggerContainerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-2"
          >
            {Object.entries(settings).map(([key, setting]) => (
              <motion.div key={key} variants={slideUpVariants}>
                <SettingInput
                  settingKey={key}
                  setting={setting as SettingValue}
                  allSettings={settings}
                  models={models}
                  onSave={(value) =>
                    updateSetting.mutate({
                      category: activeCategory,
                      key,
                      value,
                      value_type: (setting as SettingValue).value_type,
                    })
                  }
                />
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </div>
  )
}
