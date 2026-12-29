(function () {
  var PROD_HOST = 'dahdaw213.github.io';
  var HIT_BASE = 'https://countapi.mileshilliard.com/api/v1/hit/';
  const ALLOWED_METRIC_KEY = /^df31_live_[a-z0-9_]{1,48}$/;

  function trackMetric(key, oncePerSession) {
    if (typeof key !== 'string' || !ALLOWED_METRIC_KEY.test(key)) return;
    if (window.location.hostname !== PROD_HOST) return;
    if (typeof navigator !== 'undefined' && navigator.webdriver) return;
    if (typeof fetch !== 'function') return;

    if (oncePerSession) {
      var sessionKey = 'df31_m_' + key;
      try {
        if (window.sessionStorage && window.sessionStorage.getItem(sessionKey)) {
          return;
        }
        if (window.sessionStorage) {
          window.sessionStorage.setItem(sessionKey, '1');
        }
      } catch (e) {}
    }

    try {
      fetch(HIT_BASE + encodeURIComponent(key), {
        method: 'GET',
        mode: 'cors',
        credentials: 'omit',
        keepalive: true
      }).catch(function () {});
    } catch (e) {}
  }

  function init() {
    var pageMeta = document.querySelector('meta[name="df-page-metric"]');
    if (pageMeta) {
      var pageKey = pageMeta.getAttribute('content');
      if (pageKey) {
        trackMetric(pageKey.trim(), true);
      }
    }

    var trackedNodes = document.querySelectorAll('[data-track-metric]');
    for (var i = 0; i < trackedNodes.length; i += 1) {
      trackedNodes[i].addEventListener('click', function () {
        var metricKey = this.getAttribute('data-track-metric');
        if (metricKey) {
          trackMetric(metricKey.trim(), false);
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
