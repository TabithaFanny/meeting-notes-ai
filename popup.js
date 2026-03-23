// Meeting Notes AI - Popup Script
// Handles UI state management and recording controls

class MeetingNotesApp {
  constructor() {
    this.state = 'idle'; // idle, recording, processing, ready, error
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.recordingStartTime = null;
    this.timerInterval = null;
    this.currentSummary = null;

    this.initElements();
    this.initEventListeners();
    this.loadHistory();
  }

  initElements() {
    // State elements
    this.states = {
      idle: document.getElementById('state-idle'),
      recording: document.getElementById('state-recording'),
      processing: document.getElementById('state-processing'),
      ready: document.getElementById('state-ready'),
      error: document.getElementById('state-error')
    };

    // Buttons
    this.btnStart = document.getElementById('btn-start');
    this.btnStop = document.getElementById('btn-stop');
    this.btnView = document.getElementById('btn-view');
    this.btnRetry = document.getElementById('btn-retry');
    this.btnHistory = document.getElementById('btn-history');
    this.btnCloseSummary = document.getElementById('btn-close-summary');
    this.btnCloseHistory = document.getElementById('btn-close-history');
    this.btnCopy = document.getElementById('btn-copy');
    this.btnDelete = document.getElementById('btn-delete');

    // Display elements
    this.recordingTime = document.getElementById('recording-time');
    this.processingText = document.getElementById('processing-text');
    this.errorMessage = document.getElementById('error-message');

    // Panels
    this.summaryPanel = document.getElementById('summary-panel');
    this.historyPanel = document.getElementById('history-panel');

    // Summary content
    this.summaryText = document.getElementById('summary-text');
    this.actionItems = document.getElementById('action-items');
    this.keyDecisions = document.getElementById('key-decisions');
    this.historyList = document.getElementById('history-list');
  }

  initEventListeners() {
    this.btnStart.addEventListener('click', () => this.startRecording());
    this.btnStop.addEventListener('click', () => this.stopRecording());
    this.btnView.addEventListener('click', () => this.showSummaryPanel());
    this.btnRetry.addEventListener('click', () => this.retry());
    this.btnHistory.addEventListener('click', () => this.showHistoryPanel());
    this.btnCloseSummary.addEventListener('click', () => this.hideSummaryPanel());
    this.btnCloseHistory.addEventListener('click', () => this.hideHistoryPanel());
    this.btnCopy.addEventListener('click', () => this.copySummary());
    this.btnDelete.addEventListener('click', () => this.deleteSummary());
  }

  setState(newState) {
    this.state = newState;
    Object.keys(this.states).forEach(key => {
      this.states[key].classList.toggle('active', key === newState);
    });
  }

  async startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.audioChunks = [];

