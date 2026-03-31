chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get(["apiBaseUrl"], (data) => {
    if (!data.apiBaseUrl) {
      chrome.storage.sync.set({ apiBaseUrl: "http://localhost:8000/api" });
    }
  });
});
