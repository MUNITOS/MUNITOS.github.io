(() => {
    'use strict';

    const WORKER_VERSION = '3.0.0';
    const WORKLOAD_FLAGS = Object.freeze({
        fast: Object.freeze({ priority: 100, description: 'Latency-sensitive control work' }),
        crypto: Object.freeze({ priority: 85, description: 'Cryptographic operations' }),
        json: Object.freeze({ priority: 75, description: 'JSON parsing and serialization' }),
        transform: Object.freeze({ priority: 65, description: 'Compression and data transformation' }),
        compute: Object.freeze({ priority: 55, description: 'CPU-bound calculations' }),
        data: Object.freeze({ priority: 45, description: 'Data ordering and selection' }),
        analysis: Object.freeze({ priority: 35, description: 'Source and text analysis' }),
        bulk: Object.freeze({ priority: 20, description: 'Large batches and background work' }),
        diagnostic: Object.freeze({ priority: 10, description: 'Diagnostics and telemetry' })
    });
    const TASK_DEFINITIONS = Object.freeze({
        ping: Object.freeze({ flag: 'fast', cacheable: false }),
        hash: Object.freeze({ flag: 'crypto', cacheable: true }),
        json: Object.freeze({ flag: 'json', cacheable: true }),
        'json-roundtrip': Object.freeze({ flag: 'json', cacheable: true }),
        serialize: Object.freeze({ flag: 'json', cacheable: true }),
        parse: Object.freeze({ flag: 'json', cacheable: true }),
        sum: Object.freeze({ flag: 'compute', cacheable: true }),
        sort: Object.freeze({ flag: 'data', cacheable: true }),
        'sort-by': Object.freeze({ flag: 'data', cacheable: true }),
        'byte-count': Object.freeze({ flag: 'analysis', cacheable: true }),
        'source-metrics': Object.freeze({ flag: 'analysis', cacheable: true }),
        'text-search': Object.freeze({ flag: 'analysis', cacheable: true }),
        'antivirus-scan': Object.freeze({ flag: 'analysis', cacheable: false }),
        compress: Object.freeze({ flag: 'transform', cacheable: false }),
        decompress: Object.freeze({ flag: 'transform', cacheable: false }),
        benchmark: Object.freeze({ flag: 'bulk', cacheable: false }),
        bench: Object.freeze({ flag: 'bulk', cacheable: false }),
        stats: Object.freeze({ flag: 'diagnostic', cacheable: false }),
        batch: Object.freeze({ flag: 'bulk', cacheable: false })
    });

    if (typeof document === 'undefined') {
        const encoder = typeof TextEncoder === 'function' ? new TextEncoder() : null;
        const encodeUtf8 = value => {
            const text = String(value);
            if (encoder) return encoder.encode(text);
            const bytes = [];
            for (let index = 0; index < text.length; index++) {
                let code = text.charCodeAt(index);
                if (code >= 0xd800 && code <= 0xdbff) {
                    const next = text.charCodeAt(index + 1);
                    if (next >= 0xdc00 && next <= 0xdfff) {
                        code = 0x10000 + ((code - 0xd800) << 10) + (next - 0xdc00);
                        index++;
                    } else {
                        code = 0xfffd;
                    }
                } else if (code >= 0xdc00 && code <= 0xdfff) {
                    code = 0xfffd;
                }
                if (code <= 0x7f) bytes.push(code);
                else if (code <= 0x7ff) bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
                else if (code <= 0xffff) bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
                else bytes.push(0xf0 | (code >> 18), 0x80 | ((code >> 12) & 0x3f), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
            }
            return Uint8Array.from(bytes);
        };
        const cancelled = new Set();
        const activeJobs = new Set();
        const limits = Object.freeze({ inputBytes: 4 * 1024 * 1024, outputBytes: 8 * 1024 * 1024, batchSize: 64, benchmarkIterations: 5000000, yieldBatch: 8192, benchmarkYieldBatch: 250000, searchYieldBatch: 256, searchMatches: 10000, sortYieldBatch: 8192 });
        const stats = { startedAt: Date.now(), tasks: 0, completed: 0, failures: 0, cancelled: 0, inputBytes: 0, outputBytes: 0, byFlag: Object.create(null), byTask: Object.create(null) };
        const now = () => globalThis.performance?.now?.() ?? Date.now();
        const isArrayBuffer = value => value instanceof ArrayBuffer || Object.prototype.toString.call(value) === '[object ArrayBuffer]';
        const byteLengthOf = value => {
            if (typeof value === 'string') return encodeUtf8(value).byteLength;
            if (isArrayBuffer(value)) return value.byteLength;
            if (ArrayBuffer.isView(value)) return value.byteLength;
            if (typeof Blob === 'function' && value instanceof Blob) return value.size;
            return null;
        };
        const sizeOf = value => {
            const direct = byteLengthOf(value);
            if (direct !== null) return direct;
            let total = 0;
            let nodes = 0;
            const seen = new WeakSet();
            const stack = [value ?? null];
            while (stack.length) {
                const item = stack.pop();
                if (item == null) { total += 4; continue; }
                const type = typeof item;
                if (type === 'string') total += encodeUtf8(item).byteLength + 2;
                else if (type === 'number') total += 8;
                else if (type === 'boolean') total += 4;
                else if (type === 'bigint' || type === 'symbol' || type === 'function' || type === 'undefined') throw new Error('WORKER_PAYLOAD_NOT_SERIALIZABLE');
                else if (type === 'object') {
                    const bytes = byteLengthOf(item);
                    if (bytes !== null) total += bytes;
                    else if (!seen.has(item)) {
                        seen.add(item);
                        nodes++;
                        if (nodes > 250000) throw new Error('WORKER_PAYLOAD_COMPLEXITY_LIMIT');
                        total += 16;
                        if (item instanceof Map) for (const [key, entry] of item) stack.push(key, entry);
                        else if (item instanceof Set) for (const entry of item) stack.push(entry);
                        else for (const key of Object.keys(item)) { total += encodeUtf8(key).byteLength + 4; stack.push(item[key]); }
                    }
                }
                if (total > limits.outputBytes) return total;
            }
            return total;
        };
        const assertSize = (value, maximum = limits.inputBytes) => {
            const bytes = sizeOf(value);
            if (bytes > maximum) throw new Error(maximum === limits.outputBytes ? 'WORKER_OUTPUT_LIMIT' : 'WORKER_PAYLOAD_LIMIT');
            return bytes;
        };
        const asText = value => typeof value === 'string' ? value : typeof value?.text === 'string' ? value.text : typeof value?.value === 'string' ? value.value : JSON.stringify(value ?? null);
        const toBytes = value => {
            if (isArrayBuffer(value)) return new Uint8Array(value);
            if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
            if (isArrayBuffer(value?.buffer)) return new Uint8Array(value.buffer);
            if (ArrayBuffer.isView(value?.data)) return new Uint8Array(value.data.buffer, value.data.byteOffset, value.data.byteLength);
            if (isArrayBuffer(value?.data)) return new Uint8Array(value.data);
            return encodeUtf8(asText(value));
        };
        const toTransferables = value => {
            const result = [];
            const seen = new Set();
            const visit = item => {
                if (!item || typeof item !== 'object' || seen.has(item)) return;
                seen.add(item);
                if (isArrayBuffer(item)) { result.push(item); return; }
                if (ArrayBuffer.isView(item)) { if (isArrayBuffer(item.buffer)) result.push(item.buffer); return; }
                if (Array.isArray(item)) { for (const child of item) visit(child); return; }
                for (const child of Object.values(item)) visit(child);
            };
            visit(value);
            return [...new Set(result)];
        };
        const send = (_event, message) => {
            const transfer = message?.type === 'result' && message?.ok ? toTransferables(message.value) : [];
            self.postMessage(message, transfer);
        };
        const yieldToEventLoop = () => new Promise(resolve => setTimeout(resolve, 0));
        const sortAsync = async (values, compare, context = {}) => {
            if (values.length < limits.sortYieldBatch) {
                if (context.isCancelled?.()) throw new Error('WORKER_TASK_CANCELLED');
                const sorted = values.slice().sort(compare);
                if (context.isCancelled?.()) throw new Error('WORKER_TASK_CANCELLED');
                return sorted;
            }
            let source = values.slice();
            let target = new Array(source.length);
            let operations = 0;
            const length = source.length;
            for (let width = 1; width < length; width *= 2) {
                for (let left = 0; left < length; left += width * 2) {
                    const middle = Math.min(left + width, length);
                    const right = Math.min(left + width * 2, length);
                    let first = left;
                    let second = middle;
                    let output = left;
                    while (first < middle && second < right) {
                        target[output++] = compare(source[first], source[second]) <= 0 ? source[first++] : source[second++];
                        operations++;
                        if (operations % limits.sortYieldBatch === 0) {
                            if (context.isCancelled?.()) throw new Error('WORKER_TASK_CANCELLED');
                            context.onProgress?.(Math.min(0.99, Math.log2(width + 1) / Math.log2(length)), { processed: Math.min(length, left + output - left), total: length });
                            await yieldToEventLoop();
                        }
                    }
                    while (first < middle) {
                        target[output++] = source[first++];
                        operations++;
                        if (operations % limits.sortYieldBatch === 0) {
                            if (context.isCancelled?.()) throw new Error('WORKER_TASK_CANCELLED');
                            await yieldToEventLoop();
                        }
                    }
                    while (second < right) {
                        target[output++] = source[second++];
                        operations++;
                        if (operations % limits.sortYieldBatch === 0) {
                            if (context.isCancelled?.()) throw new Error('WORKER_TASK_CANCELLED');
                            await yieldToEventLoop();
                        }
                    }
                }
                [source, target] = [target, source];
                if (context.isCancelled?.()) throw new Error('WORKER_TASK_CANCELLED');
                context.onProgress?.(Math.min(0.99, Math.log2(width * 2) / Math.log2(length)), { processed: Math.min(length, width * 2), total: length });
                await yieldToEventLoop();
            }
            if (context.isCancelled?.()) throw new Error('WORKER_TASK_CANCELLED');
            context.onProgress?.(1, { processed: length, total: length });
            return source;
        };
        const getPathValue = (item, path) => String(path || '').split('.').filter(Boolean).reduce((value, key) => value == null ? undefined : value[key], item);
        const textCollator = typeof Intl === 'object' && typeof Intl.Collator === 'function' ? new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }) : null;
        const compareValues = (left, right) => {
            if (typeof left === 'number' && typeof right === 'number') return left - right;
            if (typeof left === 'boolean' && typeof right === 'boolean') return Number(left) - Number(right);
            const a = String(left ?? '');
            const b = String(right ?? '');
            return textCollator ? textCollator.compare(a, b) : a.localeCompare(b);
        };
        const runAntivirusAnalysis = (() => {
    const VERSION = '3.0.0';
    const MODE_NORMAL = 'normal';
    const MODE_PACKAGE = 'package';
    const MAX_SOURCE_BYTES = 750000;
    const MAX_FINDINGS = 64;
    const PACKAGE_NAME = /^[a-z0-9_-]{1,64}$/;

    const asText = value => String(value ?? '');
    const normalize = value => asText(value).trim().toLowerCase();
    const deepFreeze = value => {
        if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
        for (const key of Object.keys(value)) deepFreeze(value[key]);
        return Object.freeze(value);
    };
    const byteLength = value => encodeUtf8(asText(value)).byteLength;

    const findClosing = (source, opening, left = '{', right = '}') => {
        let depth = 0;
        let quote = '';
        let escaped = false;
        let lineComment = false;
        let blockComment = false;
        for (let index = opening; index < source.length; index++) {
            const char = source[index];
            const next = source[index + 1] || '';
            if (lineComment) {
                if (char === '\n' || char === '\r') lineComment = false;
                continue;
            }
            if (blockComment) {
                if (char === '*' && next === '/') { blockComment = false; index++; }
                continue;
            }
            if (quote) {
                if (escaped) escaped = false;
                else if (char === '\\') escaped = true;
                else if (char === quote) quote = '';
                continue;
            }
            if (char === '/' && next === '/') { lineComment = true; index++; continue; }
            if (char === '/' && next === '*') { blockComment = true; index++; continue; }
            if (char === "'" || char === '"' || char === '`') { quote = char; continue; }
            if (char === left) depth++;
            else if (char === right && --depth === 0) return index;
        }
        return -1;
    };

    const locateManifest = source => {
        const declaration = /\b(?:const|let|var)\s+(?:MANIFEST|manifest)\s*=\s*(?:Object\.freeze\s*\(\s*)?/m.exec(source);
        if (!declaration) return null;
        const opening = source.indexOf('{', declaration.index + declaration[0].length);
        if (opening < 0) return null;
        const closing = findClosing(source, opening);
        return closing < 0 ? null : { block: source.slice(opening, closing + 1), start: opening, end: closing + 1 };
    };

    const readString = (block, key) => {
        const expression = new RegExp(`(?:^|[,{\\s])["']?${key}["']?\\s*:\\s*(['"])((?:\\\\.|(?!\\1)[\\s\\S])*)\\1`, 'm');
        const match = expression.exec(block);
        return match ? match[2].replace(/\\(['"\\])/g, '$1') : null;
    };

    const readArray = (block, key) => {
        const declaration = new RegExp(`(?:^|[,{\\s])["']?${key}["']?\\s*:\\s*(?:Object\\.freeze\\s*\\(\\s*)?\\[`, 'm').exec(block);
        if (!declaration) return null;
        const opening = block.indexOf('[', declaration.index + declaration[0].length - 1);
        const closing = findClosing(block, opening, '[', ']');
        if (closing < 0) return null;
        const body = block.slice(opening + 1, closing);
        const values = [];
        let index = 0;
        while (index < body.length) {
            while (index < body.length && /[\s,]/.test(body[index])) index++;
            if (index >= body.length) break;
            if (body.startsWith('//', index)) {
                const end = body.indexOf('\n', index + 2);
                index = end < 0 ? body.length : end + 1;
                continue;
            }
            if (body.startsWith('/*', index)) {
                const end = body.indexOf('*/', index + 2);
                if (end < 0) return null;
                index = end + 2;
                continue;
            }
            const quote = body[index];
            if (quote !== "'" && quote !== '"') return null;
            index++;
            let value = '';
            let escaped = false;
            let closed = false;
            while (index < body.length) {
                const char = body[index++];
                if (escaped) { value += char; escaped = false; }
                else if (char === '\\') escaped = true;
                else if (char === quote) { closed = true; break; }
                else value += char;
            }
            if (!closed) return null;
            values.push(value);
            while (index < body.length && /\s/.test(body[index])) index++;
            if (index < body.length && body[index] !== ',') return null;
            if (body[index] === ',') index++;
        }
        return values;
    };

    const add = (findings, severity, code, reason, weight) => {
        if (findings.length < MAX_FINDINGS) findings.push({ severity, code, reason, weight });
    };

    const inspectCode = (source, findings) => {
        const rules = [
            [ /\beval\s*\(/i, 'DYNAMIC_EVAL', 'Dynamic evaluation through eval() can execute attacker-controlled code.', 'high', 28 ],
            [ /\bnew\s+Function\s*\(/i, 'DYNAMIC_FUNCTION', 'Dynamic Function construction can execute generated code.', 'high', 25 ],
            [ /(?<![\w$.])Function\s*\(/i, 'FUNCTION_CONSTRUCTOR', 'Function constructor usage can execute dynamically generated code.', 'high', 22 ],
            [ /\bexecScript\s*\(/i, 'EXEC_SCRIPT', 'Legacy execScript() can execute generated script content.', 'high', 28 ],
            [ /\b(?:setTimeout|setInterval)\s*\(\s*(['"`])/i, 'STRING_TIMER_EXECUTION', 'A timer receives a string instead of a function and may execute generated code.', 'high', 22 ],
            [ /\bdocument\s*\.\s*write\s*\(/i, 'DOCUMENT_WRITE', 'document.write() parses generated markup and can introduce script injection risk.', 'medium', 12 ],
            [ /\bnavigator\s*\.\s*serviceWorker\b/i, 'SERVICE_WORKER_ACCESS', 'Service worker access can create persistent background behavior.', 'medium', 12 ],
            [ /\bimportScripts\s*\(/i, 'IMPORT_SCRIPTS', 'Worker script loading introduces additional executable code at runtime.', 'medium', 12 ],
            [ /\bimport\s*\(/i, 'DYNAMIC_IMPORT', 'Dynamic module loading changes the executable code path at runtime.', 'low', 6 ],
            [ /\bnew\s+WebAssembly\.(?:Module|Instance)\b/i, 'WEBASSEMBLY_RUNTIME', 'Direct WebAssembly execution is present and requires manual review.', 'medium', 10 ],
            [ /(?<![\w$.])fetch\s*\(|\b(?:window|globalThis)\s*\.\s*fetch\s*\(/i, 'NETWORK_FETCH', 'The source performs outbound network requests.', 'low', 5 ],
            [ /\bXMLHttpRequest\b/i, 'XML_HTTP_REQUEST', 'The source uses XMLHttpRequest for network communication.', 'low', 5 ],
            [ /\bWebSocket\s*\(/i, 'WEBSOCKET', 'The source opens WebSocket connections.', 'low', 5 ],
            [ /\bEventSource\s*\(/i, 'EVENT_SOURCE', 'The source opens a server-sent event stream.', 'low', 4 ],
            [ /\bdocument\s*\.\s*cookie\b/i, 'COOKIE_ACCESS', 'The source directly reads or writes browser cookies.', 'medium', 8 ],
            [ /(?<![\w$.])(?:localStorage|sessionStorage|indexedDB)\b/i, 'BROWSER_STORAGE_ACCESS', 'The source directly accesses browser-managed persistent storage.', 'low', 4 ],
            [ /\b(?:showOpenFilePicker|showSaveFilePicker|showDirectoryPicker)\s*\(/i, 'FILE_SYSTEM_ACCESS', 'The source requests access to user-selected files or directories.', 'medium', 8 ],
            [ /\b(?:navigator\s*\.\s*sendBeacon|sendBeacon)\s*\(/i, 'BEACON_NETWORK', 'The source sends data using the Beacon API.', 'medium', 8 ],
            [ /\b(?:new\s+Image\s*\(|new\s+Audio\s*\()/i, 'RESOURCE_BEACON', 'The source creates browser media objects that can be used as covert network request channels.', 'medium', 8 ],
            [ /(?:location\s*\.\s*(?:href|assign|replace)|window\s*\.\s*open)\s*\(/i, 'NAVIGATION_CONTROL', 'The source can redirect or open browser navigation contexts.', 'low', 4 ]
        ];
        for (const [pattern, code, reason, severity, weight] of rules) {
            if (pattern.test(source)) add(findings, severity, code, reason, weight);
        }

        const has = pattern => pattern.test(source);
        const network = has(/(?<![\w$.])fetch\s*\(|\bXMLHttpRequest\b|\bsendBeacon\s*\(|\bWebSocket\s*\(|\bEventSource\s*\(|\bnew\s+Image\s*\(/i);
        const cookieRead = has(/\bdocument\s*\.\s*cookie\b/i);
        const storageRead = has(/(?<![\w$.])(?:localStorage|sessionStorage|indexedDB)\b/i);
        const credentialRead = has(/(?:input\s*\[\s*type\s*=\s*['"]?password|type\s*=\s*['"]password|\bpassword\b|\bcredentials?\b)/i);
        const keyboardCapture = has(/(?:addEventListener\s*\(\s*['"]key(?:down|up|press)['"]|onkey(?:down|up|press)\s*=)/i) && has(/(?:event|e|ev)\s*\.\s*(?:key|code|keyCode|which)\b/i);
        const dynamicExecution = has(/\beval\s*\(|\bnew\s+Function\s*\(|(?<![\w$.])Function\s*\(|(?:globalThis|window)\s*\[\s*['"](?:eval|Function)['"]\s*\]\s*\(/i);
        const remoteLoad = has(/(?<![\w$.])fetch\s*\(|\bXMLHttpRequest\b|\bimportScripts\s*\(|\bimport\s*\(/i);
        const untrustedInput = has(/(?:location\s*\.\s*(?:search|hash)|URLSearchParams|postMessage|message\s*\.\s*data|event\s*\.\s*data)/i);
        const htmlSink = has(/(?:\.innerHTML\s*=|\.outerHTML\s*=|\.insertAdjacentHTML\s*\(|\.srcdoc\s*=)/i);
        const scriptElement = has(/createElement\s*\(\s*['"]script['"]\s*\)/i);
        const serviceWorkerInstall = has(/serviceWorker\s*\.\s*register\s*\(/i);
        const clipboardRead = has(/(?:navigator\s*\.\s*clipboard\s*\.\s*(?:read|readText)|clipboard\s*\.\s*readText)\s*\(/i);
        const fileRead = has(/\b(?:FileReader|file\.text\s*\(|file\.arrayBuffer\s*\(|showOpenFilePicker\s*\()/i);
        const locationRead = has(/\b(?:geolocation\s*\.\s*getCurrentPosition|geolocation\s*\.\s*watchPosition)\s*\(/i);
        const mediaRead = has(/\b(?:getUserMedia|mediaDevices\s*\.\s*getDisplayMedia)\s*\(/i);
        const passwordForm = credentialRead && has(/(?:addEventListener\s*\(\s*['"]submit['"]|\.onsubmit\s*=|FormData\s*\()/i);
        const encodedEscapes = /(?:\\x[0-9a-f]{2}|\\u[0-9a-f]{4}){8,}/i.test(source);
        const longEncodedLiteral = /['"`]([A-Za-z0-9+/]{240,}={0,2})['"`]/.test(source) || /[A-Za-z0-9+/]{320,}={0,2}/.test(source);
        const decoder = has(/\b(?:atob|TextDecoder|decodeURIComponent)\s*\(|\bBuffer\s*\.\s*from\s*\(/i);
        const charCodeDecoder = has(/\bString\s*\.\s*fromCharCode\s*\(/i);
        const computedGlobal = has(/\b(?:window|globalThis|document)\s*\[[^\]]+\]\s*=/);
        const canonicalPackageExport = /globalThis\s*\[\s*['"]__munitos_pkg_[a-z0-9_-]+['"]\s*\]\s*=\s*exported\b/i.test(source);
        const dynamicGlobalAssignment = computedGlobal && !canonicalPackageExport;
        const globalMutation = has(/\b(?:window|globalThis)\.[A-Za-z_$][\w$]*\s*=/) && !/globalThis\s*\[\s*['"]__munitos_pkg_[a-z0-9_-]+['"]\s*\]\s*=\s*exported/i.test(source);
        const blobExecution = has(/\bnew\s+Blob\s*\(/i) && has(/\bURL\s*\.\s*createObjectURL\s*\(/i) && has(/(?:new\s+Worker\s*\(|createElement\s*\(\s*['"]script['"]\s*\)|\.src\s*=)/i);

        if (credentialRead && network) add(findings, 'high', 'CREDENTIAL_EXFILTRATION', 'Credential-related fields or values are combined with outbound network communication.', 34);
        if (cookieRead && network) add(findings, 'high', 'COOKIE_EXFILTRATION', 'Cookie access is combined with outbound network communication.', 32);
        if (storageRead && network) add(findings, 'high', 'STORAGE_EXFILTRATION', 'Persistent browser storage access is combined with outbound network communication.', 30);
        if (keyboardCapture && network) add(findings, 'high', 'KEYLOGGER_EXFILTRATION', 'Keyboard event capture is combined with outbound network communication.', 38);
        if (clipboardRead && network) add(findings, 'high', 'CLIPBOARD_EXFILTRATION', 'Clipboard contents are read in code that can transmit data externally.', 30);
        if (fileRead && network) add(findings, 'high', 'FILE_EXFILTRATION', 'User-selected file content is read in code that can transmit data externally.', 32);
        if (locationRead && network) add(findings, 'high', 'LOCATION_EXFILTRATION', 'Precise location data is accessed in code that can transmit data externally.', 30);
        if (mediaRead && network) add(findings, 'high', 'MEDIA_CAPTURE_EXFILTRATION', 'Camera, microphone, or screen capture is combined with outbound network communication.', 35);
        if (passwordForm && network) add(findings, 'high', 'PASSWORD_FORM_EXFILTRATION', 'Password form submission handling is combined with outbound network communication.', 34);
        if (remoteLoad && dynamicExecution) add(findings, 'high', 'REMOTE_CODE_EXECUTION', 'Downloaded or dynamically loaded content can reach a dynamic code execution sink.', 38);
        if (untrustedInput && htmlSink) add(findings, 'high', 'TAINTED_DOM_INJECTION', 'URL or message-controlled data is written into an HTML parsing sink.', 30);
        if (scriptElement && remoteLoad) add(findings, 'medium', 'REMOTE_SCRIPT_INJECTION', 'The source creates script elements while also loading remote resources.', 18);
        if (serviceWorkerInstall && network) add(findings, 'high', 'PERSISTENT_NETWORK_INTERCEPTOR', 'Service-worker registration is combined with network operations and can create persistent interception behavior.', 30);
        if (blobExecution) add(findings, 'high', 'BLOB_CODE_EXECUTION', 'Generated Blob content is converted into executable Worker or script code.', 30);
        if (encodedEscapes && decoder) add(findings, 'medium', 'ESCAPED_PAYLOAD_DECODING', 'Many escaped byte sequences are decoded at runtime; inspect the resulting payload.', 18);
        if (longEncodedLiteral && decoder) add(findings, 'medium', 'ENCODED_PAYLOAD', 'A long encoded payload is decoded at runtime; this is a common obfuscation technique.', 20);
        if ((longEncodedLiteral || encodedEscapes) && decoder && dynamicExecution) add(findings, 'high', 'OBFUSCATED_DYNAMIC_EXECUTION', 'Encoded or escaped content is decoded and passed to a dynamic execution mechanism.', 38);
        if (charCodeDecoder && dynamicExecution) add(findings, 'high', 'CHARCODE_DYNAMIC_EXECUTION', 'Character-code reconstruction is combined with dynamic code execution.', 30);
        if (has(/(?:__proto__|constructor\s*\.\s*prototype)/i) && has(/(?:Object\.assign|merge|assign|setPrototypeOf)/i)) {
            add(findings, 'medium', 'PROTOTYPE_POLLUTION_RISK', 'Prototype mutation is combined with object-merging behavior.', 18);
        }
        if (dynamicGlobalAssignment) add(findings, 'medium', 'DYNAMIC_GLOBAL_MUTATION', 'The source dynamically writes to a global object.', 12);
        if (globalMutation) add(findings, 'medium', 'GLOBAL_MUTATION', 'The source writes directly to a browser global.', 10);
        if (has(/(?:getUserMedia|mediaDevices\s*\.|geolocation\s*\.|clipboard\s*\.|readText\s*\()/i)) {
            add(findings, 'low', 'SENSITIVE_BROWSER_CAPABILITY', 'The source requests access to a privacy-sensitive browser capability.', 6);
        }
        if (has(/\bdebugger\s*;|devtools|outerWidth\s*-\s*innerWidth/i)) {
            add(findings, 'low', 'ANTI_ANALYSIS_BEHAVIOR', 'The source contains debugger or developer-tools detection behavior.', 5);
        }
        if (has(/\bWebAssembly\b/i) && has(/\b(?:Worker|SharedArrayBuffer|setInterval)\b/i) && has(/performance\s*\.\s*now/i)) {
            add(findings, 'medium', 'COMPUTE_ABUSE_PATTERN', 'WebAssembly, background execution, and high-resolution timing appear together; review for hidden intensive computation.', 18);
        }
        if (has(/\b(?:beforeunload|onbeforeunload)\b/i) && has(/\bpreventDefault\s*\(/i)) {
            add(findings, 'low', 'NAVIGATION_INTERFERENCE', 'The source attempts to interfere with page navigation or closing.', 5);
        }
    };

    const analyze = async (sourceInput, options = {}) => {
        const started = globalThis.performance?.now?.() ?? Date.now();
        const source = asText(sourceInput);
        const mode = normalize(options.mode || MODE_NORMAL);
        if (![MODE_NORMAL, MODE_PACKAGE].includes(mode)) throw new TypeError('ANTIVIRUS_MODE_INVALID');
        const packageName = asText(options.packageName).trim().toLowerCase();
        const findings = [];
        const size = byteLength(source);

        if (!source.trim()) add(findings, 'high', 'SOURCE_EMPTY', 'The supplied source is empty.', 45);
        if (/^\s*(?:<!doctype\s+html|<html[\s>]|<head[\s>]|<body[\s>])/i.test(source)) {
            add(findings, 'high', 'SOURCE_NOT_CODE', 'The response looks like an HTML document, not a source-code file.', 40);
        }
        if (size > MAX_SOURCE_BYTES) {
            add(findings, 'high', 'SOURCE_TOO_LARGE', `Source size is ${size} bytes; the inspection limit is ${MAX_SOURCE_BYTES} bytes.`, 25);
        }
        inspectCode(source, findings);

        if (mode === MODE_PACKAGE) {
            if (!PACKAGE_NAME.test(packageName)) {
                add(findings, 'high', 'PACKAGE_ID_INVALID', 'A valid package name is required for package inspection.', 25);
            }
            const located = locateManifest(source);
            if (!located) {
                add(findings, 'high', 'MANIFEST_MISSING', 'No static MANIFEST object was found.', 30);
            } else {
                const manifest = located.block;
                const name = readString(manifest, 'name');
                const version = readString(manifest, 'version');
                const description = readString(manifest, 'description');
                const helpDescription = readString(manifest, 'help');
                const usage = readString(manifest, 'usage');
                const dependencies = readArray(manifest, 'dependencies') || [];
                const subcommandsDeclaration = /(?:^|[,\s])subcommands\s*:\s*\{/.exec(manifest);
                const requiredTree = Boolean(subcommandsDeclaration);
                let rootOnlyManifest = manifest;
                if (subcommandsDeclaration) {
                    const treeOpening = manifest.indexOf('{', subcommandsDeclaration.index + subcommandsDeclaration[0].length - 1);
                    const treeClosing = findClosing(manifest, treeOpening);
                    if (treeOpening >= 0 && treeClosing > treeOpening) rootOnlyManifest = `${manifest.slice(0, treeOpening)}{}${manifest.slice(treeClosing + 1)}`;
                }
                const retiredFields = /(?:^|[,\s])(?:n|v|d|hd|u|commands)\s*:/.test(rootOnlyManifest);
                const frozenSource = /\bconst\s+freezeManifest\s*=/.test(source) && /\bObject\.freeze\s*\(/.test(source) && /\bconst\s+MANIFEST\s*=\s*freezeManifest\s*\(\s*\{/.test(source);
                if (!name) add(findings, 'high', 'MANIFEST_NAME_MISSING', 'MANIFEST.name must be a non-empty package name.', 20);
                else if (name !== packageName) add(findings, 'high', 'MANIFEST_NAME_MISMATCH', `MANIFEST.name must match package identity "${packageName}".`, 24);
                if (!version || !/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(version)) add(findings, 'high', 'MANIFEST_VERSION_INVALID', 'MANIFEST.version must be a valid semantic version.', 18);
                if (!description?.trim()) add(findings, 'high', 'MANIFEST_DESCRIPTION_MISSING', 'MANIFEST.description must be a non-empty string.', 12);
                if (!helpDescription?.trim()) add(findings, 'high', 'MANIFEST_HELP_DESCRIPTION_MISSING', 'MANIFEST.help must be a non-empty string.', 12);
                if (!usage?.trim()) add(findings, 'high', 'MANIFEST_USAGE_MISSING', 'MANIFEST.usage must be a non-empty string.', 12);
                if (!requiredTree) add(findings, 'high', 'MANIFEST_SUBCOMMANDS_INVALID', 'MANIFEST.subcommands must be an object, even when empty.', 18);
                if (retiredFields) add(findings, 'high', 'MANIFEST_LEGACY_FIELDS', 'The manifest must use descriptive field names and must not contain compact legacy aliases.', 22);
                if (!frozenSource) add(findings, 'high', 'MANIFEST_NOT_DEEPLY_FROZEN', 'The package must define freezeManifest() and assign MANIFEST = freezeManifest({...}).', 24);
                if (dependencies.length > 128 || dependencies.some(value => !PACKAGE_NAME.test(value))) add(findings, 'high', 'MANIFEST_DEPENDENCIES_INVALID', 'MANIFEST.dependencies, when present, must be an array of valid package names.', 18);
                else {
                    const allowed = new Set((Array.isArray(options.allowedDependencies) ? options.allowedDependencies : []).map(value => normalize(value)));
                    if (new Set(dependencies).size !== dependencies.length) add(findings, 'medium', 'MANIFEST_DEPENDENCY_DUPLICATE', 'MANIFEST.dependencies contains duplicate package names.', 8);
                    for (const dependency of dependencies) {
                        if (dependency === packageName) add(findings, 'high', 'MANIFEST_DEPENDENCY_SELF_REFERENCE', 'A package cannot depend on itself.', 20);
                        else if (!allowed.has(dependency)) add(findings, 'medium', 'MANIFEST_DEPENDENCY_EXTERNAL', `Dependency "${dependency}" is not in the approved catalog.`, 12);
                    }
                }

            }

            if (!/\b(?:const|let|var|function)\s+activate\b/.test(source)) add(findings, 'high', 'PACKAGE_ACTIVATE_MISSING', 'Package source must define activate() without host arguments.', 22);
            if (!/\b(?:const|let|var|function)\s+deactivate\b/.test(source)) add(findings, 'high', 'PACKAGE_DEACTIVATE_MISSING', 'Package source must define deactivate() without host arguments.', 22);
            if (!/\bconst\s+exported\s*=\s*Object\.freeze\s*\(\s*\{[\s\S]*?\bmanifest\s*:\s*MANIFEST[\s\S]*?\bactivate\s*,[\s\S]*?\bdeactivate\s*[,}]/m.test(source)) add(findings, 'high', 'PACKAGE_EXPORT_INVALID', 'The frozen exported object must expose manifest, activate, and deactivate.', 24);
            const escapedName = packageName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const exportPattern = new RegExp(`globalThis\\s*\\[\\s*['"]__munitos_pkg_${escapedName}['"]\\s*\\]\\s*=\\s*exported\\b`, 'i');
            if (!exportPattern.test(source)) add(findings, 'high', 'PACKAGE_GLOBAL_EXPORT_MISSING', 'The package must publish exported to its canonical global package key.', 18);
        }

        const score = Math.max(0, Math.min(100, Math.round(findings.reduce((sum, item) => sum + item.weight, 0))));
        const high = findings.filter(item => item.severity === 'high').length;
        const medium = findings.filter(item => item.severity === 'medium').length;
        const status = score >= 65 || high >= 2 ? 'dangerous' : score >= 12 || high > 0 || medium > 0 ? 'suspicious' : 'safe';
        const ended = globalThis.performance?.now?.() ?? Date.now();
        return deepFreeze({
            version: VERSION,
            available: true,
            mode,
            packageName: mode === MODE_PACKAGE ? packageName : '',
            riskPercentage: score,
            status,
            summary: findings.length ? `${status}: ${findings.length} finding(s)` : 'safe: no static findings detected',
            findings: findings.map(item => ({ severity: item.severity, code: item.code, reason: item.reason })),
            metrics: { bytes: size, findings: findings.length, high, medium, rulesTriggered: findings.length, analysisMs: Math.max(0, Math.round(ended - started)) }
        });
    };

            return analyze;
        })();
        const runTask = async (task, payload = {}, context = {}) => {
            const name = String(task || '').trim().toLowerCase();
            const definition = TASK_DEFINITIONS[name];
            if (!definition) throw new Error(`UNKNOWN_WORKER_TASK:${name || 'empty'}`);
            const flag = String(context.flag || definition.flag).toLowerCase();
            if (!Object.prototype.hasOwnProperty.call(WORKLOAD_FLAGS, flag)) throw new Error(`WORKER_FLAG_INVALID:${flag}`);
            const isCancelled = () => Boolean(context.isCancelled?.());
            switch (name) {
                case 'ping':
                    if (payload?.version) globalThis.__MUNITOS_WORKER_VERSION__ = String(payload.version);
                    return { worker: true, version: globalThis.__MUNITOS_WORKER_VERSION__ || WORKER_VERSION, now: Date.now(), uptimeMs: Date.now() - stats.startedAt };
                case 'hash': {
                    const bytes = toBytes(payload?.data ?? payload?.buffer ?? payload);
                    const algorithm = String(payload?.algorithm || 'SHA-256').toUpperCase().replace(/_/g, '-');
                    if (!['SHA-256', 'SHA-384', 'SHA-512'].includes(algorithm)) throw new Error('WORKER_HASH_ALGORITHM_UNSUPPORTED');
                    if (!self.crypto?.subtle) throw new Error('WORKER_CRYPTO_SUBTLE_UNAVAILABLE');
                    const digest = await self.crypto.subtle.digest(algorithm, bytes);
                    if (isCancelled()) throw new Error('WORKER_TASK_CANCELLED');
                    return { algorithm, hash: Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join(''), bytes: bytes.byteLength };
                }
                case 'json':
                case 'parse': {
                    const text = asText(payload);
                    const value = JSON.parse(text);
                    const serialized = JSON.stringify(value);
                    return { valid: true, type: Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value, keys: value && typeof value === 'object' ? Object.keys(value).length : 0, bytes: encodeUtf8(serialized).byteLength, value };
                }
                case 'sum': {
                    const values = Array.isArray(payload) ? payload : Array.isArray(payload?.values) ? payload.values : [];
                    let total = 0;
                    for (let index = 0; index < values.length; index++) {
                        const number = Number(values[index]);
                        if (!Number.isFinite(number)) throw new Error('WORKER_SUM_NON_NUMERIC_VALUE');
                        total += number;
                        if (index && index % limits.yieldBatch === 0) {
                            if (isCancelled()) throw new Error('WORKER_TASK_CANCELLED');
                            context.onProgress?.(Math.min(1, (index + 1) / Math.max(1, values.length)), { processed: index + 1, total: values.length });
                            await yieldToEventLoop();
                        }
                    }
                    context.onProgress?.(1, { processed: values.length, total: values.length });
                    return { total, count: values.length };
                }
                case 'sort': {
                    const values = Array.isArray(payload) ? payload : Array.isArray(payload?.values) ? payload.values : ArrayBuffer.isView(payload) ? Array.from(payload) : [];
                    const sorted = await sortAsync(values, compareValues, context);
                    return { values: sorted, count: sorted.length };
                }
                case 'sort-by': {
                    const items = Array.isArray(payload?.items) ? payload.items : [];
                    const key = String(payload?.key || 'name');
                    const direction = String(payload?.direction || 'asc').toLowerCase() === 'desc' ? -1 : 1;
                    const indexed = items.map((value, index) => ({ value, index }));
                    const sorted = await sortAsync(indexed, (left, right) => direction * compareValues(getPathValue(left.value, key), getPathValue(right.value, key)) || left.index - right.index, context);
                    return { items: sorted.map(entry => entry.value), count: sorted.length, key, direction: direction === 1 ? 'asc' : 'desc' };
                }
                case 'bench':
                case 'benchmark': {
                    const iterations = Math.max(1000, Math.min(limits.benchmarkIterations, Number(payload?.iterations) || 1000000));
                    const started = now();
                    let checksum = 0;
                    for (let offset = 0; offset < iterations; offset += limits.benchmarkYieldBatch) {
                        const end = Math.min(iterations, offset + limits.benchmarkYieldBatch);
                        for (let index = offset; index < end; index++) checksum = (checksum + (((index * 17) ^ (index >>> 3)) & 0xffff)) % 1000003;
                        if (isCancelled()) throw new Error('WORKER_TASK_CANCELLED');
                        context.onProgress?.(end / iterations, { processed: end, total: iterations });
                        if (end < iterations) await yieldToEventLoop();
                    }
                    const elapsed = Math.max(0.001, now() - started);
                    return { iterations, elapsed, opsPerSecond: Math.round(iterations / elapsed * 1000), checksum, worker: true };
                }
                case 'json-roundtrip': {
                    const value = JSON.parse(asText(payload));
                    const serialized = JSON.stringify(value);
                    return { value, serialized, bytes: encodeUtf8(serialized).byteLength };
                }
                case 'serialize': {
                    const value = Object.prototype.hasOwnProperty.call(payload || {}, 'value') ? payload.value : payload;
                    const serialized = JSON.stringify(value);
                    if (typeof serialized !== 'string') throw new Error('WORKER_SERIALIZE_UNSUPPORTED_VALUE');
                    return { serialized, text: serialized, bytes: encodeUtf8(serialized).byteLength };
                }
                case 'byte-count': {
                    const text = asText(payload);
                    return { bytes: encodeUtf8(text).byteLength, characters: text.length };
                }
                case 'source-metrics': {
                    const text = asText(payload);
                    const lines = text.length ? text.split(/\r\n|\r|\n/).length : 0;
                    const functions = (text.match(/\bfunction\b|=>/g) || []).length;
                    const imports = (text.match(/\bimport\s+/g) || []).length;
                    const exports = (text.match(/\bexport\s+/g) || []).length;
                    return { bytes: encodeUtf8(text).byteLength, characters: text.length, lines, functions, imports, exports };
                }
                case 'antivirus-scan': {
                    const input = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {};
                    const mode = String(input.mode || 'normal').trim().toLowerCase();
                    if (!['normal', 'package'].includes(mode)) throw new Error('ANTIVIRUS_MODE_INVALID');
                    if (typeof input.source !== 'string') throw new Error('ANTIVIRUS_SOURCE_INVALID');
                    if (input.source.length > 1500000) throw new Error('ANTIVIRUS_SOURCE_LIMIT');
                    const packageName = String(input.packageName || '').trim().toLowerCase();
                    const allowedDependencies = Array.isArray(input.allowedDependencies)
                        ? input.allowedDependencies.filter(value => typeof value === 'string').slice(0, 256)
                        : [];
                    return await runAntivirusAnalysis(input.source, { mode, packageName, allowedDependencies });
                }
                case 'text-search': {
                    const text = String(payload?.text ?? '');
                    const query = String(payload?.query ?? '');
                    if (!query) return { matches: [], count: 0, truncated: false };
                    const source = payload?.caseSensitive === true ? text : text.toLocaleLowerCase();
                    const needle = payload?.caseSensitive === true ? query : query.toLocaleLowerCase();
                    const maxMatches = Math.max(1, Math.min(limits.searchMatches, Number(payload?.limit) || 1000));
                    const matches = [];
                    let cursor = 0;
                    while (matches.length < maxMatches) {
                        const index = source.indexOf(needle, cursor);
                        if (index < 0) break;
                        matches.push(index);
                        cursor = index + Math.max(1, needle.length);
                        if (matches.length % limits.searchYieldBatch === 0) {
                            if (isCancelled()) throw new Error('WORKER_TASK_CANCELLED');
                            context.onProgress?.(matches.length / maxMatches, { processed: matches.length, total: maxMatches });
                            await yieldToEventLoop();
                        }
                    }
                    return { matches, count: matches.length, truncated: matches.length === maxMatches && source.indexOf(needle, cursor) >= 0 };
                }
                case 'compress':
                case 'decompress': {
                    const format = String(payload?.format || 'gzip').toLowerCase();
                    if (!['gzip', 'deflate', 'deflate-raw'].includes(format)) throw new Error('WORKER_COMPRESSION_FORMAT_UNSUPPORTED');
                    const Stream = name === 'compress' ? globalThis.CompressionStream : globalThis.DecompressionStream;
                    if (typeof Stream !== 'function' || typeof Blob !== 'function' || typeof Response !== 'function') throw new Error(`WORKER_${name.toUpperCase()}_UNAVAILABLE`);
                    const input = toBytes(payload?.data ?? payload?.text ?? payload);
                    const reader = new Blob([input]).stream().pipeThrough(new Stream(format)).getReader();
                    const chunks = [];
                    let outputBytes = 0;
                    try {
                        while (true) {
                            const part = await reader.read();
                            if (part.done) break;
                            if (isCancelled()) { await reader.cancel(); throw new Error('WORKER_TASK_CANCELLED'); }
                            const chunk = part.value instanceof Uint8Array ? part.value : new Uint8Array(part.value);
                            outputBytes += chunk.byteLength;
                            if (outputBytes > limits.outputBytes) { await reader.cancel(); throw new Error('WORKER_OUTPUT_LIMIT'); }
                            chunks.push(chunk);
                        }
                    } finally { try { reader.releaseLock(); } catch { } }
                    if (isCancelled()) throw new Error('WORKER_TASK_CANCELLED');
                    const output = await new Blob(chunks).arrayBuffer();
                    return { data: output, format, inputBytes: input.byteLength, outputBytes: output.byteLength };
                }
                case 'stats':
                    return { ...stats, uptimeMs: Date.now() - stats.startedAt, version: globalThis.__MUNITOS_WORKER_VERSION__ || WORKER_VERSION };
                case 'batch': {
                    const items = Array.isArray(payload?.items) ? payload.items : [];
                    if (items.length > limits.batchSize) throw new Error('WORKER_BATCH_LIMIT');
                    const results = [];
                    for (let index = 0; index < items.length; index++) {
                        if (isCancelled()) throw new Error('WORKER_TASK_CANCELLED');
                        const item = items[index];
                        results.push(await runTask(item?.type, item?.payload, { ...context, flag: item?.flag || undefined }));
                        context.onProgress?.((index + 1) / Math.max(1, items.length), { processed: index + 1, total: items.length });
                    }
                    return results;
                }
                default:
                    throw new Error(`UNKNOWN_WORKER_TASK:${name || 'empty'}`);
            }
        };
        let cancelEpoch = 0;
        const receive = async event => {
            const message = event?.data || {};
            const id = message.id ?? null;
            if (message.type === 'cancel') {
                const key = String(message.id || '');
                if (activeJobs.has(key)) cancelled.add(key);
                return;
            }
            if (message.type === 'cancel-all') {
                cancelEpoch++;
                return;
            }
            const epoch = cancelEpoch;
            const task = message.task || message.name || message.type;
            const payload = message.payload ?? {};
            const definition = TASK_DEFINITIONS[String(task || '').toLowerCase()];
            const flag = String(message.flag || definition?.flag || 'compute').toLowerCase();
            const started = now();
            const taskName = String(task || '').toLowerCase();
            const jobKey = String(id || '');
            activeJobs.add(jobKey);
            const finishJob = () => { activeJobs.delete(jobKey); cancelled.delete(jobKey); };
            stats.tasks++;
            stats.byFlag[flag] = (Number(stats.byFlag[flag]) || 0) + 1;
            stats.byTask[taskName] = (Number(stats.byTask[taskName]) || 0) + 1;
            const isCancelled = () => cancelled.has(String(id || '')) || epoch !== cancelEpoch;
            try {
                stats.inputBytes += assertSize(payload);
                const value = await runTask(task, payload, {
                    flag,
                    isCancelled,
                    onProgress: (progress, detail) => send(event, { id, type: 'progress', progress: Math.max(0, Math.min(1, Number(progress) || 0)), detail })
                });
                if (isCancelled()) {
                    stats.cancelled++;
                    finishJob();
                    send(event, { id, type: 'cancelled', ok: false, error: 'WORKER_TASK_CANCELLED' });
                    return;
                }
                stats.outputBytes += assertSize(value, limits.outputBytes);
                stats.completed++;
                finishJob();
                send(event, { id, type: 'result', ok: true, value, flag, elapsedMs: Math.max(0, now() - started) });
            }
            catch (error) {
                if (isCancelled() || String(error?.message || error) === 'WORKER_TASK_CANCELLED') {
                    stats.cancelled++;
                    finishJob();
                    send(event, { id, type: 'cancelled', ok: false, error: 'WORKER_TASK_CANCELLED' });
                    return;
                }
                stats.failures++;
                finishJob();
                send(event, { id, type: 'result', ok: false, error: String(error?.message || error || 'WORKER_TASK_FAILED').slice(0, 240), flag, elapsedMs: Math.max(0, now() - started) });
            }
        };
        self.addEventListener('message', event => { void receive(event); });
        return;
    }

    if (globalThis.MUNITOSWorkerAPI) return;

    const createController = (config = {}, hooks = {}) => {
        const workerConfig = config.worker || config;
        const scriptPath = String(workerConfig.script || config.workerScript || 'assets/js/system/worker.mjs');
        const maximumWorkers = Math.max(1, Math.min(8, Number(workerConfig.max || config.workerMax) || 8));
        const maximumQueue = Math.max(1, Number(workerConfig.queue || config.workerQueue) || 512);
        const payloadLimit = Math.max(1024, Number(workerConfig.payloadLimit || config.workerPayloadLimit) || 4 * 1024 * 1024);
        const maximumPendingBytes = Math.max(payloadLimit, Number(workerConfig.queueBytes) || 32 * 1024 * 1024);
        const queueAgingIntervalMs = Math.max(100, Number(workerConfig.queueAgingIntervalMs) || 500);
        const queueAgingStep = Math.min(100, Math.max(1, Number(workerConfig.queueAgingStep) || 10));
        const resultLimit = Math.max(payloadLimit, Number(workerConfig.resultLimit || config.workerResultLimit) || 8 * 1024 * 1024);
        const recoveryLimit = Math.max(1, Number(workerConfig.recoveryLimit) || 5);
        const recoveryWindow = Math.max(10000, Number(workerConfig.recoveryWindow) || 60000);
        const startupTimeout = Math.max(500, Number(workerConfig.startupTimeout) || 5000);
        const defaultTimeout = Math.max(500, Number(workerConfig.taskTimeout) || 10000);
        const cacheMaxEntries = Math.max(0, Number(workerConfig.cacheEntries) || 192);
        const cacheMaxBytes = Math.max(0, Number(workerConfig.cacheBytes) || 12 * 1024 * 1024);
        const cacheTTL = Math.max(1000, Number(workerConfig.cacheTTL) || 30000);
        const cacheInputLimit = Math.max(1024, Number(workerConfig.cacheInputLimit) || 96 * 1024);
        const cacheResultLimit = Math.max(1024, Number(workerConfig.cacheResultLimit) || 512 * 1024);
        const strategies = Object.freeze([
            Object.freeze({ label: 'url-classic', kind: 'url', type: 'classic' }),
            Object.freeze({ label: 'url-module', kind: 'url', type: 'module' }),
            Object.freeze({ label: 'blob-classic', kind: 'blob', type: 'classic' }),
            Object.freeze({ label: 'blob-module', kind: 'blob', type: 'module' }),
            Object.freeze({ label: 'data-classic', kind: 'data', type: 'classic' }),
            Object.freeze({ label: 'data-module', kind: 'data', type: 'module' })
        ]);
        let pool = null;
        let sourcePromise = null;
        let startPromise = null;
        let resizePromise = null;
        let strategy = 'none';
        let attempts = [];
        let lastError = null;
        let createdTotal = 0;
        let rejectedTotal = 0;
        let totalRestarts = 0;
        let lastFailure = null;
        let disposed = false;
        let nextSequence = 0;
        const resultCache = new Map();
        const cacheMetrics = { hits: 0, misses: 0, evictions: 0, bytes: 0 };
        const textEncoder = new TextEncoder();
        let transferCapability = null;

        const emit = (type, detail = {}) => {
            try { hooks.onEvent?.(type, Object.freeze({ ...detail })); } catch { }
        };
        const asError = error => error instanceof Error ? error : new Error(String(error?.message || error || 'WORKER_ERROR'));
        const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value) || min));
        const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));
        const abortError = () => {
            const error = new Error('WORKER_TASK_ABORTED');
            error.name = 'AbortError';
            return error;
        };
        const isSupported = () => typeof globalThis.Worker === 'function';
        const recommendedCount = () => {
            const cores = Math.max(1, Number(globalThis.navigator?.hardwareConcurrency) || 2);
            const memory = Number(globalThis.navigator?.deviceMemory) || 0;
            let count = cores <= 2 ? 1 : cores <= 4 ? 2 : Math.min(6, cores - 1);
            if (memory && memory <= 2) count = 1;
            else if (memory && memory <= 4) count = Math.min(count, 2);
            else if (memory >= 8) count = Math.min(maximumWorkers, Math.max(1, cores - 1));
            else if (!memory) count = Math.min(count, 3);
            if (globalThis.navigator?.connection?.saveData) count = 1;
            return clamp(count, 1, maximumWorkers);
        };
        const supportsTransferableArrayBuffer = () => {
            if (transferCapability !== null) return transferCapability;
            if (typeof globalThis.MessageChannel !== 'function' || typeof globalThis.ArrayBuffer !== 'function') return (transferCapability = false);
            let channel;
            try {
                channel = new globalThis.MessageChannel();
                const buffer = new globalThis.ArrayBuffer(1);
                channel.port1.postMessage(buffer, [buffer]);
                transferCapability = buffer.byteLength === 0;
            } catch { transferCapability = false; }
            finally { try { channel?.port1?.close?.(); channel?.port2?.close?.(); } catch { } }
            return transferCapability;
        };
        const capabilities = () => ({
            dedicatedWorker: isSupported(),
            sharedWorker: typeof globalThis.SharedWorker === 'function',
            blobUrl: typeof globalThis.Blob === 'function' && typeof globalThis.URL?.createObjectURL === 'function',
            dataUrl: typeof globalThis.btoa === 'function',
            moduleWorker: strategy.endsWith('-module') ? true : null,
            transferableArrayBuffer: supportsTransferableArrayBuffer(),
            structuredClone: typeof globalThis.structuredClone === 'function',
            cryptoSubtle: Boolean(globalThis.crypto?.subtle),
            compressionStream: typeof globalThis.CompressionStream === 'function',
            decompressionStream: typeof globalThis.DecompressionStream === 'function',
            sharedArrayBuffer: Boolean(globalThis.crossOriginIsolated && typeof globalThis.SharedArrayBuffer === 'function'),
            crossOriginIsolated: Boolean(globalThis.crossOriginIsolated),
            strategy
        });
        const estimateBytes = (root, maximum = payloadLimit) => {
            if (typeof root === 'string') return textEncoder.encode(root).byteLength;
            if (root == null) return 4;
            if (root instanceof ArrayBuffer) return root.byteLength;
            if (ArrayBuffer.isView(root)) return root.byteLength;
            if (typeof Blob === 'function' && root instanceof Blob) return root.size;
            let total = 0;
            let nodes = 0;
            const seen = new WeakSet();
            const stack = [root];
            while (stack.length) {
                const value = stack.pop();
                if (value == null) { total += 4; continue; }
                const type = typeof value;
                if (type === 'string') total += textEncoder.encode(value).byteLength + 2;
                else if (type === 'number') total += 8;
                else if (type === 'boolean') total += 4;
                else if (type === 'bigint' || type === 'symbol' || type === 'function' || type === 'undefined') throw new Error('WORKER_PAYLOAD_NOT_SERIALIZABLE');
                else if (type === 'object') {
                    if (value instanceof ArrayBuffer) total += value.byteLength;
                    else if (ArrayBuffer.isView(value)) total += value.byteLength;
                    else if (typeof Blob === 'function' && value instanceof Blob) total += value.size;
                    else if (!seen.has(value)) {
                        seen.add(value);
                        nodes++;
                        total += 16;
                        if (nodes > 250000) throw new Error('WORKER_PAYLOAD_COMPLEXITY_LIMIT');
                        if (value instanceof Map) {
                            for (const [key, item] of value) { stack.push(key, item); }
                        } else if (value instanceof Set) {
                            for (const item of value) stack.push(item);
                        } else {
                            for (const key of Object.keys(value)) {
                                total += textEncoder.encode(key).byteLength + 4;
                                stack.push(value[key]);
                            }
                        }
                    }
                }
                if (total > maximum) return total;
            }
            return total;
        };
        const cloneValue = value => {
            if (typeof globalThis.structuredClone === 'function') return globalThis.structuredClone(value);
            return JSON.parse(JSON.stringify(value));
        };
        const stableTaskName = task => String(task || '').trim().toLowerCase();
        const isCacheSafe = root => {
            const stack = [root];
            const seen = new WeakSet();
            let nodes = 0;
            while (stack.length) {
                const value = stack.pop();
                if (value === null || typeof value === 'string' || typeof value === 'boolean') continue;
                if (typeof value === 'number') { if (!Number.isFinite(value)) return false; continue; }
                if (!value || typeof value !== 'object') return false;
                if (value instanceof ArrayBuffer || ArrayBuffer.isView(value) || (typeof Blob === 'function' && value instanceof Blob)) return false;
                if (seen.has(value)) return false;
                seen.add(value);
                if (++nodes > 250000) return false;
                if (!Array.isArray(value)) {
                    const prototype = Object.getPrototypeOf(value);
                    if (prototype !== Object.prototype && prototype !== null) return false;
                }
                for (const key of Object.keys(value)) stack.push(value[key]);
            }
            return true;
        };
        const serializeCacheInput = payload => {
            if (!isCacheSafe(payload ?? null)) return null;
            try {
                const serialized = JSON.stringify(payload ?? null);
                return typeof serialized === 'string' ? serialized : null;
            } catch { return null; }
        };
        const pruneExpiredCache = (now = Date.now()) => {
            for (const [key, entry] of resultCache) {
                if (!entry || entry.expiresAt <= now) {
                    resultCache.delete(key);
                    cacheMetrics.bytes = Math.max(0, cacheMetrics.bytes - Number(entry?.bytes || 0));
                }
            }
        };
        const cacheStatus = () => {
            pruneExpiredCache();
            return { entries: resultCache.size, bytes: cacheMetrics.bytes, limitEntries: cacheMaxEntries, limitBytes: cacheMaxBytes, ttlMs: cacheTTL, hits: cacheMetrics.hits, misses: cacheMetrics.misses, evictions: cacheMetrics.evictions, hitRate: cacheMetrics.hits + cacheMetrics.misses ? Number((cacheMetrics.hits / (cacheMetrics.hits + cacheMetrics.misses) * 100).toFixed(2)) : 0 };
        };
        const clearCache = () => {
            resultCache.clear();
            cacheMetrics.bytes = 0;
            return cacheStatus();
        };
        const cacheGet = key => {
            pruneExpiredCache();
            const entry = resultCache.get(key);
            if (!entry) { cacheMetrics.misses++; return null; }
            if (entry.expiresAt <= Date.now()) {
                resultCache.delete(key);
                cacheMetrics.bytes = Math.max(0, cacheMetrics.bytes - entry.bytes);
                cacheMetrics.misses++;
                return null;
            }
            resultCache.delete(key);
            resultCache.set(key, entry);
            cacheMetrics.hits++;
            try { return cloneValue(entry.value); }
            catch {
                resultCache.delete(key);
                cacheMetrics.bytes = Math.max(0, cacheMetrics.bytes - entry.bytes);
                cacheMetrics.misses++;
                return null;
            }
        };
        const cacheSet = (key, value) => {
            pruneExpiredCache();
            if (!cacheMaxEntries || !cacheMaxBytes || !key) return;
            let serialized;
            try { serialized = JSON.stringify(value); } catch { return; }
            if (typeof serialized !== 'string') return;
            const bytes = textEncoder.encode(key).byteLength + textEncoder.encode(serialized).byteLength;
            if (bytes > cacheResultLimit || bytes > cacheMaxBytes) return;
            let safeValue;
            try { safeValue = cloneValue(value); } catch { return; }
            const previous = resultCache.get(key);
            if (previous) cacheMetrics.bytes = Math.max(0, cacheMetrics.bytes - previous.bytes);
            resultCache.delete(key);
            while (resultCache.size >= cacheMaxEntries || cacheMetrics.bytes + bytes > cacheMaxBytes) {
                const oldestKey = resultCache.keys().next().value;
                if (oldestKey == null) break;
                const oldest = resultCache.get(oldestKey);
                resultCache.delete(oldestKey);
                cacheMetrics.bytes = Math.max(0, cacheMetrics.bytes - (oldest?.bytes || 0));
                cacheMetrics.evictions++;
            }
            resultCache.set(key, { value: safeValue, bytes, expiresAt: Date.now() + cacheTTL });
            cacheMetrics.bytes += bytes;
        };
        const getSource = () => {
            if (!sourcePromise) {
                const url = new URL(scriptPath, document.baseURI);
                sourcePromise = fetch(url.href, { cache: 'force-cache', credentials: 'same-origin' }).then(response => {
                    if (!response.ok) throw new Error(`WORKER_SOURCE_HTTP_${response.status}`);
                    return response.text();
                }).catch(error => {
                    sourcePromise = null;
                    throw error;
                });
            }
            return sourcePromise;
        };
        const encodeDataUrl = source => {
            const bytes = new TextEncoder().encode(source);
            let binary = '';
            const chunkSize = 0x8000;
            for (let index = 0; index < bytes.length; index += chunkSize) binary += String.fromCharCode(...bytes.subarray(index, Math.min(bytes.length, index + chunkSize)));
            return `data:text/javascript;base64,${btoa(binary)}`;
        };
        const createDedicated = async (descriptor, source = '') => {
            let url = '';
            let revoke = false;
            let worker = null;
            if (descriptor.kind === 'url') url = new URL(scriptPath, document.baseURI).href;
            else if (descriptor.kind === 'blob') {
                url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
                revoke = true;
            } else url = encodeDataUrl(source);
            try {
                const options = descriptor.type === 'module' ? { type: 'module', name: `MUNITOS-${WORKER_VERSION}` } : { name: `MUNITOS-${WORKER_VERSION}` };
                worker = new globalThis.Worker(url, options);
                await new Promise((resolve, reject) => {
                    let settled = false;
                    const finish = error => {
                        if (settled) return;
                        settled = true;
                        clearTimeout(timer);
                        worker.removeEventListener?.('message', onMessage);
                        worker.removeEventListener?.('error', onError);
                        error ? reject(error) : resolve(true);
                    };
                    const onMessage = event => {
                        if (event.data?.id !== 'munitos-probe') return;
                        if (event.data?.type === 'result' && event.data?.ok === true && event.data?.value?.worker === true) finish();
                        else finish(new Error(event.data?.error || 'WORKER_PROBE_FAILED'));
                    };
                    const onError = event => finish(new Error(event?.message || 'WORKER_SCRIPT_ERROR'));
                    const timer = setTimeout(() => finish(new Error('WORKER_PROBE_TIMEOUT')), startupTimeout);
                    worker.addEventListener('message', onMessage);
                    worker.addEventListener('error', onError, { once: true });
                    try { worker.postMessage({ id: 'munitos-probe', type: 'task', task: 'ping', flag: 'fast', payload: { version: WORKER_VERSION } }); }
                    catch (error) { finish(asError(error)); }
                });
                if (revoke) URL.revokeObjectURL(url);
                return { worker, label: descriptor.label };
            } catch (error) {
                if (revoke) { try { URL.revokeObjectURL(url); } catch { } }
                try { worker?.terminate?.(); } catch { }
                throw error;
            }
        };
        const createOne = async preferred => {
            if (!isSupported()) {
                lastError = 'DEDICATED_WORKER_UNAVAILABLE';
                attempts = [{ strategy: 'dedicated-worker', error: lastError }];
                throw new Error(lastError);
            }
            const failures = [];
            const ordered = preferred ? [...strategies.filter(item => item.label === preferred), ...strategies.filter(item => item.label !== preferred)] : strategies.slice();
            for (const descriptor of ordered.filter(item => item.kind === 'url')) {
                try {
                    const made = await createDedicated(descriptor);
                    attempts = failures.slice();
                    strategy = made.label;
                    lastError = null;
                    return made;
                } catch (error) { failures.push({ strategy: descriptor.label, error: `${error?.name || 'Error'}: ${error?.message || error}` }); }
            }
            let source = '';
            try { source = await getSource(); }
            catch (error) { failures.push({ strategy: 'worker-source', error: String(error?.message || error) }); }
            if (source && isSupported()) {
                for (const descriptor of ordered.filter(item => item.kind !== 'url')) {
                    try {
                        const made = await createDedicated(descriptor, source);
                        attempts = failures.slice();
                        strategy = made.label;
                        lastError = null;
                        return made;
                    } catch (error) { failures.push({ strategy: descriptor.label, error: `${error?.name || 'Error'}: ${error?.message || error}` }); }
                }
            }
            attempts = failures;
            lastError = failures.at(-1)?.error || 'DEDICATED_WORKER_UNAVAILABLE';
            throw new Error(lastError);
        };
        const liveSlots = targetPool => targetPool.workers.filter(slot => !slot.failed && !slot.recovering && slot.worker);
        const recoverySlots = targetPool => targetPool.workers.filter(slot => slot.recovering);
        const detachSlot = slot => {
            if (!slot?.worker) return;
            try {
                if (slot.onMessage) slot.worker.removeEventListener?.('message', slot.onMessage);
                if (slot.onError) slot.worker.removeEventListener?.('error', slot.onError);
                if (slot.onMessageError) slot.worker.removeEventListener?.('messageerror', slot.onMessageError);
            } catch { }
            slot.onMessage = slot.onError = slot.onMessageError = null;
        };
        const closeSlot = slot => { detachSlot(slot); try { slot.worker?.terminate?.(); } catch { } slot.worker = null; };
        const effectivePriority = (job, now = Date.now()) => Math.min(100, job.priority + Math.floor(Math.max(0, now - job.enqueuedAt) / queueAgingIntervalMs) * queueAgingStep);
        const prioritizeQueue = targetPool => {
            const now = Date.now();
            targetPool.queue.sort((left, right) => effectivePriority(right, now) - effectivePriority(left, now) || left.sequence - right.sequence);
        };
        const settleJob = (job, error = null, value = undefined) => {
            if (!job || job.settled) return false;
            job.settled = true;
            clearTimeout(job.timer);
            if (job.signal && job.abortListener) job.signal.removeEventListener('abort', job.abortListener);
            if (job.pool && !job.bytesReleased) {
                job.pool.pendingBytes = Math.max(0, job.pool.pendingBytes - job.payloadBytes);
                job.bytesReleased = true;
            }
            if (error) job.reject(error); else job.resolve(value);
            return true;
        };
        const rejectQueued = (targetPool, error) => {
            const queued = targetPool.queue.splice(0);
            for (const job of queued) settleJob(job, error);
        };
        const dispatch = targetPool => {
            if (!targetPool || targetPool.closed) return;
            prioritizeQueue(targetPool);
            for (const slot of liveSlots(targetPool)) {
                if (slot.busy || !targetPool.queue.length) continue;
                const job = targetPool.queue.shift();
                if (job.settled) continue;
                if (job.signal?.aborted) {
                    targetPool.cancelled++;
                    settleJob(job, abortError());
                    continue;
                }
                const dispatchedAt = Date.now();
                const queueWaitMs = Math.max(0, dispatchedAt - job.enqueuedAt);
                targetPool.queueWaitTotalMs += queueWaitMs;
                targetPool.queueWaitSamples++;
                targetPool.maxQueueWaitMs = Math.max(targetPool.maxQueueWaitMs, queueWaitMs);
                job.dispatchedAt = dispatchedAt;
                slot.busy = true;
                slot.jobId = job.id;
                job.slot = slot;
                targetPool.jobs.set(job.id, job);
                const message = { id: job.id, type: 'task', task: job.task, flag: job.flag, payload: job.payload };
                try {
                    if (job.transfer.length) slot.worker.postMessage(message, job.transfer);
                    else slot.worker.postMessage(message);
                } catch (error) {
                    clearTimeout(job.timer);
                    targetPool.jobs.delete(job.id);
                    slot.busy = false;
                    slot.jobId = null;
                    targetPool.failed++;
                    settleJob(job, asError(error));
                    dispatch(targetPool);
                }
            }
        };
        const receive = (targetPool, slot, message) => {
            const id = String(message?.id || '');
            const job = targetPool.jobs.get(id);
            if (!job || job.slot !== slot) return;
            if (message.type === 'progress') {
                try { job.onProgress?.(message.progress, message.detail); } catch { }
                return;
            }
            clearTimeout(job.timer);
            targetPool.jobs.delete(id);
            slot.busy = false;
            slot.jobId = null;
            if (message.type === 'result' && message.ok === true) {
                let bytes = 0;
                try { bytes = estimateBytes(message.value ?? message.result ?? null, resultLimit); }
                catch { bytes = resultLimit + 1; }
                if (job.cancelled || job.signal?.aborted) {
                    targetPool.cancelled++;
                    settleJob(job, abortError());
                } else if (bytes > resultLimit) {
                    targetPool.failed++;
                    settleJob(job, new Error('WORKER_OUTPUT_LIMIT'));
                } else {
                    targetPool.completed++;
                    if (job.cacheKey) cacheSet(job.cacheKey, message.value ?? message.result);
                    settleJob(job, null, message.value ?? message.result);
                }
            } else if (message.type === 'cancelled' || message.error === 'WORKER_TASK_CANCELLED') {
                targetPool.cancelled++;
                settleJob(job, abortError());
            } else {
                targetPool.failed++;
                settleJob(job, new Error(String(message.error || 'WORKER_TASK_FAILED')));
            }
            dispatch(targetPool);
            if (!targetPool.closed && targetPool.workers.length > targetPool.desiredWorkers) void resize(targetPool.desiredWorkers);
        };
        const failSlot = (targetPool, slot, error) => {
            if (!targetPool || targetPool.closed || slot.failed || slot.recovering) return;
            slot.failed = true;
            slot.recovering = true;
            slot.lastError = String(error?.message || error || 'WORKER_RUNTIME_FAILURE');
            lastFailure = { at: Date.now(), worker: slot.id, error: slot.lastError };
            const job = slot.jobId ? targetPool.jobs.get(slot.jobId) : null;
            if (job) {
                clearTimeout(job.timer);
                targetPool.jobs.delete(job.id);
                targetPool.failed++;
                settleJob(job, job.cancelled || job.signal?.aborted ? abortError() : asError(error));
            }
            slot.busy = false;
            slot.jobId = null;
            closeSlot(slot);
            targetPool.restarts++;
            totalRestarts++;
            emit('worker-failure', { worker: slot.id, error: slot.lastError, restarts: targetPool.restarts });
            void recoverSlot(targetPool, slot);
        };
        const recoverSlot = async (targetPool, slot) => {
            const now = Date.now();
            slot.restartTimes = slot.restartTimes.filter(time => now - time < recoveryWindow);
            slot.restartTimes.push(now);
            slot.recoveryAttempts = slot.restartTimes.length;
            if (slot.recoveryAttempts > recoveryLimit) {
                slot.recovering = false;
                slot.failed = true;
                const index = targetPool.workers.indexOf(slot);
                if (index >= 0) targetPool.workers.splice(index, 1);
                targetPool.rejected++;
                rejectedTotal++;
                lastError = 'WORKER_RECOVERY_LIMIT_REACHED';
                emit('worker-recovery-exhausted', { worker: slot.id, attempts: slot.recoveryAttempts, error: lastError });
                if (!liveSlots(targetPool).length && !recoverySlots(targetPool).length) rejectQueued(targetPool, new Error('WORKER_RECOVERY_EXHAUSTED'));
                return;
            }
            const wait = Math.min(5000, 200 * (2 ** Math.min(5, slot.recoveryAttempts - 1)));
            await delay(wait);
            if (targetPool.closed || disposed) return;
            try {
                const made = await createOne(slot.strategy || strategy);
                if (targetPool.closed || disposed) { made.worker.terminate?.(); return; }
                slot.worker = made.worker;
                slot.strategy = made.label;
                slot.failed = false;
                slot.recovering = false;
                slot.lastError = null;
                slot.createdAt = Date.now();
                slot.busy = false;
                slot.jobId = null;
                strategy = made.label;
                targetPool.created++;
                createdTotal++;
                attachEvents(targetPool, slot);
                lastError = null;
                emit('worker-recovered', { worker: slot.id, strategy: slot.strategy, attempts: slot.recoveryAttempts });
                dispatch(targetPool);
            } catch (error) {
                slot.failed = true;
                slot.recovering = false;
                slot.lastError = String(error?.message || error);
                emit('worker-recovery-retry', { worker: slot.id, attempts: slot.recoveryAttempts, error: slot.lastError });
                slot.recovering = true;
                await recoverSlot(targetPool, slot);
            }
        };
        const attachEvents = (targetPool, slot) => {
            if (!slot.worker) return;
            slot.onMessage = event => receive(targetPool, slot, event.data || {});
            slot.onError = event => failSlot(targetPool, slot, new Error(event?.message || 'WORKER_RUNTIME_ERROR'));
            slot.onMessageError = () => failSlot(targetPool, slot, new Error('WORKER_MESSAGE_ERROR'));
            slot.worker.addEventListener('message', slot.onMessage);
            slot.worker.addEventListener('error', slot.onError);
            slot.worker.addEventListener('messageerror', slot.onMessageError);
        };
        const createPool = () => ({ workers: [], queue: [], jobs: new Map(), pendingBytes: 0, nextId: 0, startedAt: Date.now(), readyAt: 0, completed: 0, failed: 0, cancelled: 0, queueTimedOut: 0, queueWaitTotalMs: 0, queueWaitSamples: 0, maxQueueWaitMs: 0, created: 0, rejected: 0, restarts: 0, desiredWorkers: 1, closed: false });
        const addWorker = async targetPool => {
            const made = await createOne(strategy);
            if (targetPool.closed || disposed) { try { made.worker?.terminate?.(); } catch { } throw new Error('WORKER_POOL_STOPPED'); }
            const slot = { id: `munitos-worker-${++targetPool.nextId}`, worker: made.worker, busy: false, jobId: null, strategy: made.label, failed: false, recovering: false, restartTimes: [], recoveryAttempts: 0, createdAt: Date.now(), lastError: null };
            targetPool.workers.push(slot);
            targetPool.created++;
            createdTotal++;
            if (!targetPool.readyAt) targetPool.readyAt = Date.now();
            attachEvents(targetPool, slot);
            return slot;
        };
        const ensure = async (count = null) => {
            if (disposed) return false;
            if (startPromise) return startPromise;
            const target = clamp(count ?? pool?.desiredWorkers ?? recommendedCount(), 1, maximumWorkers);
            if (pool && (liveSlots(pool).length > 0 || recoverySlots(pool).length > 0)) {
                pool.desiredWorkers = target;
                if (pool.workers.length !== target || liveSlots(pool).length !== target) await resize(target);
                return liveSlots(pool).length > 0 || recoverySlots(pool).length > 0;
            }
            const targetPool = !pool || pool.closed ? (pool = createPool()) : pool;
            targetPool.desiredWorkers = target;
            const operation = (async () => {
                try {
                    for (let index = 0; index < target; index++) await addWorker(targetPool);
                    if (targetPool.closed) return false;
                    lastError = null;
                    emit('worker-pool-start', { workers: liveSlots(targetPool).length, strategy });
                    return liveSlots(targetPool).length > 0;
                } catch (error) {
                    if (!targetPool.closed) {
                        targetPool.rejected++;
                        rejectedTotal++;
                        lastError = String(error?.message || error || 'WORKER_POOL_START_FAILED');
                        emit('worker-pool-start-failed', { error: lastError, attempts: attempts.slice() });
                        for (const slot of targetPool.workers) closeSlot(slot);
                        targetPool.workers.length = 0;
                    }
                    return false;
                }
            })();
            startPromise = operation;
            try { return await operation; }
            finally { if (startPromise === operation) startPromise = null; }
        };
        const collectPayloadBuffers = root => {
            const buffers = new Set();
            const seen = new WeakSet();
            const stack = [root];
            while (stack.length) {
                const value = stack.pop();
                if (!value || typeof value !== 'object') continue;
                if (Object.prototype.toString.call(value) === '[object ArrayBuffer]') { buffers.add(value); continue; }
                if (ArrayBuffer.isView(value)) {
                    if (Object.prototype.toString.call(value.buffer) === '[object ArrayBuffer]') buffers.add(value.buffer);
                    continue;
                }
                if (typeof Blob === 'function' && value instanceof Blob) continue;
                if (seen.has(value)) continue;
                seen.add(value);
                if (value instanceof Map) for (const [key, item] of value) stack.push(key, item);
                else if (value instanceof Set) for (const item of value) stack.push(item);
                else for (const key of Object.keys(value)) stack.push(value[key]);
            }
            return buffers;
        };
        const normalizeTransferList = (payload, requested) => {
            if (requested == null) return [];
            if (!Array.isArray(requested)) throw new TypeError('WORKER_TRANSFER_LIST_INVALID');
            const available = collectPayloadBuffers(payload);
            const seen = new Set();
            const transfer = [];
            for (const candidate of requested) {
                const buffer = Object.prototype.toString.call(candidate) === '[object ArrayBuffer]'
                    ? candidate
                    : ArrayBuffer.isView(candidate) && Object.prototype.toString.call(candidate.buffer) === '[object ArrayBuffer]'
                        ? candidate.buffer : null;
                if (!buffer) throw new TypeError('WORKER_TRANSFER_TYPE_UNSUPPORTED');
                if (!available.has(buffer)) throw new TypeError('WORKER_TRANSFER_NOT_IN_PAYLOAD');
                if (seen.has(buffer)) continue;
                seen.add(buffer);
                transfer.push(buffer);
            }
            return transfer;
        };
        const normalizeOptions = options => {
            if (typeof options === 'number') return { timeout: options };
            if (options == null) return {};
            if (typeof options !== 'object' || Array.isArray(options)) throw new TypeError('WORKER_OPTIONS_INVALID');
            return options;
        };
        const run = (task, payload = {}, rawOptions = defaultTimeout) => {
            let jobId = '';
            const resultPromise = (async () => {
            const name = stableTaskName(task);
            const definition = TASK_DEFINITIONS[name];
            if (!definition) throw new Error(`UNKNOWN_WORKER_TASK:${name || 'empty'}`);
            const options = normalizeOptions(rawOptions);
            const flag = String(options.flag || definition.flag).toLowerCase();
            if (!Object.prototype.hasOwnProperty.call(WORKLOAD_FLAGS, flag)) throw new Error(`WORKER_FLAG_INVALID:${flag}`);
            if (options.signal?.aborted) throw abortError();
            let payloadBytes;
            try { payloadBytes = estimateBytes(payload, payloadLimit); }
            catch (error) { throw asError(error); }
            if (payloadBytes > payloadLimit) throw new Error('WORKER_PAYLOAD_LIMIT');
            const timeout = clamp(options.timeout ?? (typeof rawOptions === 'number' ? rawOptions : defaultTimeout), 500, 120000);
            const transfer = normalizeTransferList(payload, options.transfer);
            const cacheEnabled = options.cache !== false && definition.cacheable && transfer.length === 0 && payloadBytes <= cacheInputLimit && cacheMaxEntries > 0;
            const cacheInput = cacheEnabled ? serializeCacheInput(payload) : null;
            const cacheKey = cacheInput == null ? '' : `${WORKER_VERSION}\u0000${name}\u0000${flag}\u0000${cacheInput}`;
            if (cacheKey) {
                const cached = cacheGet(cacheKey);
                if (cached !== null) return cached;
            }
            if (!await ensure()) throw new Error(lastError || 'WORKER_UNAVAILABLE');
            if (options.signal?.aborted) throw abortError();
            if (!pool || pool.closed) throw new Error('WORKER_UNAVAILABLE');
            if (pool.queue.length + pool.jobs.size >= maximumQueue) throw new Error('WORKER_QUEUE_LIMIT');
            if (pool.pendingBytes + payloadBytes > maximumPendingBytes) throw new Error('WORKER_QUEUE_MEMORY_LIMIT');
            const priority = clamp(options.priority ?? WORKLOAD_FLAGS[flag].priority, 0, 100);
            const id = `munitos-job-${Date.now()}-${++pool.nextId}`;
            jobId = id;
            let resolveJob;
            let rejectJob;
            const promise = new Promise((resolve, reject) => { resolveJob = resolve; rejectJob = reject; });
            const job = { id, task: name, flag, payload, payloadBytes, pool, transfer, resolve: resolveJob, reject: rejectJob, timeout, timer: 0, slot: null, priority, sequence: ++nextSequence, enqueuedAt: Date.now(), cacheKey, signal: options.signal || null, onProgress: typeof options.onProgress === 'function' ? options.onProgress : null, abortListener: null, settled: false, bytesReleased: false };
            job.abortListener = () => {
                if (job.settled) return;
                job.cancelled = true;
                const queuedIndex = pool?.queue.indexOf(job) ?? -1;
                if (queuedIndex >= 0) {
                    pool.queue.splice(queuedIndex, 1);
                    if (pool) pool.cancelled++;
                    settleJob(job, abortError());
                    return;
                }
                if (job.slot?.worker) {
                    try { job.slot.worker.postMessage({ id: job.id, type: 'cancel' }); }
                    catch { failSlot(pool, job.slot, new Error('WORKER_CANCEL_MESSAGE_FAILED')); }
                }
            };
            pool.pendingBytes += payloadBytes;
            pool.queue.push(job);
            if (job.signal) {
                job.signal.addEventListener('abort', job.abortListener, { once: true });
                if (job.signal.aborted) job.abortListener();
            }
            if (!job.settled) {
                job.timer = setTimeout(() => {
                    if (job.settled) return;
                    const queuedIndex = pool.queue.indexOf(job);
                    if (queuedIndex >= 0) {
                        pool.queue.splice(queuedIndex, 1);
                        pool.queueTimedOut++;
                        pool.failed++;
                        settleJob(job, new Error('WORKER_QUEUE_TIMEOUT'));
                        dispatch(pool);
                        return;
                    }
                    if (pool.jobs.has(job.id) && job.slot) failSlot(pool, job.slot, new Error('WORKER_TIMEOUT'));
                }, timeout);
                dispatch(pool);
            }
            return promise;
            })();
            Object.defineProperty(resultPromise, 'jobId', { get: () => jobId, enumerable: false });
            return resultPromise;
        };
        const cancel = id => {
            if (!pool || pool.closed || !id) return false;
            const key = String(id);
            const queuedIndex = pool.queue.findIndex(job => job.id === key);
            if (queuedIndex >= 0) {
                const [job] = pool.queue.splice(queuedIndex, 1);
                pool.cancelled++;
                settleJob(job, abortError());
                return true;
            }
            const job = pool.jobs.get(key);
            if (!job || !job.slot?.worker) return false;
            job.cancelled = true;
            try { job.slot.worker.postMessage({ id: key, type: 'cancel' }); return true; }
            catch { failSlot(pool, job.slot, new Error('WORKER_CANCEL_MESSAGE_FAILED')); return false; }
        };
        const cancelAll = () => {
            if (!pool || pool.closed) return 0;
            const queued = pool.queue.splice(0);
            for (const job of queued) { pool.cancelled++; settleJob(job, abortError()); }
            for (const slot of liveSlots(pool)) {
                if (slot.busy && slot.jobId) {
                    const job = pool.jobs.get(slot.jobId);
                    if (job) job.cancelled = true;
                    try { slot.worker.postMessage({ id: slot.jobId, type: 'cancel' }); } catch { failSlot(pool, slot, new Error('WORKER_CANCEL_MESSAGE_FAILED')); }
                }
            }
            return queued.length + pool.jobs.size;
        };
        const submit = (flag, task, payload = {}, options = {}) => run(task, payload, { ...normalizeOptions(options), flag });
        const resize = async count => {
            if (resizePromise) return resizePromise;
            const target = clamp(count ?? pool?.desiredWorkers ?? recommendedCount(), 1, maximumWorkers);
            const operation = (async () => {
                const targetPool = pool;
                if (!targetPool || targetPool.closed) { await ensure(target); return liveSlots(pool || { workers: [] }).length; }
                targetPool.desiredWorkers = target;
                while (!targetPool.closed && targetPool.workers.length < target) {
                    try { await addWorker(targetPool); }
                    catch (error) {
                        if (targetPool.closed) break;
                        targetPool.rejected++;
                        rejectedTotal++;
                        lastError = String(error?.message || error);
                        emit('worker-resize-failed', { error: lastError, target });
                        break;
                    }
                }
                while (!targetPool.closed && targetPool.workers.length > target && !targetPool.queue.length) {
                    let index = -1;
                    for (let cursor = targetPool.workers.length - 1; cursor >= 0; cursor--) if (!targetPool.workers[cursor].busy && !targetPool.workers[cursor].recovering) { index = cursor; break; }
                    if (index < 0) break;
                    const [slot] = targetPool.workers.splice(index, 1);
                    closeSlot(slot);
                }
                dispatch(targetPool);
                return liveSlots(targetPool).length;
            })();
            resizePromise = operation;
            try { return await operation; }
            finally { if (resizePromise === operation) resizePromise = null; }
        };
        const probe = async () => {
            try {
                if (!pool || (!liveSlots(pool).length && !recoverySlots(pool).length)) if (!await ensure(1)) throw new Error(lastError || 'WORKER_UNAVAILABLE');
                const reply = await run('ping', { version: WORKER_VERSION }, { timeout: startupTimeout, flag: 'fast', cache: false });
                return { ok: reply?.worker === true, reason: reply?.worker ? 'READY' : 'INVALID_PROBE_RESPONSE', strategy, strategies: attempts.slice() };
            } catch (error) { return { ok: false, reason: String(error?.message || error), strategy, strategies: attempts.slice() }; }
        };
        const benchmark = async (options = {}) => {
            if (!await ensure()) throw new Error(lastError || 'WORKER_UNAVAILABLE');
            const requestedIterations = typeof options === 'number' ? options : options?.iterations;
            const iterations = clamp(requestedIterations ?? 750000, 100000, 5000000);
            const count = Math.max(1, liveSlots(pool).length);
            const timerNow = () => globalThis.performance?.now?.() ?? Date.now();
            const localStarted = timerNow();
            let localChecksum = 0;
            for (let index = 0; index < iterations; index++) localChecksum = (localChecksum + (((index * 17) ^ (index >>> 3)) & 0xffff)) % 1000003;
            const mainThreadElapsedMs = Math.max(0.001, timerNow() - localStarted);
            const workerStarted = timerNow();
            const jobs = await Promise.all(Array.from({ length: count }, (_, index) => run('benchmark', { iterations }, { timeout: 30000, flag: 'bulk', cache: false, priority: 20 })));
            const workerWallClockMs = Math.max(0.001, timerNow() - workerStarted);
            const workerOperations = iterations * jobs.length;
            const workerComputeMs = jobs.reduce((sum, item) => sum + Number(item.elapsed || 0), 0);
            const mainThreadOpsPerSecond = Math.round(iterations / mainThreadElapsedMs * 1000);
            const aggregateOpsPerSecond = Math.round(workerOperations / workerWallClockMs * 1000);
            return {
                benchmark: 'munitos-worker-throughput-v1',
                workers: jobs.length,
                iterationsPerWorker: iterations,
                totalWorkerIterations: workerOperations,
                jobs,
                mainThread: { iterations, elapsedMs: Number(mainThreadElapsedMs.toFixed(3)), opsPerSecond: mainThreadOpsPerSecond, checksum: localChecksum },
                worker: { wallClockMs: Number(workerWallClockMs.toFixed(3)), computeMsTotal: Number(workerComputeMs.toFixed(3)), aggregateOpsPerSecond, schedulingOverheadMs: Number(Math.max(0, workerWallClockMs - Math.max(...jobs.map(item => Number(item.elapsed || 0)))).toFixed(3)) },
                aggregateOpsPerSecond,
                throughputRatio: Number((aggregateOpsPerSecond / Math.max(1, mainThreadOpsPerSecond)).toFixed(2)),
                environment: { hardwareConcurrency: Number(globalThis.navigator?.hardwareConcurrency) || null, deviceMemoryGb: Number(globalThis.navigator?.deviceMemory) || null, strategy }
            };
        };
        const stop = () => {
            if (!pool) return false;
            const current = pool;
            current.closed = true;
            startPromise = null;
            resizePromise = null;
            for (const job of [...current.queue, ...current.jobs.values()]) settleJob(job, new Error('WORKER_POOL_STOPPED'));
            current.queue.length = 0;
            current.jobs.clear();
            for (const slot of current.workers) closeSlot(slot);
            current.workers.length = 0;
            pool = null;
            emit('worker-pool-stop', {});
            return true;
        };
        const status = () => {
            const current = pool;
            const slots = current?.workers || [];
            const active = current ? liveSlots(current) : [];
            const recovering = current ? recoverySlots(current) : [];
            return {
                status: active.length ? recovering.length ? 'degraded' : 'ready' : recovering.length ? 'recovering' : lastError && isSupported() ? 'unavailable' : isSupported() ? 'stopped' : 'unsupported',
                running: active.length > 0,
                supported: isSupported(),
                workers: active.length,
                slots: slots.length,
                recovering: recovering.length,
                busy: active.filter(slot => slot.busy).length,
                queued: current?.queue.length || 0,
                pending: current?.jobs.size || 0,
                queueTimedOut: current?.queueTimedOut || 0,
                queueWait: {
                    averageMs: current?.queueWaitSamples ? Number((current.queueWaitTotalMs / current.queueWaitSamples).toFixed(2)) : 0,
                    maxMs: current?.maxQueueWaitMs || 0,
                    oldestMs: current?.queue.length ? Math.max(0, Date.now() - Math.min(...current.queue.map(job => job.enqueuedAt))) : 0,
                    agingIntervalMs: queueAgingIntervalMs,
                    agingStep: queueAgingStep
                },
                pendingBytes: current?.pendingBytes || 0,
                pendingBytesLimit: maximumPendingBytes,
                completed: current?.completed || 0,
                tasks: current?.completed || 0,
                failures: current?.failed || 0,
                cancelled: current?.cancelled || 0,
                created: current?.created || 0,
                rejected: current?.rejected || 0,
                createdTotal,
                rejectedTotal,
                restarts: current?.restarts || 0,
                totalRestarts,
                startedAt: current?.startedAt || 0,
                readyAt: current?.readyAt || 0,
                uptimeMs: current ? Date.now() - current.startedAt : 0,
                strategy,
                probe: lastError || (active.length ? 'READY' : recovering.length ? 'RECOVERING' : 'NOT_STARTED'),
                attempts: attempts.slice(),
                lastFailure: lastFailure ? { ...lastFailure } : null,
                recoveryLimit,
                recoveryWindow,
                queueLimit: maximumQueue,
                payloadLimit,
                resultLimit,
                cache: cacheStatus()
            };
        };
        const dispose = () => { disposed = true; stop(); sourcePromise = null; clearCache(); };
        return Object.freeze({
            ensure, start: ensure, run, request: run, submit, compute: submit,
            resize, probe, benchmark, stop, dispose, status, cancel, cancelAll,
            clearCache, cacheStatus,
            recommendedCount, capabilities,
            get strategy() { return strategy; },
            get attempts() { return attempts.slice(); },
            get lastError() { return lastError; }
        });
    };

    const scriptElement = document.currentScript || Array.from(document.scripts || []).find(item => /(?:^|\/)worker\.mjs(?:[?#]|$)/i.test(item.src || ''));
    const scriptUrl = scriptElement?.src ? new URL(scriptElement.src, document.baseURI) : new URL('assets/js/system/worker.mjs', document.baseURI);
    const runtime = createController({ version: WORKER_VERSION, worker: { script: scriptUrl.href, max: 8, queue: 512, queueBytes: 32 * 1024 * 1024, payloadLimit: 4 * 1024 * 1024, resultLimit: 8 * 1024 * 1024, recoveryLimit: 5, recoveryWindow: 60000, startupTimeout: 5000, taskTimeout: 10000, cacheEntries: 192, cacheBytes: 12 * 1024 * 1024, cacheTTL: 30000, cacheInputLimit: 96 * 1024, cacheResultLimit: 512 * 1024, queueAgingIntervalMs: 500, queueAgingStep: 10 } }, {
        onEvent(type, detail) {
            try { window.dispatchEvent(new CustomEvent('munitos:worker-runtime-event', { detail: { type, detail } })); } catch { }
        }
    });
    const runTask = (task, payload = {}, options = {}) => {
        if (typeof task !== 'string' || !Object.hasOwn(TASK_DEFINITIONS, task.trim().toLowerCase()))
            return Promise.reject(new TypeError('WORKER_TASK_NOT_ALLOWED'));
        if (!options || typeof options !== 'object' || Array.isArray(options))
            return Promise.reject(new TypeError('WORKER_OPTIONS_INVALID'));
        return runtime.run(task.trim().toLowerCase(), payload, options);
    };
    const internalServices = Object.freeze({
        ensure: count => runtime.ensure(count),
        resize: count => runtime.resize(count),
        probe: () => runtime.probe(),
        benchmark: options => runtime.benchmark(options),
        stop: () => runtime.stop(),
        capabilities: () => Object.freeze(runtime.capabilities()),
        recommendedCount: () => runtime.recommendedCount(),
        workloads: () => WORKLOAD_FLAGS,
        run: runTask
    });
    Object.defineProperty(globalThis, Symbol.for('MUNITOS.worker.internal'), { value: internalServices, configurable: false, writable: false, enumerable: false });
    const api = Object.freeze({
        run: runTask,
        cancel: id => runtime.cancel(id),
        status: () => Object.freeze(runtime.status()),
        dispose: () => runtime.dispose()
    });
    Object.defineProperty(globalThis, 'MUNITOSWorkerAPI', { value: api, configurable: false, writable: false, enumerable: true });
    try { window.dispatchEvent(new CustomEvent('munitos:worker-api-ready', { detail: { version: WORKER_VERSION } })); } catch { }
})();