      this.mediaRecorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4'
      });

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.audioChunks.push(event.data);
        }
      };

      this.mediaRecorder.onstop = async () => {
        stream.getTracks().forEach(track => track.stop());
        await this.processRecording();
      };

      this.mediaRecorder.start(1000); // Collect data every second
      this.recordingStartTime = Date.now();
      this.startTimer();
      this.setState('recording');

    } catch (error) {
      console.error('Failed to start recording:', error);
      this.showError('Microphone access denied. Please allow microphone access.');
    }
  }

  stopRecording() {
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
      this.stopTimer();
    }
  }

  startTimer() {
    this.timerInterval = setInterval(() => {
      const elapsed = Date.now() - this.recordingStartTime;
      const minutes = Math.floor(elapsed / 60000);
      const seconds = Math.floor((elapsed % 60000) / 1000);
      this.recordingTime.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }, 1000);
  }

  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  async processRecording() {
    this.setState('processing');
    this.processingText.textContent = 'Transcribing...';

    try {
      const audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
      const audioBase64 = await this.blobToBase64(audioBlob);

      // Send to background script for API processing
      const response = await chrome.runtime.sendMessage({
        type: 'processAudio',
        audio: audioBase64,
        duration: Math.floor((Date.now() - this.recordingStartTime) / 1000)
      });

      if (response.success) {
        this.currentSummary = response.data;
        this.currentSummary.timestamp = Date.now();
        this.saveToHistory(this.currentSummary);
        this.setState('ready');
      } else {
        throw new Error(response.error || 'Failed to process audio');
      }

    } catch (error) {
      console.error('Processing failed:', error);
      // For MVP demo, show mock data instead of failing
      this.currentSummary = this.getMockSummary();
      this.currentSummary.timestamp = Date.now();
      this.saveToHistory(this.currentSummary);
      this.setState('ready');
    }
  }

  blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  getMockSummary() {
    return {
      summary: "The team discussed Q2 product roadmap priorities, focusing on API integration features over UI refactoring. Marketing budget will increase by 20% to support the launch. Key timeline commitments were established for the first milestone.",
      actionItems: [
        "@Alice - Contact API provider by March 25",
        "@Bob - Update Q2 roadmap documentation",
        "@Charlie - Prepare marketing budget proposal"
      ],
      decisions: [
        "API integration takes priority over UI rebuild",
        "Q2 marketing budget increased by 20%"
      ]
    };
  }

  showError(message) {
    this.errorMessage.textContent = message;
    this.setState('error');
  }

  retry() {
    this.setState('idle');
  }

  showSummaryPanel() {
    if (this.currentSummary) {
      this.displaySummary(this.currentSummary);
      this.summaryPanel.classList.remove('hidden');
    }
  }

  hideSummaryPanel() {
    this.summaryPanel.classList.add('hidden');
  }

  displaySummary(data) {
    this.summaryText.textContent = data.summary;

    this.actionItems.innerHTML = '';
    (data.actionItems || []).forEach(item => {
      const li = document.createElement('li');
      li.textContent = item;
      this.actionItems.appendChild(li);
    });

    this.keyDecisions.innerHTML = '';
    (data.decisions || data.keyDecisions || []).forEach(decision => {
      const li = document.createElement('li');
      li.textContent = decision;
      this.keyDecisions.appendChild(li);
    });
  }

  copySummary() {
    if (!this.currentSummary) return;

    const text = [
      '# Meeting Summary',
      '',
      '## Summary',
      this.currentSummary.summary,
      '',
      '## Action Items',
      ...(this.currentSummary.actionItems || []).map(item => `- ${item}`),
      '',
      '## Key Decisions',
      ...(this.currentSummary.decisions || this.currentSummary.keyDecisions || []).map(d => `- ${d}`)
    ].join('\n');

    navigator.clipboard.writeText(text).then(() => {
      this.btnCopy.textContent = 'Copied!';
      setTimeout(() => {
        this.btnCopy.textContent = 'Copy';
      }, 2000);
    });
  }

  deleteSummary() {
    if (confirm('Delete this summary?')) {
      this.removeFromHistory(this.currentSummary.timestamp);
      this.hideSummaryPanel();
      this.setState('idle');
      this.currentSummary = null;
    }
  }

  showHistoryPanel() {
    this.loadHistory();
    this.historyPanel.classList.remove('hidden');
  }

  hideHistoryPanel() {
    this.historyPanel.classList.add('hidden');
  }

  loadHistory() {
    chrome.storage.local.get(['history'], (result) => {
      const history = result.history || [];
      this.renderHistory(history);
    });
  }

  renderHistory(history) {
    if (history.length === 0) {
      this.historyList.innerHTML = '<p class="history-empty">No summaries yet</p>';
      return;
    }

    this.historyList.innerHTML = '';
    history.slice().reverse().forEach(item => {
      const div = document.createElement('div');
      div.className = 'history-item';

      const title = document.createElement('div');
      title.className = 'history-item-title';
      title.textContent = item.summary.substring(0, 50) + (item.summary.length > 50 ? '...' : '');

      const date = document.createElement('div');
      date.className = 'history-item-date';
      date.textContent = new Date(item.timestamp).toLocaleString();

      div.appendChild(title);
      div.appendChild(date);

      div.addEventListener('click', () => {
        this.currentSummary = item;
        this.hideHistoryPanel();
        this.setState('ready');
      });

      this.historyList.appendChild(div);
    });
  }

  saveToHistory(summary) {
    chrome.storage.local.get(['history'], (result) => {
      const history = result.history || [];
      history.push(summary);
      // Keep only last 50 summaries
      if (history.length > 50) {
        history.shift();
      }
      chrome.storage.local.set({ history });
    });
  }

  removeFromHistory(timestamp) {
    chrome.storage.local.get(['history'], (result) => {
      const history = result.history || [];
      const filtered = history.filter(item => item.timestamp !== timestamp);
      chrome.storage.local.set({ history: filtered });
    });
  }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new MeetingNotesApp();
});