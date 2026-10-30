/* Website settings.
   USE_ONLINE_BACKEND:
     false = when opened on this computer (localhost), use the backend running here (npm run dev)
     true  = always use the online backend (your Vercel API)
   ONLINE_API = your Vercel API address, no slash at the end. */
(function () {
  var USE_ONLINE_BACKEND = false;
  var ONLINE_API = 'https://YOUR_API_ADDRESS.vercel.app';
  var local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  window.SMC_CONFIG = { API_BASE: local && !USE_ONLINE_BACKEND ? 'http://localhost:3000' : ONLINE_API };
})();
