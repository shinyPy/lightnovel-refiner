import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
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
import { adaptMergedReadResponse } from './useReaderChapter';

interface UseTermPopoverOptions {
  enabled?: boolean;
  chapterId: string;
  isMerged?: boolean;
  data: ReadChapterResponse | null;
  glossary: GlossaryMap;
  glossaryLang: string;
  activeLanguage: string | null;
  activeVersion: ChapterVersion;
  onDataChange: (next: ReadChapterResponse) => void;
  onGlossaryChange: (next: GlossaryMap) => void;
  onCloseDrawer: () => void;
  onNotify: (msg: string) => void;
}

export function useTermPopover({
  enabled = true,
  chapterId,
  isMerged = false,
  data,
  glossary,
  glossaryLang,
  activeLanguage,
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
  const selectionTimerRef = useRef<number | null>(null);
  const proseRef = useRef<HTMLDivElement>(null);

  const closePopover = useCallback(() => {
    setPopover(null);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setPopover(null);
    }
  }, [enabled]);

  /**
   * Handles clicks inside the prose area.
   * Returns `true` if the click was consumed by term interaction / popover dismissal / selection,
   * or `false` if it was a plain content tap (so the caller can toggle the reader toolbar).
   */
  function handleProseClick(e: MouseEvent<HTMLDivElement>): boolean {
    if (!enabled) {
      return false;
    }
    // Ignore the trailing click event that fires right after a drag-selection mouseup
    if (justSelectedRef.current) {
      justSelectedRef.current = false;
      return true;
    }
    const sel = window.getSelection();
    if (sel && sel.toString().trim().length > 0) {
      return true;
    }

    const target = e.target as HTMLElement | null;
    const span = target?.closest('span[data-glossary-term]') as HTMLElement | null;
    if (!span) {
      if (popover) {
        setPopover(null);
        return true;
      }
      return false;
    }
    const rawTerm = span.getAttribute('data-glossary-term') || '';
    const currentValue = span.textContent || glossary[rawTerm] || '';
    const { x, y } = getClampedPopoverPosition(span.getBoundingClientRect(), 250);
    setPopover({ rawTerm, currentValue, x, y, isNewCustom: false });
    setDraftTerm(glossary[rawTerm] || currentValue);
    setEditingCustomTerm(false);

    if (!data?.novel.id || !rawTerm) return true;
    const cacheKey = `${data.novel.id}:${glossaryLang}:${rawTerm}`;
    const cached = optionsCacheRef.current[cacheKey];
    if (cached) {
      setTermOptions(cached);
      setLoadingOptions(false);
      if (cached.options.length === 0) {
        setEditingCustomTerm(true);
      }
      return true;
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
    return true;
  }

  const handleProseSelection = useCallback(() => {
    if (!enabled) return;
    if (selectionTimerRef.current !== null) {
      window.clearTimeout(selectionTimerRef.current);
      selectionTimerRef.current = null;
    }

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

    let rect = range.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      const rects = range.getClientRects();
      if (rects.length > 0) {
        rect = rects[0];
      }
    }

    const { x, y } = getClampedPopoverPosition(rect, 220);
    justSelectedRef.current = true;
    window.setTimeout(() => {
      justSelectedRef.current = false;
    }, 300);
    setTermOptions(null);
    setLoadingOptions(false);
    setPopover((prev) => {
      if (prev && prev.isNewCustom && prev.rawTerm === selected) {
        return { ...prev, x, y };
      }
      return {
        rawTerm: selected,
        currentValue: selected,
        x,
        y,
        isNewCustom: true,
      };
    });
    setDraftTerm((prevDraft) => (glossary[selected] ? glossary[selected] : prevDraft && popover?.rawTerm === selected ? prevDraft : ''));
    setEditingCustomTerm(true);
  }, [enabled, glossary, popover?.rawTerm]);

  // Listen to document selectionchange so mobile long-press & selection handle dragging work reliably
  useEffect(() => {
    if (!enabled) return;
    function onSelectionChange() {
      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl?.closest('.term-popover')) return;

      if (selectionTimerRef.current !== null) {
        window.clearTimeout(selectionTimerRef.current);
      }

      const sel = window.getSelection();
      if (!sel || sel.isCollapsed || sel.rangeCount === 0) return;

      selectionTimerRef.current = window.setTimeout(() => {
        selectionTimerRef.current = null;
        handleProseSelection();
      }, 280);
    }

    document.addEventListener('selectionchange', onSelectionChange);
    return () => {
      document.removeEventListener('selectionchange', onSelectionChange);
      if (selectionTimerRef.current !== null) {
        window.clearTimeout(selectionTimerRef.current);
      }
    };
  }, [enabled, handleProseSelection]);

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
      const refreshed = isMerged
        ? adaptMergedReadResponse(
            await api.readMergedChapter(chapterId, activeVersion, activeLanguage, false),
          )
        : await api.readChapter(chapterId, false, activeVersion, activeLanguage);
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
      const refreshed = isMerged
        ? adaptMergedReadResponse(
            await api.readMergedChapter(chapterId, activeVersion, activeLanguage, false),
          )
        : await api.readChapter(chapterId, false, activeVersion, activeLanguage);
      onDataChange(refreshed);
      onNotify('Glossary saved and chapter refreshed');
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to save glossary'));
    } finally {
      setSavingTerm(false);
    }
  }

  async function refreshChapter() {
    if (!data) return;
    optionsCacheRef.current = {};
    try {
      const refreshed = isMerged
        ? adaptMergedReadResponse(
            await api.readMergedChapter(chapterId, activeVersion, activeLanguage, false),
          )
        : await api.readChapter(chapterId, false, activeVersion, activeLanguage);
      onDataChange(refreshed);
    } catch (err) {
      onNotify(getErrorMessage(err, 'Failed to refresh chapter'));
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
    refreshChapter,
  };
}
