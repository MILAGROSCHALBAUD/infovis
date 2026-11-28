// Datawrapper's responsive embed height messages.
window.addEventListener('message', function(event) {
  if (event.origin !== 'https://datawrapper.dwcdn.net') return;
  const heights = event.data && event.data['datawrapper-height'];
  if (!heights) return;
  document.querySelectorAll('iframe.datawrapper').forEach(frame => {
    if (frame.contentWindow === event.source) {
      const height = Object.values(heights)[0];
      if (typeof height === 'number' && height > 0) frame.style.height = height + 'px';
    }
  });
});
