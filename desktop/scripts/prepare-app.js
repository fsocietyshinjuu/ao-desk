/* Copies the web app into desktop/app before packaging. */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', '..');
const dest = path.join(__dirname, '..', 'app');
const files = ['index.html', 'manifest.webmanifest', 'sw.js'];

fs.rmSync(dest, { recursive: true, force: true });
fs.mkdirSync(dest, { recursive: true });

files.forEach(function (name) {
  fs.copyFileSync(path.join(root, name), path.join(dest, name));
});

fs.cpSync(path.join(root, 'assets'), path.join(dest, 'assets'), { recursive: true });

console.log('Prepared desktop/app from the AO Desk web app.');
