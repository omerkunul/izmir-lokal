// Expo prebuild derives the template's Kotlin package from the app name. "lokal İzmir" turns into
// directory "lokalzmir" but package statement "lokalizmir", so the rename to android.package misses
// the source files and R/BuildConfig become unresolved. Rewrite the package line ourselves.
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

function kotlinFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? kotlinFiles(full) : entry.name.endsWith('.kt') ? [full] : [];
  });
}

module.exports = config => withDangerousMod(config, ['android', async cfg => {
  const packageName = cfg.android?.package;
  if (!packageName) return cfg;
  const javaRoot = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main', 'java');
  for (const file of kotlinFiles(javaRoot)) {
    const source = fs.readFileSync(file, 'utf8');
    const fixed = source.replace(/^package\s+[\w.]+/m, `package ${packageName}`);
    if (fixed !== source) fs.writeFileSync(file, fixed);
  }
  return cfg;
}]);
