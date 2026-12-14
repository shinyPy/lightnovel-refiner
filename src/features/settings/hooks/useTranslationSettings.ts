import { useEffect, useMemo, useState } from 'react';
import { api } from '@/api';
import type {
  ProviderPreset,
  TranslationEngine,
  TranslationMode,
  TranslationSettings,
} from '@/types';
import { getErrorMessage } from '@/utils/errors';

interface UseTranslationSettingsOptions {
  novelId?: string;
  onNotify: (msg: string) => void;
  onSaved?: (settings: TranslationSettings) => void;
}

export function useTranslationSettings({
  novelId,
  onNotify,
  onSaved,
}: UseTranslationSettingsOptions) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<TranslationSettings | null>(null);

  const [engine, setEngine] = useState<TranslationEngine>('auto');
  const [mode, setMode] = useState<TranslationMode>('localize');
  const [defaultTargetLanguage, setDefaultTargetLanguage] = useState('en');
  const [inheritParaphraseModel, setInheritParaphraseModel] = useState(true);
  const [autoExtractGlossary, setAutoExtractGlossary] = useState(true);
  const [provider, setProvider] = useState('gemini');
  const [model, setModel] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [systemPrompt, setSystemPrompt] = useState('');
  const [temperature, setTemperature] = useState(0.4);
  const [maxChunkChars, setMaxChunkChars] = useState(6000);

  function applySettings(res: TranslationSettings) {
    setSettings(res);
    setEngine(res.engine);
    setMode(res.mode);
    setDefaultTargetLanguage(res.default_target_language || 'en');
    setInheritParaphraseModel(Boolean(res.inherit_paraphrase_model));
    setAutoExtractGlossary(Boolean(res.auto_extract_glossary));
    setProvider(res.provider);
    setModel(res.model);
    setBaseUrl(res.base_url);
    setSystemPrompt(res.system_prompt || '');
    setTemperature(res.temperature);
    setMaxChunkChars(res.max_chunk_chars);
  }

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = novelId
          ? await api.getNovelTranslationSettings(novelId)
          : await api.getTranslationSettings();
        if (cancelled) return;
        applySettings(res);
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err, 'Failed to load translation settings'));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [novelId]);

  const currentPreset: ProviderPreset | undefined = useMemo(
    () => settings?.presets.find((p) => p.id === provider),
    [settings, provider],
  );

  function handleProviderChange(nextProvider: string) {
    setProvider(nextProvider);
    const preset = settings?.presets.find((p) => p.id === nextProvider);
    setModel(settings?.models[nextProvider] || preset?.default_model || '');
    setBaseUrl(
      settings?.base_urls[nextProvider] || preset?.default_base_url || '',
    );
  }

  const isDirty = useMemo(() => {
    if (!settings) return false;
    return (
      engine !== settings.engine ||
      mode !== settings.mode ||
      defaultTargetLanguage !== (settings.default_target_language || 'en') ||
      inheritParaphraseModel !== Boolean(settings.inherit_paraphrase_model) ||
      autoExtractGlossary !== Boolean(settings.auto_extract_glossary) ||
      provider !== settings.provider ||
      model.trim() !== (settings.model || '').trim() ||
      baseUrl.trim() !== (settings.base_url || '').trim() ||
      systemPrompt.trim() !== (settings.system_prompt || '').trim() ||
      Math.abs(temperature - settings.temperature) > 0.001 ||
      maxChunkChars !== settings.max_chunk_chars
    );
  }, [
    settings,
    engine,
    mode,
    defaultTargetLanguage,
    inheritParaphraseModel,
    autoExtractGlossary,
    provider,
    model,
    baseUrl,
    systemPrompt,
    temperature,
    maxChunkChars,
  ]);

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const payload = {
        engine,
        mode,
        default_target_language: defaultTargetLanguage,
        inherit_paraphrase_model: inheritParaphraseModel,
        auto_extract_glossary: autoExtractGlossary,
        provider,
        model: model.trim(),
        base_url: baseUrl.trim(),
        system_prompt: systemPrompt.trim(),
        temperature,
        max_chunk_chars: maxChunkChars,
      };
      const updated = novelId
        ? await api.updateNovelTranslationSettings(novelId, payload)
        : await api.updateTranslationSettings(payload);
      applySettings(updated);
      onSaved?.(updated);
      onNotify(
        novelId
          ? 'Saved novel translation settings!'
          : 'Saved translation settings!',
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save translation settings'));
    } finally {
      setSaving(false);
    }
  }

  async function handleResetToGlobal() {
    if (!novelId) return;
    setResetting(true);
    setError(null);
    try {
      const updated = await api.resetNovelTranslationSettings(novelId);
      applySettings(updated);
      onSaved?.(updated);
      onNotify('Reset novel translation settings to global defaults');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to reset translation settings'));
    } finally {
      setResetting(false);
    }
  }

  return {
    loading,
    saving,
    resetting,
    error,
    setError,
    settings,
    engine,
    setEngine,
    mode,
    setMode,
    defaultTargetLanguage,
    setDefaultTargetLanguage,
    inheritParaphraseModel,
    setInheritParaphraseModel,
    autoExtractGlossary,
    setAutoExtractGlossary,
    provider,
    model,
    setModel,
    baseUrl,
    setBaseUrl,
    systemPrompt,
    setSystemPrompt,
    temperature,
    setTemperature,
    maxChunkChars,
    setMaxChunkChars,
    currentPreset,
    isDirty,
    handleProviderChange,
    handleSave,
    handleResetToGlobal,
  };
}
