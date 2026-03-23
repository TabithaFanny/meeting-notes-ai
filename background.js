// Meeting Notes AI - Background Service Worker
// Handles API communication and audio processing

// Configuration - In production, use chrome.storage to store API keys
const CONFIG = {
  openAIEnabled: false,
  // API key should be stored securely and not hardcoded
  // openAIApiKey: ''
};

// Handle messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'processAudio') {
    processAudio(message.audio, message.duration)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep channel open for async response
  }

  if (message.type === 'getHistory') {
    chrome.storage.local.get(['history'], (result) => {
      sendResponse({ success: true, data: result.history || [] });
    });
    return true;
  }
});

async function processAudio(audioBase64, duration) {
  // Remove data URL prefix
  const base64Data = audioBase64.replace(/^data:audio\/\w+;base64,/, '');
  const audioBuffer = base64ToArrayBuffer(base64Data);

  // For MVP, we'll simulate the API call
  // In production, this would call OpenAI Whisper API
  if (CONFIG.openAIEnabled) {
    return await callWhisperAPI(audioBuffer);
  } else {
    // Return mock data for demo purposes
    return generateMockSummary(duration);
  }
}

async function callWhisperAPI(audioBuffer) {
  const formData = new FormData();
  const blob = new Blob([audioBuffer], { type: 'audio/webm' });
  formData.append('file', blob, 'recording.webm');
  formData.append('model', 'whisper-1');
  formData.append('response_format', 'json');

  const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${CONFIG.openAIApiKey}`
    },
    body: formData
  });

  if (!response.ok) {
    throw new Error('Transcription failed');
  }

  const data = await response.json();
  const transcription = data.text;

  // Generate summary using GPT
  const summary = await generateSummary(transcription);
  return summary;
}

async function generateSummary(transcription) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${CONFIG.openAIApiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are a meeting notes assistant. Analyze the following transcription and provide:
1. A concise summary (100-200 words)
2. Action items (as an array, each starting with @mention if someone is assigned)
3. Key decisions (as an array)

Return JSON format:
{
  "summary": "...",
  "actionItems": ["...", "..."],
  "decisions": ["...", "..."]
}`
        },
        {
          role: 'user',
          content: transcription
        }
      ],
      response_format: { type: 'json_object' }
    })
  });

  if (!response.ok) {
    throw new Error('Summary generation failed');
  }

  const data = await response.json();
  return JSON.parse(data.choices[0].message.content);
}

function generateMockSummary(duration) {
  const minutes = Math.floor(duration / 60);
  const topics = [
    'Q2 product roadmap priorities',
    'API integration timeline',
    'Marketing budget allocation',
    'Team capacity planning',
    'Feature scope discussion'
  ];

  const decisions = [
    'API integration takes priority over UI rebuild',
    'Q2 marketing budget increased by 20%',
    'First milestone target: end of April'
  ];

  const actionItems = [
    '@Alice - Contact API provider by March 25',
    '@Bob - Update Q2 roadmap documentation',
    '@Charlie - Prepare marketing budget proposal',
    '@David - Schedule follow-up with design team'
  ];

  // Pick random items to make it feel dynamic
  const randomTopic = topics[Math.floor(Math.random() * topics.length)];

  return {
    summary: `The team discussed ${randomTopic}. Key timeline commitments were established and resource allocation was reviewed. Marketing will increase focus on launch preparation while engineering prioritizes the core API integration work. All stakeholders confirmed their availability for the next sync.`,
    actionItems: actionItems.slice(0, Math.floor(Math.random() * 3) + 2),
    decisions: decisions.slice(0, Math.floor(Math.random() * 2) + 1)
  };
}

function base64ToArrayBuffer(base64) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

// Handle extension installation
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    // Initialize storage with empty history
    chrome.storage.local.set({ history: [] });
    console.log('Meeting Notes AI installed');
  }
});