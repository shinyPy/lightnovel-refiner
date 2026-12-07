# lightnovel-refiner

![preview](img/L1.png)

A personal local web novel reader (React + TypeScript + Vite) I built so I could actually read machine-translated fanfics in peace without suffering through raw MTL and AI slop.

Yes, using AI to clean up AI slop is pretty ironic. Still beats squinting at broken pronouns and names changing every three paragraphs.

> **Heads up on the backend:** This won't work with upstream `lncrawl/lightnovel-crawler`. You need my modified fork at [`shinyPy/lightnovel-crawler`](https://github.com/shinyPy/lightnovel-crawler), which adds the APIs for glossary-safe paraphrasing, plain-text/span term replacement, WTR-Lab community votes, encrypted session cookies, forced chapter refetching, and paraphrased exports.

## What it does

- **Crawl what you actually want:** Drop in a novel URL and grab just the metadata, a specific range (`From #` to `To #`), or the whole thing. There's a collapsible batch fetcher on the novel page, quick chapter jumping, and a one-click **Refetch** button inside the reader if a chapter came in broken.
- **Merge chapters together:** Stitch a range of chapters into a single virtual merged chapter so you can binge-read, paraphrase them in one go, or copy the whole chunk as rich text.
- **WTR-Lab login:** Paste your browser session cookie (after logging in via GitHub/Google OAuth) under **AI Editor → WTR-Lab Login** to fetch authenticated AI-translated chapters.
- **Fix names and terms once, everywhere:**
  - Tap or click any highlighted term to pick from WTR-Lab community-voted translations (with vote counts) or just type your own.
  - Highlight any plain-text word or phrase in a chapter (like `Kong` → `Sora`) to swap it across the entire novel, paraphrased chapters, and exports.
- **AI rewriter that respects your glossary:** Clean up stiff MTL into readable English using **Gemini**, **DeepSeek**, **OpenAI**, **OpenRouter**, **local Ollama**, or any OpenAI-compatible endpoint. You can set global defaults and override the model or prompt per novel. Glossary terms stay locked during rewrites, and the original text is never overwritten—just flip between **Original** and **Paraphrased** whenever you want.
- **Clean exports:** Export to **EPUB**, **JSON**, or **TXT** with your glossary terms applied and the option to use your paraphrased chapters when available.
- **Comfortable on both desktop and phone:**
  - Light, Sepia, and Dark themes; 5 fonts (**Nunito**, **Roboto**, **Lora**, **Lexend**, **OpenDyslexic**); adjustable font size, line height, desktop width (**Narrow** / **Medium** / **Wide**), and toggleable glossary highlights.
  - Sticky header with progress bar and quick toggles (auto-hides when scrolling down on mobile, with bottom-sheet controls instead of desktop popovers).
  - **Keyboard shortcuts (desktop):** `←` / `→` prev/next chapter, `S` or `T` reader settings, `G` glossary, `H` toggle highlights, `V` Original/Paraphrased, `Esc` close panel.

## Running it locally

1. **Start the modified backend** (listens on `http://127.0.0.1:8181`):
   ```bash
   git clone https://github.com/shinyPy/lightnovel-crawler.git
   cd lightnovel-crawler
   make dev
   ```

2. **Start `lightnovel-refiner`** (proxies `/api` and `/static` to port `8181`):
   ```bash
   git clone https://github.com/shinyPy/lightnovel-refiner.git
   cd lightnovel-refiner
   npm install
   npm run dev
   ```
