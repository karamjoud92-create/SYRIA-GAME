// Builds two self-contained pages: dist/index.html (the plant) and dist/distribution.html (the trucks).
const fs = require('fs'), path = require('path'), vm = require('vm');
const here = __dirname;
const read = f => fs.readFileSync(path.join(here, f), 'utf8');
const css = read('src/styles.css');
const map = fs.readFileSync(path.join(here, '../src/engine/mapdata.js'), 'utf8');   // the game's governorate outlines, public domain
const pages = [
  { out: 'index.html', shell: 'src/shell.html', scripts: { ENGINE: ['src/engine.js'], UI: ['src/app.js'] } },
  { out: 'distribution.html', shell: 'src/dist-shell.html', scripts: { ENGINE: ['src/engine.js', 'src/dist-engine.js', map], UI: ['src/dist-app.js'] } }
];
fs.mkdirSync(path.join(here, 'dist'), { recursive: true });
for (const pg of pages) {
  let html = read(pg.shell).replace('/*CSS*/', () => css);   // function form: a string would turn "$$" into "$"
  for (const key in pg.scripts) {
    const code = pg.scripts[key].map(f => f.endsWith('.js') && !f.includes('\n') ? read(f) : f).join('\n');
    new vm.Script(code, { filename: key });                   // syntax check
    html = html.replace('/*' + key + '*/', () => code);
  }
  fs.writeFileSync(path.join(here, 'dist', pg.out), html);
  console.log('skyfood/dist/' + pg.out, (html.length / 1024).toFixed(0) + ' KB');
}
