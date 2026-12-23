// Enregistre les musiques du jeu à partir des partitions : node musiques/generer.js [id…]
// Il faut Playwright (Chromium) et ffmpeg sur la machine ; le site, lui, n'en a pas besoin.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), F = path.join(__dirname, 'durees.json');
  await p.addScriptTag({ content: fs.readFileSync(path.join(__dirname, 'partitions.js'), 'utf8') + '\nwindow.PARTITIONS = PARTITIONS;' });
  const len = await p.evaluate(() => Object.fromEntries(Object.entries(PARTITIONS.T).map(([k, d]) => [k, Math.round(PARTITIONS.length(d) * 32000) / 32000])));
  fs.writeFileSync(F, JSON.stringify(len) + '\n');
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(len);
  for (const id of ids) {
    // 0,15 s de la fin avant la boucle et 0,35 s du début après : le raccord reste propre malgré le mp3
    const r = await p.evaluate(async id => {
      const { out, n, sr, peak } = await PARTITIONS.render(id), pre = sr * .15 | 0, N = n + pre + (sr * .35 | 0), i16 = new Int16Array(N * 2);
      for (let i = 0; i < N; i++) for (let ch = 0; ch < 2; ch++) i16[2 * i + ch] = out[ch][(i - pre + n) % n] * 32767;
      const u = new Uint8Array(i16.buffer); let s = ''; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode.apply(null, u.subarray(k, k + 32768));
      return { peak, d: btoa(s) };
    }, id);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', '32000', '-ac', '2', '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', '64k', '-metadata', 'artist=Majin Game', '-metadata', 'title=' + id, path.join(__dirname, id + '.mp3')], { input: Buffer.from(r.d, 'base64') });
    console.log(id, len[id].toFixed(1) + ' s', 'crête ' + r.peak.toFixed(2), (fs.statSync(path.join(__dirname, id + '.mp3')).size / 1024 | 0) + ' Ko');
  }
  await b.close();
})();
