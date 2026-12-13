import fs from 'node:fs/promises';
import path from 'node:path';
import { startStaticServer } from '../../_shared/http-server.mjs';
import { normalizeError, result } from '../../_shared/assertions.mjs';

function extractLocalReferences(html) {
  const values = [];
  const pattern = /\b(?:src|href)\s*=\s*(["'])(.*?)\1/gi;
  for (const match of html.matchAll(pattern)) {
    const value = String(match[2] || '').trim();
    if (!value || value.startsWith('#') || /^(?:https?:|data:|blob:|mailto:|tel:|javascript:)/i.test(value)) continue;
    const normalized = decodeURIComponent(value.split(/[?#]/, 1)[0]);
    if (normalized && !normalized.startsWith('//')) values.push(normalized);
  }
  return [...new Set(values)];
}

export async function runStaticServerTests(root) {
  const outcomes = [];
  let server;
  const add = (id, passed, summary, details = {}) => outcomes.push(result(id, passed ? 'PASS' : 'FAIL', summary, details));
  try {
    server = await startStaticServer(root);
    const base = server.url;
    const entrypoints = ['index.html', 'terminal.html'];
    const entryContents = new Map();

    for (const entry of entrypoints) {
      const response = await fetch(`${base}/${entry}`, { redirect: 'manual' });
      const body = await response.text();
      entryContents.set(entry, body);
      add(`http:${entry}:served`, response.status === 200 && /text\/html/i.test(response.headers.get('content-type') || '') && body.includes('MUNITOS'),
        `${entry} is served as a complete HTML document over the local HTTP server.`,
        { status: response.status, contentType: response.headers.get('content-type'), bytes: Buffer.byteLength(body) });
    }

    const referenceFailures = [];
    const cssReferenceFailures = [];
    const servedRefs = [];
    const visited = new Set();
    const queue = [];
    for (const [entry, html] of entryContents) {
      for (const ref of extractLocalReferences(html)) queue.push({ from: `${base}/${entry}`, ref, entry, sourceKind: 'html' });
    }
    while (queue.length) {
      const item = queue.shift();
      const target = new URL(item.ref, item.from);
      if (target.origin !== new URL(base).origin) continue;
      const key = target.href;
      if (visited.has(key)) continue;
      visited.add(key);
      const response = await fetch(target, { redirect: 'manual' });
      const contentType = response.headers.get('content-type') || '';
      const body = await response.arrayBuffer();
      const valid = response.status === 200;
      if (!valid) {
        referenceFailures.push({ entry: item.entry, ref: item.ref, status: response.status, sourceKind: item.sourceKind });
        if (item.sourceKind === 'css') cssReferenceFailures.push({ entry: item.entry, ref: item.ref, status: response.status });
      } else {
        servedRefs.push({ entry: item.entry, ref: item.ref, status: response.status, contentType, bytes: body.byteLength, sourceKind: item.sourceKind });
      }
      if (valid && /text\/css/i.test(contentType)) {
        const css = Buffer.from(body).toString('utf8');
        for (const match of css.matchAll(/url\(\s*(?:(['\"])(.*?)\1|([^)]*?))\s*\)/gi)) {
          const ref = String(match[2] ?? match[3] ?? '').trim();
          if (ref && !/^(?:data:|https?:|blob:|#)/i.test(ref)) queue.push({ from: target.href, ref, entry: item.entry, sourceKind: 'css' });
        }
      }
    }
    const servedCssRefs = servedRefs.filter(item => item.sourceKind === 'css');
    add('http:css-url-references', cssReferenceFailures.length === 0,
      cssReferenceFailures.length
        ? `${cssReferenceFailures.length} CSS url() resource(s) failed to load.`
        : `All ${servedCssRefs.length} discovered local CSS url() resources were served successfully${servedCssRefs.length ? '.' : '; no CSS image URLs are required because shell controls use inline SVG.'}`,
      { discovered: servedCssRefs.length + cssReferenceFailures.length, served: servedCssRefs, failures: cssReferenceFailures });

    add('http:entrypoint-local-references', referenceFailures.length === 0 && servedRefs.length > 0,
      referenceFailures.length ? `${referenceFailures.length} local script, stylesheet, image or data reference(s) failed over HTTP.` : `All ${servedRefs.length} local references used by both entrypoints were served successfully.`,
      { servedCount: servedRefs.length, failures: referenceFailures.slice(0, 100) });

    const mimeCases = [
      ['assets/js/system/core.js', /text\/javascript/i],
      ['assets/css/style.css', /text\/css/i],
      ['assets/js/system/vfs.json', /application\/json/i]
    ];
    for (const [relative, pattern] of mimeCases) {
      const response = await fetch(`${base}/${relative}`);
      const body = await response.arrayBuffer();
      const type = response.headers.get('content-type') || '';
      add(`http:mime:${relative}`, response.status === 200 && pattern.test(type) && body.byteLength > 0,
        `${relative} is served with the expected MIME type and non-empty content.`,
        { status: response.status, contentType: type, bytes: body.byteLength });
    }

    const headers = await fetch(`${base}/index.html`);
    add('http:security-headers', headers.headers.get('x-content-type-options') === 'nosniff'
      && headers.headers.get('cache-control') === 'no-store',
    'Static responses include nosniff and no-store headers.',
    { xContentTypeOptions: headers.headers.get('x-content-type-options'), cacheControl: headers.headers.get('cache-control') });

    const head = await fetch(`${base}/terminal.html`, { method: 'HEAD' });
    const headBody = await head.text();
    add('http:head-method', head.status === 200 && headBody.length === 0 && Number(head.headers.get('content-length')) > 0,
      'HEAD returns the same resource metadata without a response body.',
      { status: head.status, bodyBytes: headBody.length, contentLength: head.headers.get('content-length') });

    const post = await fetch(`${base}/index.html`, { method: 'POST', body: 'not allowed' });
    add('http:method-allowlist', post.status === 405 && post.headers.get('allow') === 'GET, HEAD',
      'The static server rejects methods other than GET and HEAD.',
      { status: post.status, allow: post.headers.get('allow') });

    const missing = await fetch(`${base}/__munitos_qa_missing__.txt`);
    add('http:not-found', missing.status === 404,
      'A nonexistent path returns HTTP 404.', { status: missing.status });

    const traversal = await fetch(`${base}/%2e%2e%2f%2e%2e%2fetc%2fpasswd`);
    const traversalBody = await traversal.text();
    add('http:path-traversal-block', [400, 403, 404].includes(traversal.status) && !traversalBody.includes('root:'),
      'Encoded path traversal cannot read files outside the MUNITOS project root.',
      { status: traversal.status, body: traversalBody.slice(0, 200) });

    const directory = await fetch(`${base}/assets/js/`);
    add('http:no-directory-listing', directory.status === 404,
      'Directory requests do not expose a file listing.', { status: directory.status });

    const rootResponse = await fetch(`${base}/`);
    add('http:root-entrypoint', rootResponse.status === 200 && /text\/html/i.test(rootResponse.headers.get('content-type') || ''),
      'The root URL resolves to index.html.', { status: rootResponse.status, contentType: rootResponse.headers.get('content-type') });
  } catch (error) {
    outcomes.push(result('http:server-suite-unexpected-error', 'FAIL', 'Static HTTP server integration tests threw unexpectedly.', { error: normalizeError(error) }));
  } finally {
    try { await server?.close(); } catch (error) {
      outcomes.push(result('http:server-cleanup', 'FAIL', 'The local static HTTP server could not be closed cleanly.', { error: normalizeError(error) }));
    }
  }
  return outcomes;
}
