# Hinglish Caption Engine

Internal full-stack web app for content teams to generate Hinglish captions and burn them into videos (up to 4K).

## Stack

- Frontend: React + Tailwind CSS + Vite
- Backend: Node.js + Express
- AI/Media: Whisper (local) + FFmpeg

## Project Structure

```text
/frontend
  /components
    VideoUploader.jsx
    VideoPreview.jsx
    CaptionEditor.jsx
    ExportPanel.jsx

/backend
  /routes
    upload.js
    transcribe.js
    generateCaptions.js
    renderVideo.js

/utils
  hinglishConverter.js
  srtGenerator.js
```

## Requirements

Install these globally and ensure they are in `PATH`:

1. `ffmpeg`
2. `ffprobe` (usually bundled with ffmpeg)
3. `whisper` CLI (`pip install openai-whisper`)

## Install

```bash
npm install
npm install --prefix backend
npm install --prefix frontend
```

Optional backend config:

1. Copy `backend/.env.example` to `backend/.env`
2. Adjust paths/models if needed

## Run (Development)

```bash
npm run dev
```

Apps:

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000`

## Core Workflow

1. Upload video (`mp4`, `mov`, `mkv`).
2. Backend extracts audio using FFmpeg.
3. Whisper generates transcript.
4. Hindi transcript is transliterated into Hinglish.
5. Captions are segmented (default: 4 words/line, 2 lines/caption).
6. SRT is generated.
7. Preview video + captions.
8. Render job is queued and processed asynchronously.
9. Download captioned output video.

## Bonus Features Included

- Auto emoji captions
- Keyword highlighting
- Auto hook captions
- Caption templates

## Notes

- Rendering uses an in-memory queue (`backend/services/jobQueue.js`).
- Uploaded assets are stored under `backend/uploads`.
- Rendered videos are stored under `backend/outputs`.
- You can export at original resolution, 1080p, or 4K.
