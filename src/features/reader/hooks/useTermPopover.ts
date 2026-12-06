import { useCallback, useRef, useState, type MouseEvent } from 'react';
import { api } from '@/api';
import type {
  ChapterVersion,
  GlossaryMap,
  GlossaryTermOptionsResponse,
  ReadChapterResponse,
} from '@/types';
import { getErrorMessage } from '@/utils/errors';
import type { ActiveTermPopover } from '../reader.types';
import { getClampedPopoverPosition } from '../utils/popoverPosition';

interface UseTermPopoverOptions {
  chapterId: string;
  data: ReadChapterResponse | null;
  glossary: GlossaryMap;
  glossaryLang: string;
  activeVersion: ChapterVersion;
  onDataChange: (next: ReadChapterResponse) => void;
  onGlossaryChange: (next: GlossaryMap) => void;
  onCloseDrawer: () => void;
  onNotify: (msg: string) => void;
}

export function useTermPopover({
  chapterId,
  data,
  glossary,
  glossaryLang,
  activeVersion,
  onDataChange,
  onGlossaryChange,
  onCloseDrawer,
  onNotify,
}: UseTermPopoverOptions) {
  const [popover, setPopover] = useState<ActiveTermPopover | null>(null);
  const [draftTerm, setDraftTerm] = useState('');
  const [savingTerm, setSavingTerm] = useState(false);
  const [editingCustomTerm, setEditingCustomTerm] = useState(false);
  const [termOptions, setTermOptions] =
    useState<GlossaryTermOptionsResponse | null>(null);
  const [loadingOptions, setLoadingOptions] = useState(false);

  const optionsCacheRef = useRef<Record<string, GlossaryTermOptionsResponse>>({});
  const justSelectedRef = useRef(false);
  const proseRef = useRef<HTMLDivElement>(null);

  const closePopover = useCallback(() => {
    setPopover(null);
  }, []);

  function handleProseClick(e: MouseEvent<HTMLDivElement>) {
    // Ignore the trailing click event that fires right after a drag-selection mouseup
    if (justSelectedRef.current) {
      justSelectedRef.current = false;
      return;
    }
    const sel = window.getSelection();
    if (sel && sel.toString().trim().length > 0) {
      return;
    }

    const target = e.target as HTMLElement | null;
    const span = target?.closest('span[data-glossary-term]') as HTMLElement | null;
    if (!span) {
      setPopover(null);
      return;
    }
    const rawTerm = span.getAttribute('data-glossary-term') || '';
    const currentValue = span.textContent || glossary[rawTerm] || '';
    const { x, y } = getClampedPopoverPosition(span.getBoundingClientRect(), 250);
    setPopover({ rawTerm, currentValue, x, y, isNewCustom: false });
    setDraftTerm(glossary[rawTerm] || currentValue);
    setEditingCustomTerm(false);

    if (!data?.novel.id || !rawTerm) return;
    const cacheKey = `${data.novel.id}:${glossaryLang}:${rawTerm}`;
    const cached = optionsCacheRef.current[cacheKey];
    if (cached) {
      setTermOptions(cached);
      setLoadingOptions(false);
      if (cached.options.length === 0) {
        setEditingCustomTerm(true);
      }
      return;
    }

    setTermOptions(null);
    setLoadingOptions(true);
    api
      .getGlossaryTermOptions(data.novel.id, rawTerm, glossaryLang)
      .then((res) => {
        optionsCacheRef.current[cacheKey] = res;
        setTermOptions(res);
        if (res.options.length === 0) {
          setEditingCustomTerm(true);
        }
      })
      .catch(() => {
        setEditingCustomTerm(true);
      })
      .finally(() => setLoadingOptions(false));
  }

  function handleProseSelection() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;
    const selected = sel.toString().trim();
    if (!selected || selected.length > 80 || /[\r\n]/.test(selected)) return;

    const range = sel.getRangeAt(0);
    if (!proseRef.current || !proseRef.current.contains(range.commonAncestorContainer)) {
      return;
    }

    // If selection is completely inside an existing glossary span, open that term instead
    const ancestorEl =
      range.commonAncestorContainer.nodeType === Node.ELEMENT_NODE
        ? (range.commonAncestorContainer as HTMLElement)
        : range.commonAncestorContainer.parentElement;
    const existingSpan = ancestorEl?.closest(
      'span[data-glossary-term]',
    ) as HTMLElement | null;
    if (existingSpan && existingSpan.textContent?.trim() === selected) {
      const rawTerm = existingSpan.getAttribute('data-glossary-term') || selected;
      const { x, y } = getClampedPopoverPosition(
        existingSpan.getBoundingClientRect(),
        250,
      );
      setPopover({ rawTerm, currentValue: selected, x, y, isNewCustom: false });
      setDraftTerm(glossary[rawTerm] || selected);
      setEditingCustomTerm(true);
      return;
    }

    const { x, y } = getClampedPopoverPosition(range.getBoundingClientRect(), 220);
    justSelectedRef.current = true;
    setTimeout(() => {
      justSelectedRef.current = false;
    }, 250);
    setTermOptions(null);
    setLoadingOptions(false);
    setPopover({
      rawTerm: selected,
      currentValue: selected,
      x,
      y,
      isNewCustom: true,
    });
    setDraftTerm(glossary[selected] || '');
    setEditingCustomTerm(true);
  }

  async function saveSingleTerm(valueOverride?: string) {
    if (!popover || !data) return;
    const nextValue = (valueOverride ?? draftTerm).trim();
    if (!nextValue) return;
    setSavingTerm(true);
    try {
      const updated = { ...glossary, [popover.rawTerm]: nextValue };
      const saved = await api.updateNovelGlossary(
        data.novel.id,
        glossaryLang,
        updated,
      );
      onGlossaryChange(saved);
      setPopover(null);
      window.getSelection()?.removeAllRanges();
      const refreshed = await api.readChapter(chapterId, false, activeVersion);
      onDataChange(refreshed);
      onNotify(`Replaced "${popover.rawTerm}" → "${nextValue}" across novel`);
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to save term'));
    } finally {
      setSavingTerm(false);
    }
  }

  async function saveAllGlossary(updated: GlossaryMap) {
    if (!data) return;
    setSavingTerm(true);
    try {
      const saved = await api.updateNovelGlossary(
        data.novel.id,
        glossaryLang,
        updated,
      );
      onGlossaryChange(saved);
      onCloseDrawer();
      const refreshed = await api.readChapter(chapterId, false, activeVersion);
      onDataChange(refreshed);
      onNotify('Glossary saved and chapter refreshed');
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to save glossary'));
    } finally {
      setSavingTerm(false);
    }
  }

  return {
    popover,
    closePopover,
    draftTerm,
    setDraftTerm,
    savingTerm,
    editingCustomTerm,
    setEditingCustomTerm,
    termOptions,
    loadingOptions,
    proseRef,
    handleProseClick,
    handleProseSelection,
    saveSingleTerm,
    saveAllGlossary,
  };
}
