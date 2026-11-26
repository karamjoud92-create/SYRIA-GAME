// Builds skyfood/dist/index.html: one self-contained file, no build tools needed to run it.
const fs = require('fs'), path = require('path'), vm = require('vm');
const here = __dirname;
const read = f => fs.readFileSync(path.join(here, f), 'utf8');
const engine = read('src/engine.js'), ui = read('src/app.js'), shell = read('src/shell.html');
for (const [name, code] of [['engine.js', engine], ['app.js', ui]]) new vm.Script(code, { filename: name });   // syntax check
// Function form: a plain string replacement would turn "$$" in the code into "$".
const html = shell.replace('/*ENGINE*/', () => engine).replace('/*UI*/', () => ui);
fs.mkdirSync(path.join(here, 'dist'), { recursive: true });
fs.writeFileSync(path.join(here, 'dist/index.html'), html);
console.log('skyfood/dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
