# AI Student Toolkit

## Run it
1. Install Node.js 18 or later.
2. Unzip, open a terminal in the folder, run `npm start`.
3. Open http://localhost:3000.
4. Get a free key at https://aistudio.google.com/apikey and paste it into "Connect real AI".

The key is saved in `.env` on your computer. Never upload that file. The free tier has rate limits, and Google may use free-tier content to improve its products, so avoid private documents.

## Modules
| Module | Features |
|---|---|
| Study planner | Day-by-day schedule, progress tracking, AI study strategy |
| Note organizer | Save, tag, search, AI writing, summaries, simple explanations |
| Quiz generator | AI multiple choice quiz from a topic or notes, score and explanations |
| Document tools | Read PDF or text, summarize, key terms, grammar, questions, merge PDFs and images |

## Workflow
Add subjects -> make schedule -> write notes -> take quizzes -> work with documents.

AI flow: Browser -> Node server (adds the key) -> Gemini API -> answer streams back live.

## Tech stack
- Frontend: HTML, CSS, JavaScript
- Backend: Node.js built-in modules
- AI: Google Gemini (`gemini-3.5-flash-lite`, falls back to `gemini-3.8-flash`)
- Storage: browser localStorage
- PDF: pdf-lib and pdf.js from CDN (internet needed)

## Limitations
Single user, no login, data stays in one browser. Scanned PDFs cannot be read. AI answers can be wrong, so check important facts.
