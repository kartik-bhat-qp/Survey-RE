/**
 * Next.js / Vercel build fixes for WickUI CSS packages:
 *
 * 1. Strip leading Google Fonts @import from dist/style.css files.
 *    Nesting that @import inside src/app/globals.css places it after other
 *    rules, which LightningCSS/Turbopack rejects with:
 *    "Parsing CSS source code failed" /
 *    "@import rules must precede all rules aside from @charset and @layer statements".
 *    Local Fira Sans faces are already loaded from /public/fonts/fira-sans.
 *
 * 2. Refresh src/styles/wick-ui-editor.css from the patched editor stylesheet
 *    so globals never pulls the package file that ships the Google Fonts @import.
 *
 * 3. Add a `default` condition on package exports so webpack can resolve
 *    `@npm-questionpro/wick-ui-lib` (the published package only lists `import`).
 */
const fs = require('fs');
const path = require('path');

const repoRoot = path.join(__dirname, '..');
const googleFontsImport =
  /@import\s+"https:\/\/fonts\.googleapis\.com\/css2\?family=Fira\+Sans[^"]*";\s*/;

function stripGoogleFontsImport(styleCssTarget, label) {
  if (!fs.existsSync(styleCssTarget)) {
    console.warn(`[patch-wick-ui-lib] skip ${label} — style.css not found`);
    return null;
  }

  const source = fs.readFileSync(styleCssTarget, 'utf8');
  if (!googleFontsImport.test(source)) {
    console.log(`[patch-wick-ui-lib] ${label}: Google Fonts @import already removed`);
    return source;
  }

  const patched = source.replace(googleFontsImport, '');
  fs.writeFileSync(styleCssTarget, patched);
  console.log(`[patch-wick-ui-lib] ${label}: removed Google Fonts @import`);
  return patched;
}

function ensureDefaultExport(packageJsonTarget, exportDefaults, label) {
  if (!fs.existsSync(packageJsonTarget)) {
    return;
  }

  const packageJson = JSON.parse(fs.readFileSync(packageJsonTarget, 'utf8'));
  let packageJsonChanged = false;

  for (const [exportPath, defaultTarget] of Object.entries(exportDefaults)) {
    const exportDefinition = packageJson.exports?.[exportPath];
    if (
      exportDefinition &&
      typeof exportDefinition === 'object' &&
      !exportDefinition.default
    ) {
      exportDefinition.default = defaultTarget;
      packageJsonChanged = true;
    }
  }

  if (packageJsonChanged) {
    fs.writeFileSync(packageJsonTarget, `${JSON.stringify(packageJson, null, 2)}\n`);
    console.log(`[patch-wick-ui-lib] ${label}: added Next.js-compatible default exports`);
  } else {
    console.log(`[patch-wick-ui-lib] ${label}: package exports already up to date`);
  }
}

const libRoot = path.join(repoRoot, 'node_modules', '@npm-questionpro', 'wick-ui-lib');
const editorRoot = path.join(repoRoot, 'node_modules', '@npm-questionpro', 'wick-ui-editor');

if (!fs.existsSync(libRoot)) {
  console.warn('[patch-wick-ui-lib] skip — wick-ui-lib not installed');
} else {
  stripGoogleFontsImport(path.join(libRoot, 'dist', 'style.css'), 'wick-ui-lib');
  ensureDefaultExport(
    path.join(libRoot, 'package.json'),
    { '.': './dist/wick-ui-lib/es/index.js' },
    'wick-ui-lib'
  );
}

let editorCss = null;
if (!fs.existsSync(editorRoot)) {
  console.warn('[patch-wick-ui-lib] skip — wick-ui-editor not installed');
} else {
  editorCss = stripGoogleFontsImport(
    path.join(editorRoot, 'dist', 'style.css'),
    'wick-ui-editor'
  );
}

const sanitizedEditorTarget = path.join(repoRoot, 'src', 'styles', 'wick-ui-editor.css');
if (editorCss != null) {
  const sanitized = `/* Sanitized from @npm-questionpro/wick-ui-editor — Google Fonts @import removed. */\n${editorCss.replace(/\s+$/, '')}\n`;
  const previous = fs.existsSync(sanitizedEditorTarget)
    ? fs.readFileSync(sanitizedEditorTarget, 'utf8')
    : null;
  if (previous !== sanitized) {
    fs.mkdirSync(path.dirname(sanitizedEditorTarget), { recursive: true });
    fs.writeFileSync(sanitizedEditorTarget, sanitized);
    console.log('[patch-wick-ui-lib] refreshed src/styles/wick-ui-editor.css');
  } else {
    console.log('[patch-wick-ui-lib] src/styles/wick-ui-editor.css already up to date');
  }
}
