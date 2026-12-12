// Single source of truth for where things live on the site. Plain ESM (no browser/Vite imports)
// so vite.config.js can import it as well as the app.
export const APP_PATH = '/app'; // the web app (landing page lives at /)
export const DOWNLOAD_PATH = '/download/'; // download page
export const RELEASE_URL = '/release.json'; // latest-release info, edited on the server without a rebuild
