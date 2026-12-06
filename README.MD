# lightnovel-refiner

A custom local web novel reader and AI light novel editor built with React, TypeScript, and Vite for reading, refining, and exporting machine-translated (MTL) light novels.

> **Backend Requirement:** This frontend requires the **modified fork of `lightnovel-crawler`** in [`shinyPy/lightnovel-crawler`](https://github.com/shinyPy/lightnovel-crawler) (not upstream `lncrawl/lightnovel-crawler`). The fork adds the backend APIs for glossary-safe AI paraphrasing jobs, plain-text + span glossary resolution, WTR-Lab community term votes, encrypted source session cookies, forced chapter refetching, and paraphrased e-book exports.

## Key Features
- **Flexible Crawling & Chapter Management:** Add novels by URL and choose **Metadata only**, an inclusive **Custom** chapter range (`From #`–`To #`), or **All chapters**. Novel pages include a collapsible batch chapter fetcher, quick chapter jump navigation, and one-click **Refetch** inside the reader.
- **Virtual Merged Chapters:** Stitch ranges of chapters into virtual merged chapters for continuous reading, AI paraphrasing, and one-click rich-text copying.
- **WTR-Lab Session Login:** Paste your browser session cookie (e.g. after signing in via GitHub/Google OAuth) in **AI Editor → WTR-Lab Login** to fetch authenticated AI-translated chapters.
- **Interactive Glossary & Community Votes:**
  - Click or tap any highlighted term to pick from WTR-Lab community-voted translations (with vote counts) or enter a custom term.
  - Highlight any plain-text word or phrase in a chapter (e.g. `Kong` → `Sora`) to replace all occurrences across the entire novel, paraphrased chapters, and exports.
  - Smart term popover auto-flips above/below on desktop and opens as a scrollable bottom sheet on mobile.
- **AI Light Novel Editor (Global & Per-Novel):** Rewrite stiff MTL chapters into smooth English light novel prose using **Gemini**, **DeepSeek**, **OpenAI**, **OpenRouter**, **Local Ollama**, or any OpenAI-compatible endpoint—with optional **per-novel overrides** for model/prompt settings. Glossary terms are locked during paraphrasing and original chapters are never overwritten, so you can toggle **Original / Paraphrased** anytime.
- **Glossary-Aware Exports:** Export novels to **EPUB**, **JSON**, or **TXT** with your saved glossary terms resolved and an option to use AI-paraphrased chapters when available.
- **Responsive PC & Mobile Reader:**
  - **Sticky Reader Header & Progress Bar:** Displays novel breadcrumb, chapter title, quick Original/AI toggle, glossary count, and live scroll progress—staying docked on desktop and auto-hiding on downward scroll on mobile.
  - **Adaptive Controls:** Floating Display / Chapter & AI popover on desktop (`≥ 768px`) and a swipe-friendly bottom sheet on mobile (`< 768px`).
  - **Rich Typography & Themes:** Light, Sepia, and Dark themes; 5 reading fonts (**Nunito**, **Roboto**, **Lora**, **Lexend**, **OpenDyslexic**); adjustable font size, line height, desktop page width (**Narrow** / **Medium** / **Wide**), and toggleable glossary highlights.
  - **Desktop Keyboard Shortcuts:** `←` / `→` previous/next chapter, `S` or `T` reader settings, `G` glossary drawer, `H` toggle term highlights, `V` switch Original/Paraphrased, `Esc` close active panel.

## Quick Start

1. **Clone and start the modified backend** (runs on `http://127.0.0.1:8181`):
   ```bash
   git clone https://github.com/shinyPy/lightnovel-crawler.git
   cd lightnovel-crawler
   make dev
   ```

2. **Install and start `lightnovel-refiner`** (proxies `/api` and `/static` to port `8181`):
   ```bash
   git clone https://github.com/shinyPy/lightnovel-refiner.git
   cd lightnovel-refiner
   npm install
   npm run dev
   ```
