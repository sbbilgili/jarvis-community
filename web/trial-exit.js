// The sandbox has no access to its host. Escape can only request closure.
// No profile, readings, input or authority ever cross this boundary.
if (parent !== window) {
  addEventListener('keydown', event => {
    if (event.isTrusted && !event.repeat && event.key === 'Escape') {
      parent.postMessage('jarvis:close-trial', '*');
    }
  });
}
