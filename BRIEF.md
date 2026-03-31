# Kitchen Vision — Product Brief

## Was ist das?
Eine Mobile-First Web-App: Nutzer nimmt ein Video seines Kühlschranks/Vorrats auf → Gemini 3.1 Pro analysiert alles → schlägt Gerichte vor als schöne HTML-Seite → Nutzer kann per Chat weiter interagieren (z.B. "mach das ohne Käse", "zeig mir nur vegetarisch", Bild/Video nachschicken).

## Core Flow (2 Schritte)
1. **Aufnehmen/Hochladen:** Fullscreen-Kamera-Button → Video aufnehmen (max 5 Min) ODER Datei hochladen (Video/Bild)
2. **Ergebnis:** Gemini analysiert → Kochvorschläge als gestylte HTML-Karten (wie diese Vorlage: https://gist.github.com/rollkoffers-gaston/9fbdff6950a88eeb5a5f1dc34e2b841d)
3. **Chat:** Danach kann der Nutzer weiter chatten — gleiche Konversation, neue Fragen, neue Bilder/Videos hochladen

## Design
- **Mobile-First** (Web, kein nativer App-Store)
- **ChatGPT-Style UI:**
  - KI-Antworten = normaler Text/HTML (links, ohne Bubble)
  - User-Nachrichten = Speech Bubbles (rechts, farbig)
- **Kamera:** Fullscreen Video-Aufnahme Button (prominent, wie Instagram Stories)
- **Dark Mode** default (wie die Vorlage)
- **Responsive** — funktioniert auch auf Desktop, aber Mobile kommt zuerst

## Tech Stack
- **Frontend:** Next.js + React + Tailwind CSS
- **AI:** Gemini 3.1 Pro API (`gemini-3.1-pro-preview`) via Vercel AI SDK
- **Chat:** Vercel AI SDK `useChat` oder `ai/react` — Streaming-Responses
- **Video Upload:** Gemini Files API (resumable upload)
- **Video Limit:** Max 5 Minuten
- **Deployment:** GitHub Pages (Static Export) — API Key wird vom User im Settings eingegeben
- **Kein Backend:** Alles client-side! API Key im localStorage, Gemini API direkt vom Browser

## Wichtige Details
- Gemini API Key: User gibt ihn selbst ein (Settings-Screen beim ersten Öffnen)
- Konversation bleibt erhalten (Chat-History in State)
- User kann jederzeit neues Video/Bild in den Chat schicken
- HTML-Rezepte inline im Chat rendern (nicht als separater Link)
- Tests: Mindestens Component Tests + E2E für den Core Flow

## Allergien-Feature (Nice-to-have)
- Settings: Allergien/Unverträglichkeiten eingeben
- Werden automatisch bei jeder Anfrage mitgeschickt

## Deployment
- GitHub Pages via `next export` (Static HTML)
- Repo: github.com/rollkoffers-gaston/kitchen-vision (oder Cedrics Account)
- GitHub Actions für Auto-Deploy bei Push

## Vorlage
Die HTML-Seite die als Output-Vorlage dienen soll:
https://gist.github.com/rollkoffers-gaston/9fbdff6950a88eeb5a5f1dc34e2b841d
