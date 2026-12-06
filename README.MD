# LNCrawl Reader + AI Light Novel Editor

A custom local web novel reader (**`lncrawl-refiner`**) backed by **`lightnovel-crawler`** (FastAPI), built for reading, editing, and exporting machine-translated (MTL) light novels with a live glossary system and AI prose paraphrasing.

## Key Features
- **Flexible Crawling:** Add novels by URL and fetch metadata only, a custom chapter range (`From #`–`To #`), or all chapters. Supports WTR-Lab session cookies for logged-in AI chapters and one-click chapter refetching.
- **Interactive Glossary:** Click highlighted terms to pick from WTR-Lab community-voted translations or enter your own, or highlight any plain-text word in the reader to replace it across the entire novel.
- **AI Light Novel Editor:** Rewrite stiff MTL chapters into smooth English light novel prose using Gemini, DeepSeek, OpenAI, OpenRouter, or local Ollama. Glossary terms are locked during paraphrasing and original chapters are never overwritten, so you can toggle **Original / Paraphrased** anytime.
- **Glossary-Aware Exports:** Export novels to **EPUB**, **JSON**, or **TXT** with your saved glossary terms applied and an option to use AI-paraphrased chapters when available.
- **Responsive Reader:** Mobile-friendly UI with Light, Sepia, and Dark themes, adjustable font size, and collapsible reading tools.

## Project Structure
- `lightnovel-crawler/` — FastAPI backend, crawlers, background job scheduler, glossary engine, and LLM paraphraser (runs on `http://127.0.0.1:8181`).
- `lncrawl-ui/` — React + TypeScript + Vite web reader frontend (proxies `/api` and `/static` to port `8181`).

## Quick Start
```bash
# 1. Start the backend server
cd lightnovel-crawler && make dev

# 2. Start the web reader UI
cd lncrawl-ui && npm run dev
```
