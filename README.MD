# lightnovel-refiner

![preview](img/L1.png)

A personal local web novel reader (React + TypeScript + Vite) I built so I could actually read machine-translated fanfics in peace without suffering through raw MTL and AI slop.

Yes, using AI to clean up AI slop is pretty ironic. Still beats squinting frustatingly at broken pronouns and names changing every three paragraphs. Trust me, I've been down into the rabbit hole.

> **Heads up on the backend:** This won't work with upstream `lncrawl/lightnovel-crawler`. You need my modified fork at [`shinyPy/lightnovel-crawler`](https://github.com/shinyPy/lightnovel-crawler), which adds the APIs for glossary-safe paraphrasing, hybrid LLM/embedded translation with auto-glossary extraction, merged chapters, plain-text/span term replacement, WTR-Lab community votes & cross-source glossary linking, encrypted session cookies, forced chapter refetching, and translated/paraphrased exports.

## What it does

- **Crawl what you actually want:** Drop in a novel URL and grab just the metadata, a specific range (`From #` to `To #`), or the whole thing. There's a collapsible batch fetcher on the novel page, quick chapter jumping, and a one-click **Refetch** button inside the reader if a chapter came in broken.
- **Merge chapters together:** Stitch a range of chapters into a single virtual merged chapter so you can binge-read, translate or paraphrase them in one go, or copy the whole chunk as rich text.
- **WTR-Lab login:** Paste your browser session cookie (after logging in via GitHub/Google OAuth) under **AI Editor → WTR-Lab Login** to fetch authenticated AI-translated chapters.
- **Fix names and terms once, everywhere:**
  - Tap or click any highlighted term to pick from WTR-Lab community-voted translations (with vote counts) or just type your own.
  - **Cross-source WTR-Lab glossaries:** Reading a novel from somewhere with better translations (like Webnovel.com) that also exists on WTR-Lab? Link the matching WTR-Lab series inside the Glossary drawer to pull in its exact fandom/FF glossaries and community votes. Keep it on **Highlight Only** so it doesn't touch the original translation unless you click to swap a term, or flip on **Auto-Replace** to apply WTR-Lab defaults automatically.
  - Highlight any plain-text word or phrase in a chapter (like `Kong` → `Sora`) to swap it across the entire novel, paraphrased chapters, and exports.
- **Built-in hybrid translation (that actually plays nice with paraphrasing):**
  - Read raw CN/JP/KR novels directly in English, Indonesian, or any supported language using your existing AI providers (shares API keys with the AI Editor — no re-entering keys) or fall back to the server's built-in `lncrawl-translator` engines.
  - **1-Pass Translate & Localize** by default so the LLM translates and polishes into natural light-novel prose in a single shot, or flip to **2-Stage (Literal → Paraphrase)** if you want to compare literal vs. rewritten. The **Paraphrase** pill stays right there in the header either way if you want to run an extra pass manually.
  - **Auto-builds your glossary as you read:** Newly introduced names, sects, and skills get extracted chapter-by-chapter into the novel's glossary (never overwriting terms you edited by hand) and stay clickable right in the translated text.
  - **One-click `Orig` ↔ target language toggle** in the reader header, full support for **merged chapters**, translated novel/chapter titles, and **Auto-Prepare Next** chaining (`fetch → translate → paraphrase`) in the background while you read.
- **AI rewriter that respects your glossary:** Clean up stiff MTL (or polish a translated chapter in any target language) using **Gemini**, **DeepSeek**, **OpenAI**, **OpenRouter**, **local Ollama**, **AG Local Bridge**, or any OpenAI-compatible endpoint. You can set global defaults and override the model or prompt per novel. Glossary terms stay locked during rewrites, and the original text is never overwritten—just flip between **Original** and **Paraphrased** whenever you want.
- **Clean exports:** Export to **EPUB**, **JSON**, or **TXT** in the original language or any translated language, with your glossary terms applied and the option to use your paraphrased chapters when available.
- **Comfortable on both desktop and phone:**
  - Light, Sepia, and Dark themes; 5 fonts (**Nunito**, **Roboto**, **Lora**, **Lexend**, **OpenDyslexic**); adjustable font size, line height, desktop width (**Narrow** / **Medium** / **Wide**), and toggleable glossary highlights.
  - Sticky header with progress bar and quick toggles (auto-hides when scrolling down on mobile, with bottom-sheet controls instead of desktop popovers).
  - **Keyboard shortcuts (desktop):** `←` / `→` prev/next chapter, `S` or `T` reader settings, `G` glossary, `H` toggle highlights, `V` Original/Paraphrased, `Esc` close panel.

## Where this is headed

This is slowly turning into an amalgamation of overly specific, complex crawling tricks stitched into one reader. Next up on my radar: pulling in **Webnovel.com comments (including inline paragraph comments)**;whenever a novel is crawled from Webnovel.com, because half the fun of reading there is seeing people react to the exact same unhinged paragraph you just read (and idfk if it even possible to begin with).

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
