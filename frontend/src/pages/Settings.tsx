import { useState } from 'react'
import { clsx } from 'clsx'
import { useForm } from 'react-hook-form'
import toast from 'react-hot-toast'
import { useSettings, useUpdateSetting, useResetSettings } from '../hooks/useSettings'

const CATEGORIES = [
  { id: 'api_config', name: 'API Configuration', icon: '🔑' },
  { id: 'agent_config', name: 'Agent Configuration', icon: '🤖' },
  { id: 'risk_management', name: 'Risk Management', icon: '⚠️' },
  { id: 'scheduling', name: 'Scheduling', icon: '⏰' },
  { id: 'performance', name: 'Performance & Cost', icon: '📊' },
  { id: 'ui_preferences', name: 'UI Preferences', icon: '🎨' },
  { id: 'system', name: 'System Configuration', icon: '⚙️' },
]

interface SettingValue {
  value: unknown
  value_type: string
  description: string
  is_sensitive: boolean
  updated_at: string | null
}

function SettingInput({
  category,
  settingKey,
  setting,
  onSave,
}: {
  category: string
  settingKey: string
  setting: SettingValue
  onSave: (value: unknown) => void
}) {
  const [isEditing, setIsEditing] = useState(false)
  const [localValue, setLocalValue] = useState(String(setting.value))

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
    : String(setting.value || '')

  return (
    <div className="flex items-center gap-4 py-3 border-b border-terminal-border">
      <div className="flex-1 min-w-0">
        <div className="font-mono text-sm mb-1">{settingKey}</div>
        <div className="text-xs text-terminal-muted truncate">
          {setting.description}
        </div>
      </div>
      <div className="flex items-center gap-2">
        {isEditing ? (
          <>
            {setting.value_type === 'boolean' ? (
              <select
                value={localValue}
                onChange={(e) => setLocalValue(e.target.value)}
                className="input w-32"
              >
                <option value="true">true</option>
                <option value="false">false</option>
              </select>
            ) : (
              <input
                type={setting.is_sensitive ? 'password' : 'text'}
                value={localValue}
                onChange={(e) => setLocalValue(e.target.value)}
                className="input w-48 font-mono"
                autoFocus
              />
            )}
            <button onClick={handleSave} className="btn btn-primary">
              Save
            </button>
            <button
              onClick={() => {
                setLocalValue(String(setting.value))
                setIsEditing(false)
              }}
              className="btn btn-secondary"
            >
              Cancel
            </button>
          </>
        ) : (
          <>
            <span className="font-mono text-sm bg-terminal-bg px-2 py-1 rounded min-w-[100px] text-right">
              {displayValue || <span className="text-terminal-muted">empty</span>}
            </span>
            <span className="text-2xs text-terminal-muted uppercase">
              {setting.value_type}
            </span>
            <button
              onClick={() => setIsEditing(true)}
              className="btn btn-secondary text-xs"
            >
              Edit
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export default function Settings() {
  const [activeCategory, setActiveCategory] = useState('api_config')
  const { data, isLoading, refetch } = useSettings(activeCategory)
  const updateSetting = useUpdateSetting()
  const resetSettings = useResetSettings()

  const settings = data && 'settings' in data
    ? (data as { category: string; settings: Record<string, SettingValue> }).settings
    : {}

  const handleReset = () => {
    if (confirm(`Reset all ${activeCategory} settings to defaults?`)) {
      resetSettings.mutate(activeCategory)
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
    <div className="flex gap-4 h-[calc(100vh-140px)]">
      {/* Category Sidebar */}
      <div className="w-56 shrink-0">
        <div className="card p-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={clsx(
                'w-full text-left px-3 py-2 text-sm rounded-sm transition-colors',
                activeCategory === cat.id
                  ? 'bg-accent-orange text-white'
                  : 'text-terminal-text hover:bg-terminal-border'
              )}
            >
              <span className="mr-2">{cat.icon}</span>
              {cat.name}
            </button>
          ))}
        </div>

        {/* Actions */}
        <div className="card p-3 mt-4 space-y-2">
          <button onClick={handleExport} className="btn btn-secondary w-full">
            Export Settings
          </button>
          <button
            onClick={handleReset}
            className="btn btn-secondary w-full text-accent-red"
          >
            Reset to Defaults
          </button>
        </div>
      </div>

      {/* Settings Panel */}
      <div className="flex-1 card p-4 overflow-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium">
            {CATEGORIES.find((c) => c.id === activeCategory)?.name}
          </h2>
          <button onClick={() => refetch()} className="btn btn-secondary text-xs">
            Refresh
          </button>
        </div>

        {isLoading ? (
          <div className="text-center py-8 text-terminal-muted">
            Loading settings...
          </div>
        ) : Object.keys(settings).length === 0 ? (
          <div className="text-center py-8 text-terminal-muted">
            No settings found for this category.
          </div>
        ) : (
          <div>
            {Object.entries(settings).map(([key, setting]) => (
              <SettingInput
                key={key}
                category={activeCategory}
                settingKey={key}
                setting={setting as SettingValue}
                onSave={(value) =>
                  updateSetting.mutate({
                    category: activeCategory,
                    key,
                    value,
                    value_type: (setting as SettingValue).value_type,
                  })
                }
              />
            ))}
          </div>
        )}

        {/* Help Text */}
        <div className="mt-6 p-4 bg-terminal-bg rounded text-xs text-terminal-muted">
          <p className="mb-2">
            <strong>Tips:</strong>
          </p>
          <ul className="list-disc list-inside space-y-1">
            <li>API keys are masked for security. Click Edit to view/change.</li>
            <li>Changes are applied immediately (hot-reload).</li>
            <li>Invalid values will show an error and won't be saved.</li>
            <li>Use Export to backup your configuration.</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
