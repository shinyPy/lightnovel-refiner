import { useEffect, useState } from 'react';
import { api } from '@/api';
import type { ParaphraseSettings, SourceCookieStatus } from '@/types';
import { getErrorMessage } from '@/utils/errors';

interface UseAiSettingsOptions {
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function useAiSettings({ onClose, onNotify }: UseAiSettingsOptions) {
  const [settings, setSettings] = useState<ParaphraseSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [provider, setProvider] = useState('gemini');
  const [model, setModel] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [clearKey, setClearKey] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState('');
  const [temperature, setTemperature] = useState(0.7);
  const [maxChunkChars, setMaxChunkChars] = useState(6000);

  const [cookieStatus, setCookieStatus] = useState<SourceCookieStatus | null>(null);
  const [cookieDraft, setCookieDraft] = useState('');
  const [savingCookie, setSavingCookie] = useState(false);

  useEffect(() => {
    Promise.all([
      api.getParaphraseSettings(),
      api.getSourceCookieStatus('wtr-lab.com').catch(() => null),
    ])
      .then(([res, ck]) => {
        setSettings(res);
        setProvider(res.provider);
        setModel(res.model);
        setBaseUrl(res.base_url);
        setSystemPrompt(res.system_prompt);
        setTemperature(res.temperature);
        setMaxChunkChars(res.max_chunk_chars);
        if (ck) setCookieStatus(ck);
      })
      .catch((err) => {
        setError(getErrorMessage(err, 'Failed to load settings'));
      })
      .finally(() => setLoading(false));
  }, []);

  const currentPreset = settings?.presets.find((p) => p.id === provider);
  const keyInfo = settings?.configured_keys[provider];

  function handleProviderChange(nextProvider: string) {
    setProvider(nextProvider);
    setApiKey('');
    setClearKey(false);
    if (!settings) return;
    const preset = settings.presets.find((p) => p.id === nextProvider);
    setModel(settings.models[nextProvider] || preset?.default_model || '');
    setBaseUrl(settings.base_urls[nextProvider] || preset?.default_base_url || '');
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const updated = await api.updateParaphraseSettings({
        provider,
        model: model.trim(),
        base_url: baseUrl.trim(),
        api_key: apiKey.trim() || undefined,
        clear_api_key: clearKey,
        system_prompt: systemPrompt,
        temperature,
        max_chunk_chars: maxChunkChars,
      });
      setSettings(updated);
      setApiKey('');
      setClearKey(false);
      onNotify(`Saved AI Editor settings (${currentPreset?.name || provider})`);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save AI settings'));
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveCookie(clear = false) {
    setSavingCookie(true);
    setError(null);
    try {
      const updated = await api.updateSourceCookie(
        'wtr-lab.com',
        clear ? '' : cookieDraft.trim(),
      );
      setCookieStatus(updated);
      setCookieDraft('');
      onNotify(
        clear
          ? 'Cleared WTR-Lab session cookie'
          : `Saved WTR-Lab session cookie (${updated.cookie_names.length} cookies)`,
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save session cookie'));
    } finally {
      setSavingCookie(false);
    }
  }

  return {
    settings,
    loading,
    saving,
    error,
    setError,
    provider,
    model,
    setModel,
    baseUrl,
    setBaseUrl,
    apiKey,
    setApiKey,
    clearKey,
    setClearKey,
    systemPrompt,
    setSystemPrompt,
    temperature,
    setTemperature,
    maxChunkChars,
    setMaxChunkChars,
    currentPreset,
    keyInfo,
    cookieStatus,
    cookieDraft,
    setCookieDraft,
    savingCookie,
    handleProviderChange,
    handleSave,
    handleSaveCookie,
  };
}
