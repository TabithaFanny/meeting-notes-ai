# Meeting Notes AI

AI-powered Chrome Extension for recording, transcribing, and summarizing meetings.

## Features

- **One-Click Recording** - Start/stop recording with a single click
- **Real-Time Transcription** - Audio is captured and transcribed using OpenAI Whisper API
- **AI Summaries** - GPT-4 generates structured summaries with action items and key decisions
- **History Management** - Access and manage all your past meeting summaries
- **Copy & Export** - Copy summaries in Markdown format for easy sharing

## Installation

1. Clone this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" (toggle in top right)
4. Click "Load unpacked"
5. Select the `meeting-notes-ai` folder

## Configuration

To enable AI features, you need to add your OpenAI API key:

1. Open `background.js`
2. Update the configuration:

```javascript
const CONFIG = {
  openAIEnabled: true,
  openAIApiKey: 'your-api-key-here'
};
```

**Note:** For production, store your API key securely using `chrome.storage` instead of hardcoding.

## Project Structure

```
meeting-notes-ai/
├── manifest.json      # Chrome Extension manifest (MV3)
├── popup.html         # Main popup UI
├── popup.js           # Popup logic and state management
├── background.js      # Service worker for API calls
├── styles/
│   └── popup.css      # Popup styles
├── icons/
│   ├── icon16.png     # 16x16 toolbar icon
│   ├── icon48.png     # 48x48 toolbar icon
│   └── icon128.png    # 128x128 store icon
└── README.md
```

## User Flow

```
[Click Extension] → [Start Recording] → [Meeting in Progress]
                                              ↓
[Stop Recording] ← ← ← ← ← ← ← ← ← ← ← ← ← ← ←
       ↓
[Transcribing...] → [Generating Summary...] → [Summary Ready]
       ↓
[View Summary] → [Copy] / [Delete]
```

## States

| State | Description |
|-------|-------------|
| Idle | Ready to start recording |
| Recording | Meeting is being recorded (timer shows elapsed time) |
| Processing | Audio is being transcribed and summarized |
| Ready | Summary is available to view |
| Error | Something went wrong (with retry option) |

## Privacy

- Audio is processed locally first, then sent to OpenAI APIs for transcription/summarization
- No audio data is stored on any servers
- All summaries are stored locally in Chrome storage

## Tech Stack

- **Manifest V3** - Modern Chrome Extension API
- **Web Audio API** - For audio capture
- **OpenAI Whisper API** - Speech-to-text transcription
- **OpenAI GPT-4** - Summary generation
- **Chrome Storage API** - Local data persistence

## Development

To test changes:
1. Make changes to source files
2. Go to `chrome://extensions/`
3. Click the reload button on the Meeting Notes AI card

## License

MIT