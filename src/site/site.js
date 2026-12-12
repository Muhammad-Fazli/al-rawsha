// Entry for the public site pages (landing, download). Static HTML does the work; this only ships the styles.
// The pages stay outside the app's service worker on purpose: they must always come fresh from the server.
import '../styles/site.css';
