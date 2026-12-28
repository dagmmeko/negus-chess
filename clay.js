// Shapes the figures away from the page, so the first screen comes up quickly and stays smooth.
importScripts('vendor/three.min.js', 'sculpt.js', 'pieces.js');
onmessage = e => { const [id, k] = e.data; postMessage({ id, k, m: SETS.find(s => s.id === id).make[k]().mesh() }); };
