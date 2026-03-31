const els = {
  apiBaseUrl: document.getElementById("apiBaseUrl"),
  saveSettingsBtn: document.getElementById("saveSettingsBtn"),
  authStatus: document.getElementById("authStatus"),
  username: document.getElementById("username"),
  password: document.getElementById("password"),
  loginBtn: document.getElementById("loginBtn"),
  logoutBtn: document.getElementById("logoutBtn"),
  dropZone: document.getElementById("dropZone"),
  audioFile: document.getElementById("audioFile"),
  selectedFile: document.getElementById("selectedFile"),
  title: document.getElementById("title"),
  bpm: document.getElementById("bpm"),
  musicalKey: document.getElementById("musicalKey"),
  genre: document.getElementById("genre"),
  price: document.getElementById("price"),
  isPublished: document.getElementById("isPublished"),
  autofillBtn: document.getElementById("autofillBtn"),
  detectBpmBtn: document.getElementById("detectBpmBtn"),
  uploadBtn: document.getElementById("uploadBtn"),
  statusLog: document.getElementById("statusLog"),
};

const defaults = {
  apiBaseUrl: "http://localhost:8000/api",
  genre: "Hip Hop",
  musicalKey: "C Minor",
  bpm: 140,
  price: "29.99",
};

let state = {
  accessToken: null,
  refreshToken: null,
  file: null,
};

function log(message, isError = false) {
  const stamp = new Date().toLocaleTimeString();
  els.statusLog.textContent = `[${stamp}] ${message}\n` + els.statusLog.textContent;
  if (isError) {
    els.statusLog.style.color = "#ffb4c0";
  } else {
    els.statusLog.style.color = "#d5e0ff";
  }
}

function baseName(fileName) {
  return fileName.replace(/\.[^/.]+$/, "");
}

function inferBpmFromName(fileName) {
  const m = fileName.match(/(?:^|\D)([6-9]\d|1\d\d|2\d\d)\s?bpm(?:\D|$)/i);
  if (!m) return null;
  const bpm = parseInt(m[1], 10);
  return Number.isFinite(bpm) ? bpm : null;
}

function inferTitleFromName(fileName) {
  return baseName(fileName)
    .replace(/[_-]+/g, " ")
    .replace(/\b\d{2,3}\s?bpm\b/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function getSettings() {
  const data = await chrome.storage.sync.get(["apiBaseUrl", "accessToken", "refreshToken"]);
  return {
    apiBaseUrl: data.apiBaseUrl || defaults.apiBaseUrl,
    accessToken: data.accessToken || null,
    refreshToken: data.refreshToken || null,
  };
}

async function setSettings(data) {
  await chrome.storage.sync.set(data);
}

function setAuthStatus() {
  els.authStatus.textContent = state.accessToken ? "Authenticated" : "Not authenticated";
  els.authStatus.style.color = state.accessToken ? "#9BFFB0" : "#9aabd6";
}

async function apiFetch(path, options = {}) {
  const settings = await getSettings();
  const headers = new Headers(options.headers || {});

  if (state.accessToken) {
    headers.set("Authorization", `Bearer ${state.accessToken}`);
  }

  const response = await fetch(`${settings.apiBaseUrl}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let detail = `${response.status} ${response.statusText}`;
    try {
      const body = await response.json();
      detail = body.detail || JSON.stringify(body);
    } catch {
      // ignore
    }
    throw new Error(detail);
  }

  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return response.json();
  }
  return response.text();
}

async function login() {
  const username = els.username.value.trim();
  const password = els.password.value;

  if (!username || !password) {
    log("Username and password are required.", true);
    return;
  }

  const settings = await getSettings();
  try {
    const res = await fetch(`${settings.apiBaseUrl}/auth/token/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body.detail || "Login failed");
    }

    const data = await res.json();
    state.accessToken = data.access;
    state.refreshToken = data.refresh;

    await setSettings({
      accessToken: state.accessToken,
      refreshToken: state.refreshToken,
    });

    setAuthStatus();
    log("Login successful.");
    els.password.value = "";
  } catch (err) {
    log(`Login failed: ${err.message}`, true);
  }
}

async function logout() {
  state.accessToken = null;
  state.refreshToken = null;
  await setSettings({ accessToken: null, refreshToken: null });
  setAuthStatus();
  log("Logged out.");
}

function setFile(file) {
  state.file = file;
  els.selectedFile.textContent = file
    ? `${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`
    : "No file selected";
}

function autoFillFromFile() {
  if (!state.file) {
    log("Select a file first.", true);
    return;
  }
  const title = inferTitleFromName(state.file.name);
  const bpm = inferBpmFromName(state.file.name);

  if (title && !els.title.value.trim()) els.title.value = title;
  if (bpm && !els.bpm.value) els.bpm.value = String(bpm);

  log("Auto-fill completed from file name.");
}

async function detectBpm() {
  if (!state.file) {
    log("Select an audio file first.", true);
    return;
  }

  const supported = ["audio/wav", "audio/x-wav", "audio/mpeg", "audio/mp3", "audio/aiff", "audio/flac", "audio/mp4"];
  if (state.file.type && !supported.includes(state.file.type)) {
    log("BPM detection supports common audio formats only.", true);
    return;
  }

  try {
    log("Detecting BPM... (beta)");
    const arrayBuffer = await state.file.arrayBuffer();
    const audioCtx = new AudioContext();
    const decoded = await audioCtx.decodeAudioData(arrayBuffer.slice(0));

    const bpm = estimateTempo(decoded);
    if (!bpm) {
      log("Unable to detect BPM. Try typing manually.", true);
      return;
    }

    els.bpm.value = String(bpm);
    log(`Detected BPM: ${bpm}`);
    audioCtx.close();
  } catch (err) {
    log(`BPM detection failed: ${err.message}`, true);
  }
}

