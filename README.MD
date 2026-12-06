# lightnovel-refiner

A custom local web novel reader and AI light novel editor built with React, TypeScript, and Vite for reading, refining, and exporting machine-translated (MTL) light novels.

> **Backend Requirement:** This frontend requires the **modified fork of `lightnovel-crawler`** in [`shinyPy/lightnovel-crawler`](https://github.com/shinyPy/lightnovel-crawler) (not upstream `lncrawl/lightnovel-crawler`). The fork adds the backend APIs for glossary-safe AI paraphrasing jobs, plain-text + span glossary resolution, WTR-Lab community term votes, encrypted source session cookies, forced chapter refetching, and paraphrased e-book exports.

## Key Features
- **Flexible Crawling:** Add novels by URL and choose **Metadata only**, an inclusive **Custom** chapter range (`From #`–`To #`), or **All chapters**. Existing novels also support fetching custom chapter ranges and one-click **Refetch** inside the reader.
- **WTR-Lab Session Login:** Paste your browser session cookie (e.g. after signing in via GitHub/Google OAuth) in **AI Editor → WTR-Lab Login** to fetch authenticated AI-translated chapters.
- **Interactive Glossary & Community Votes:**
  - Click any highlighted term to pick from WTR-Lab community-voted translations (with vote counts) or enter a custom term.
  - Highlight any plain-text word or phrase in a chapter (e.g. `Kong` → `Sora`) to replace all occurrences across the entire novel, paraphrased chapters, and exports.
- **AI Light Novel Editor:** Rewrite stiff MTL chapters into smooth English light novel prose using **Gemini**, **DeepSeek**, **OpenAI**, **OpenRouter**, **Local Ollama**, or any OpenAI-compatible endpoint. Glossary terms are locked during paraphrasing and original chapters are never overwritten, so you can toggle **Original / Paraphrased** anytime.
- **Glossary-Aware Exports:** Export novels to **EPUB**, **JSON**, or **TXT** with your saved glossary terms resolved and an option to use AI-paraphrased chapters when available.
- **Mobile-Responsive Reader:** Works smoothly on phones and desktops with Light, Sepia, and Dark themes, adjustable font size, bottom-sheet popovers, and collapsible reading tools.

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
