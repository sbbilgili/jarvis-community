'use strict';
// Windows virtual environment layout. Never load the optional engine or model.
const fs = require('node:fs');
const path = require('node:path');
const models = new Map([['tr','vosk-model-small-tr-0.3'],['en','vosk-model-small-en-us-0.15']]);

function localFolder(value) {
  if (typeof value !== 'string' || !path.isAbsolute(value) || /^[\\/]{2}/.test(value)) return false;
  if (process.platform === 'win32') value = value.replaceAll('/', path.sep);
  const root = path.parse(value).root;
  if (process.platform === 'win32' && !/^[a-z]:[\\/]$/i.test(root)) return false;
  const parts = value.slice(root.length).split(path.sep);
  if (parts.at(-1) === '') parts.pop();
  if (!parts.length || parts.some(p => !p || /[\\/:*\x00-\x1f?"<>|]|[. ]$/.test(p) ||
      /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(p))) return false;
  let current = root;
  for (const part of parts) {
    current = path.join(current,part);
    if (kind(current) !== 'directory') return false;
  }
  return true;
}

function kind(file) {
  try {
    const stat = fs.lstatSync(file);
    if (stat.isDirectory()) return 'directory';
    if (stat.isFile() && stat.size > 0) return 'file';
  } catch (error) {
    if (error.code === 'ENOENT') return 'missing';
  }
  return 'invalid';
}

function present(dir, relative) {
  const parts = relative.split('/');
  for (const part of parts.slice(0,-1)) {
    dir = path.join(dir,part);
    if (kind(dir) !== 'directory') return false;
  }
  return kind(path.join(dir,parts.at(-1))) === 'file';
}

function preflight(language, model, env) {
  const issues = [];
  let layout = null;
  if (!models.has(language)) return {status:'blocked',issues:['language']};
  if (typeof model !== 'string' || path.basename(model) !== models.get(language)) {
    return {status:'blocked',issues:['model-name']};
  }
  if (!localFolder(model)) issues.push('model-folder');
  else {
    const modern = kind(path.join(model,'am')) !== 'missing' || kind(path.join(model,'conf')) !== 'missing';
    layout = modern ? 'modern' : 'legacy';
    if (!present(model,modern?'am/final.mdl':'final.mdl')) issues.push('model-acoustic');
    if (modern && !present(model,'conf/model.conf')) issues.push('model-config');
    if (!present(model,modern?'conf/mfcc.conf':'mfcc.conf')) issues.push('model-features');
    const graph = file => present(model,(modern?'graph/':'') + file);
    if (!graph('HCLG.fst') && !(graph('HCLr.fst') && graph('Gr.fst'))) issues.push('model-graph');
  }
  if (!localFolder(env)) issues.push('runtime-folder');
  else {
    if (!present(env,'pyvenv.cfg')) issues.push('venv-config');
    if (!present(env,'Scripts/python.exe')) issues.push('python');
    if (!present(env,'Lib/site-packages/vosk/__init__.py')) issues.push('vosk-package');
    if (!present(env,'Lib/site-packages/vosk/libvosk.dll')) issues.push('vosk-library');
  }
  return {language,layout,issues,status:issues.length?'blocked':'structure-only'};
}

module.exports = preflight;
if (require.main === module) {
  const args = process.argv.slice(2);
  const result = args.length === 3 ? preflight(...args) : {status:'blocked',issues:['arguments']};
  console.log(JSON.stringify(result));
  if (result.status === 'blocked') process.exitCode = 1;
}