function estimateTempo(audioBuffer) {
  // Lightweight approach: use first 45s, simple peak intervals.
  const sampleRate = audioBuffer.sampleRate;
  const channelData = audioBuffer.getChannelData(0);
  const length = Math.min(channelData.length, sampleRate * 45);
  const windowSize = 1024;
  const energy = [];

  for (let i = 0; i < length; i += windowSize) {
    let sum = 0;
    for (let j = 0; j < windowSize && i + j < length; j += 1) {
      const v = channelData[i + j];
      sum += v * v;
    }
    energy.push(sum);
  }

  if (energy.length < 20) return null;

  const avg = energy.reduce((a, b) => a + b, 0) / energy.length;
  const threshold = avg * 1.6;
  const peaks = [];

  for (let i = 1; i < energy.length - 1; i += 1) {
    if (energy[i] > threshold && energy[i] > energy[i - 1] && energy[i] > energy[i + 1]) {
      peaks.push(i);
    }
  }

  if (peaks.length < 8) return null;

  const intervals = {};
  for (let i = 0; i < peaks.length - 1; i += 1) {
    const intervalFrames = peaks[i + 1] - peaks[i];
    const intervalSec = (intervalFrames * windowSize) / sampleRate;
    if (intervalSec <= 0) continue;

    let bpm = Math.round(60 / intervalSec);
    while (bpm < 70) bpm *= 2;
    while (bpm > 200) bpm = Math.round(bpm / 2);

    intervals[bpm] = (intervals[bpm] || 0) + 1;
  }

  const ranked = Object.entries(intervals).sort((a, b) => b[1] - a[1]);
  if (!ranked.length) return null;
  return Number(ranked[0][0]);
}

function validateUploadPayload() {
  if (!state.accessToken) return "Login first.";
  if (!state.file) return "Select an audio file.";
  if (!els.title.value.trim()) return "Title is required.";
  if (!els.bpm.value) return "BPM is required.";
  if (!els.musicalKey.value.trim()) return "Musical key is required.";
  if (!els.genre.value.trim()) return "Genre is required.";
  if (!els.price.value) return "Price is required.";
  return null;
}

async function uploadBeat() {
  const error = validateUploadPayload();
  if (error) {
    log(error, true);
    return;
  }

  const formData = new FormData();
  formData.append("title", els.title.value.trim());
  formData.append("bpm", String(parseInt(els.bpm.value, 10)));
  formData.append("musical_key", els.musicalKey.value.trim());
  formData.append("genre", els.genre.value.trim());
  formData.append("price", Number(els.price.value).toFixed(2));
  formData.append("is_published", String(els.isPublished.checked));
  formData.append("file", state.file);

  try {
    els.uploadBtn.disabled = true;
    log("Uploading beat...");
    const beat = await apiFetch("/beats/beats/", {
      method: "POST",
      body: formData,
    });

    log(`Upload successful. Beat ID: ${beat.id}`);
  } catch (err) {
    log(`Upload failed: ${err.message}`, true);
  } finally {
    els.uploadBtn.disabled = false;
  }
}

async function init() {
  const settings = await getSettings();

  state.accessToken = settings.accessToken;
  state.refreshToken = settings.refreshToken;

  els.apiBaseUrl.value = settings.apiBaseUrl;
  els.genre.value = defaults.genre;
  els.musicalKey.value = defaults.musicalKey;
  els.bpm.value = String(defaults.bpm);
  els.price.value = defaults.price;

  setAuthStatus();
}

els.saveSettingsBtn.addEventListener("click", async () => {
  const apiBaseUrl = els.apiBaseUrl.value.trim();
  if (!apiBaseUrl.startsWith("http://") && !apiBaseUrl.startsWith("https://")) {
    log("API Base URL must start with http:// or https://", true);
    return;
  }
  await setSettings({ apiBaseUrl });
  log("Settings saved.");
});

els.loginBtn.addEventListener("click", login);
els.logoutBtn.addEventListener("click", logout);
els.autofillBtn.addEventListener("click", autoFillFromFile);
els.detectBpmBtn.addEventListener("click", detectBpm);
els.uploadBtn.addEventListener("click", uploadBeat);

els.dropZone.addEventListener("click", () => els.audioFile.click());
els.audioFile.addEventListener("change", (e) => {
  const [file] = e.target.files;
  setFile(file || null);
});

els.dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  els.dropZone.classList.add("dragging");
});
els.dropZone.addEventListener("dragleave", () => {
  els.dropZone.classList.remove("dragging");
});
els.dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  els.dropZone.classList.remove("dragging");

  const [file] = e.dataTransfer.files;
  if (!file) return;

  if (!file.type.startsWith("audio/") && !/\.(mp3|wav|aiff|flac|m4a)$/i.test(file.name)) {
    log("Please drop an audio file.", true);
    return;
  }
  setFile(file);
});

init();
