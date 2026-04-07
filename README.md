# Compiler-Based Code Plagiarism & Similarity Detector

Full-stack web app that compares student submissions using **MOSS-style winnowing** (token k-grams + Rabin–Karp rolling hashes) and **compiler-style analysis** (compiler front-end concepts: parsing, lexical abstraction, and structural comparison over a unified intermediate representation).



This project combines compiler design concepts like lexical analysis and AST generation with real-world plagiarism detection techniques such as fingerprinting and the winnowing algorithm to detect structural similarity between programs rather than just textual similarity.

## Structure

- `backend/` — Express API, modular services (`preprocessing`, `tokenizer`, `fingerprint`, `winnowing`, `ast`, `similarity`)
- `frontend/` — React (Vite), Tailwind, `react-syntax-highlighter` for matched snippets

## Run locally

**Backend** (port 3001):

```bash
cd backend
npm install
npm run dev
```

**Frontend** (port 5173, proxies `/api` to the backend):

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` (or `5174` if that port is taken), upload **two or more** files in any of the supported formats (`.js/.ts/.tsx` and `.py`), then **Compare submissions**.

## API

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/upload` | Multipart form field `files` (multiple) |
| `POST` | `/api/compare` | JSON `{ "storedNames": ["...", "..."] }` — two files returns a single-pair payload; three or more returns a matrix and all pairs |
| `POST` | `/api/compare/batch` | Same as multi-file compare |
| `GET` | `/api/health` | Health check |

## Scoring

- **Fingerprint similarity (60%)** — winnowed k-gram hashes plus emphasis on long contiguous matching hash runs (reduces noise from tiny common snippets).
- **Structure similarity (40%)** — structural sequence (AST-derived) similarity on a unified IR; robust to identifier renaming and formatting changes.

**Labels:** &lt;50% normal · 50–80% suspicious · ≥80% highly similar.

## Notes

- Parsing is currently supported for **JavaScript/TypeScript** and **Python** using a Tree-sitter (WASM) front-end.
- No external “reference solution” — only pairwise submission comparison.
