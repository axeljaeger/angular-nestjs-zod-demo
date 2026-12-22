import { loadRuntimeTranslations } from './locale-loader';

// The app is imported only after the translations are in place, so that no
// $localize call can run too early, not even one at module level.
loadRuntimeTranslations()
  .then(async (locale) => (await import('./bootstrap')).bootstrap(locale))
  .catch((error: unknown) => console.error(error));
