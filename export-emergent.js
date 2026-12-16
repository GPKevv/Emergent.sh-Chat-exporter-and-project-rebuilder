/*
 * export-emergent.js
 * Exports the full action log of an Emergent (app.emergent.sh) project chat:
 * every command, every file the agent created, and every observation,
 * exactly as Emergent's own "copy" button gives it (complete arguments, no truncation).
 *
 * How to use:
 *   1. Open your project chat on app.emergent.sh (keep the tab in the foreground).
 *   2. Press F12 -> Console. If asked, type:  allow pasting   and press Enter.
 *   3. Paste this whole file and press Enter. Do not touch the page until "Fatto/Done" is logged.
 *   4. A file named  emergent-completo.txt  is downloaded.
 *
 * Unofficial: it relies on Emergent's current HTML (data-testid attributes) and may break
 * if they change their interface. It only reads what is already on your screen.
 */
(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const MSG = '[data-testid^="agent-message-"]';

  const first = document.querySelector(MSG);
  if (!first) return console.error('No messages found: open the project chat first.');

  // Find the scrollable chat container
  let box = first.parentElement;
  while (box && !(box.scrollHeight > box.clientHeight + 10 &&
         /(auto|scroll)/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
  if (!box) box = document.scrollingElement;

  // Intercept the text Emergent puts on the clipboard (no clipboard permission needed)
  let captured = null;
  const cb = navigator.clipboard;
  const origWrite = cb.writeText.bind(cb);
  cb.writeText = async t => { captured = t; try { return await origWrite(t); } catch (e) {} };

  const seen = new Map();   // message id -> { fn, text, hasBtn }
  const order = [];

  const grabOne = async m => {
    const key = m.id || m.getAttribute('data-testid');
    if (seen.has(key)) return;
    const btn = m.querySelector('[data-testid="message-copy-button"]');
    let text = null;
    if (btn) {
      for (let t = 0; t < 3 && !text; t++) {
        captured = null;
        btn.click();
        for (let i = 0; i < 15 && captured === null; i++) await sleep(50);
        text = captured;
        if (text === null) { try { text = await navigator.clipboard.readText(); } catch (e) {} }
        if (!text || /^Loading\.\.\.$/i.test(text.trim())) { text = null; await sleep(300); }
      }
    }
    seen.set(key, { fn: m.dataset.functionName || '(text)', text, hasBtn: !!btn });
    order.push(key);
  };

  const collect = async () => {
    for (const m of document.querySelectorAll(MSG)) await grabOne(m);
  };

  // 1) Go to the top and wait until the whole history is loaded
  let prevH = -1;
  while (box.scrollHeight !== prevH) {
    prevH = box.scrollHeight;
    box.scrollTop = 0;
    await sleep(700);
  }

  // 2) Scroll down in small steps, collecting messages
  let stuck = 0;
  while (stuck < 3) {
    await collect();
    const before = box.scrollTop;
    box.scrollTop += box.clientHeight * 0.6;
    await sleep(250);
    if (box.scrollTop === before) stuck++; else stuck = 0;
  }
  await collect();

  delete cb.writeText;  // restore the original clipboard behaviour

  // 3) Download
  const text = order.map((k, i) => {
    const x = seen.get(k);
    return `===== #${i + 1} [${x.fn}] ${k} =====\n${x.text ?? '[copy not available]'}`;
  }).join('\n\n');

  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  a.download = 'emergent-completo.txt';
  a.click();

  const kinds = {};
  order.forEach(k => { const f = seen.get(k).fn; kinds[f] = (kinds[f] || 0) + 1; });
  const ok = order.filter(k => seen.get(k).text).length;
  const noBtn = order.filter(k => !seen.get(k).hasBtn).length;
  console.log(`Done: ${order.length} messages | with text: ${ok} | no copy button: ${noBtn} | copy failed: ${order.length - ok - noBtn}`, kinds);
})();
