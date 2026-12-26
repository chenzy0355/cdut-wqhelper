(function() {
  if (window.__wqt_bridge_installed) return;
  window.__wqt_bridge_installed = true;

  window.addEventListener('message', function(event) {
    if (event.source !== window || !event.data || event.data.source !== 'wqt-main') return;
    var reqId = event.data.reqId;
    var action = event.data.action;
    if (action !== 'download-url' && action !== 'download-pdf') return;

    try {
      chrome.runtime.sendMessage(event.data, function(response) {
        var err = chrome.runtime.lastError ? chrome.runtime.lastError.message : (response && response.error);
        window.postMessage({
          source: 'wqt-bridge',
          reqId: reqId,
          success: !!(response && response.success && !chrome.runtime.lastError),
          error: err || ''
        }, '*');
      });
    } catch (e) {
      window.postMessage({
        source: 'wqt-bridge',
        reqId: reqId,
        success: false,
        error: String(e)
      }, '*');
    }
  });
})();
