// Builds skyfood/dist/control.html: one self-contained page. The solver is included twice: once for the page
// (fallback when workers are unavailable) and once as a string that becomes a Web Worker.
const fs = require('fs'), path = require('path'), vm = require('vm');
const here = __dirname;
const read = f => fs.readFileSync(path.join(here, f), 'utf8');
const css = read('../src/styles.css');
const map = fs.readFileSync(path.join(here, '../../src/engine/mapdata.js'), 'utf8');
const core = ['src/lp.js', 'src/schema.js', 'src/model.js'].map(read).join('\n');
const workerSrc = core + '\n' + read('src/worker.js');
const libs = core + '\n' + read('src/import.js') + '\n' + read('src/worker.js') + '\n' + map;
const ui = read('src/store.js') + '\n' + read('src/app.js');
new vm.Script(libs, { filename: 'libs' }); new vm.Script(ui, { filename: 'ui' }); new vm.Script(workerSrc, { filename: 'worker' });
const workerJson = JSON.stringify(workerSrc).replace(/<\//g, '<\\/');   // never close the script tag from inside the string
let html = read('shell.html').replace('/*CSS*/', () => css).replace('/*LIBS*/', () => libs).replace('/*WORKER_SRC*/', () => workerJson).replace('/*UI*/', () => ui);
fs.mkdirSync(path.join(here, '../dist'), { recursive: true });
fs.writeFileSync(path.join(here, '../dist/control.html'), html);
console.log('skyfood/dist/control.html', (html.length / 1024).toFixed(0) + ' KB');
