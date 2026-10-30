/* Customer website settings.
   On your own computer the site talks to the backend at localhost:3000.
   On the internet it talks to YOUR_API_ADDRESS: replace it with your Vercel API project address,
   for example 'https://smc-api.vercel.app' (no slash at the end). */
(function () {
  var local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  window.SMC_CONFIG = { API_BASE: local ? 'http://localhost:3000' : 'https://YOUR_API_ADDRESS.vercel.app' };
})();
