// One-time cleanup for legacy caches that may have trapped returning users on stale or error HTML.
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (keys) {
        return Promise.all(
          keys
            .filter(function (key) {
              return key === 'pages-cache';
            })
            .map(function (key) {
              return caches.delete(key);
            })
        );
      })
      .catch(function () {
        // Ignore cleanup failures so SW activation never stalls.
      })
  );
});
