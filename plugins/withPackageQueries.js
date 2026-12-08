const { withAndroidManifest } = require('expo/config-plugins');

/**
 * Dichiara in <queries> i pacchetti che l'app deve poter aprire: da Android 11
 * getLaunchIntentForPackage restituisce null per i pacchetti non dichiarati.
 */
module.exports = function withPackageQueries(config, packages = []) {
  return withAndroidManifest(config, mod => {
    const manifest = mod.modResults.manifest;
    const queries = (manifest.queries = manifest.queries ?? [{}]);
    const entry = queries[0];
    const existing = new Set((entry.package ?? []).map(p => p.$['android:name']));
    entry.package = [
      ...(entry.package ?? []),
      ...packages.filter(name => !existing.has(name)).map(name => ({ $: { 'android:name': name } })),
    ];
    return mod;
  });
};
