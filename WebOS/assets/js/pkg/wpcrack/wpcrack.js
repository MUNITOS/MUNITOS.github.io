(() => {
    'use strict';
    const freezeManifest = value => {
        const seen = new WeakSet();
        const freeze = item => {
            if (!item || typeof item !== 'object' || seen.has(item)) return item;
            seen.add(item);
            for (const key of Reflect.ownKeys(item)) freeze(item[key]);
            return Object.freeze(item);
        };
        return freeze(value);
    };

    const MANIFEST = freezeManifest({
        name: 'wpcrack',
        version: '1.0.0',
        description: 'Read-only WordPress public-surface and REST API diagnostics through the MUNITOS CORS Gateway.',
        help: 'Inspect public WordPress metadata, response headers, and the public REST API. No login attempts, exploit probes, or sensitive-file requests are performed.',
        usage: 'wpcrack <audit URL|proxy-test|help>',
        subcommands: {
            audit: { description: 'Read public homepage metadata and the public REST API index.', help: 'Perform read-only GET requests to the supplied website root and its public wp-json index.', usage: 'wpcrack audit https://example.com', subcommands: { '*': 'A public website URL using HTTP or HTTPS.' } },
            'proxy-test': 'Verify connectivity to the configured MUNITOS CORS Gateway.',
            help: 'Show command usage and scope.'
        }
    });
    const DEFAULT_PROXY = String(globalThis.MUNITOSConfig?.services?.corsGateway || 'https://cors.mwqarjlalyh-938.workers.dev').replace(/\/+$/, '');
    const line = (text, cls = 'output') => Object.freeze({ type: 'line', text: String(text), cls });
    const normalizeTarget = input => {
        let url;
        try { url = new URL(String(input || '').trim()); } catch { throw new Error('URL_INVALID'); }
        if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('PUBLIC_HTTP_URL_REQUIRED');
        const host = url.hostname.toLowerCase();
        if (!host || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || /^(?:127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(?:1[6-9]|2[0-9]|3[01])\.)/.test(host) || host === '::1' || host.startsWith('[')) throw new Error('PUBLIC_HOST_REQUIRED');
        url.hash = '';
        if (!url.pathname.endsWith('/')) url.pathname += '/';
        return url;
    };
    const fetchViaGateway = async (api, target) => {
        const fetcher = api?.network?.fetch || api?.fetch;
        if (typeof fetcher !== 'function') throw new Error('MUNITOS_NETWORK_API_UNAVAILABLE');
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 25000);
        try {
            return await fetcher(`${DEFAULT_PROXY}/api/proxy`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': '*/*' },
                signal: controller.signal,
                body: JSON.stringify({
                    url: String(target),
                    method: 'GET',
                    mode: 'cors',
                    headers: { 'Accept': 'text/html,application/json,application/xhtml+xml' },
                    redirect: 'follow'
                })
            });
        } finally { clearTimeout(timer); }
    };
    const readResponse = async (api, target) => {
        const response = await fetchViaGateway(api, target);
        const body = await response.text();
        return { ok: response.ok, status: response.status, url: response.url || target, body, headers: response.headers };
    };
    const audit = async (api, rawUrl) => {
        let root;
        try { root = normalizeTarget(rawUrl); } catch (error) { return [line(`URL error: ${error.message}`, 'danger')]; }
        const output = [line(`WordPress public audit: ${root.origin}`, 'accent'), line('Mode: read-only GET through /api/proxy', 'muted')];
        try {
            const home = await readResponse(api, root.href);
            output.push(line(`Homepage: HTTP ${home.status}`, home.ok ? 'success' : 'warning'));
            const html = home.body.slice(0, 500000);
            const generator = html.match(/<meta[^>]+name=["']generator["'][^>]+content=["']([^"']+)["']/i) || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']generator["']/i);
            const wpDetected = /wordpress/i.test(generator?.[1] || '') || /\bwp-content\b|\bwp-includes\b|api\.w\.org/i.test(html) || /wordpress/i.test(home.headers?.get?.('x-powered-by') || '');
            output.push(line(`WordPress indicators: ${wpDetected ? 'detected' : 'not confirmed'}`, wpDetected ? 'success' : 'warning'));
            if (generator?.[1]) output.push(line(`Generator: ${generator[1].slice(0, 120)}`, 'muted'));
            for (const name of ['server', 'x-powered-by', 'x-pingback', 'link']) {
                const value = home.headers?.get?.(name);
                if (value) output.push(line(`${name}: ${value.slice(0, 220)}`, 'muted'));
            }
            const restUrl = new URL('wp-json/', root).href;
            const rest = await readResponse(api, restUrl);
            output.push(line(`Public REST index: HTTP ${rest.status}`, rest.ok ? 'success' : 'muted'));
            if (rest.ok) {
                try {
                    const data = JSON.parse(rest.body);
                    if (data.name) output.push(line(`Site: ${String(data.name).slice(0, 160)}`, 'info'));
                    if (data.description) output.push(line(`Description: ${String(data.description).slice(0, 180)}`, 'muted'));
                    if (Array.isArray(data.namespaces)) output.push(line(`REST namespaces: ${data.namespaces.slice(0, 12).join(', ')}`, 'muted'));
                    output.push(line('Public REST index parsed successfully.', 'success'));
                } catch { output.push(line('REST endpoint responded, but did not return a JSON index.', 'warning')); }
            }
            output.push(line('Scope: public homepage and REST index only; no credential or vulnerability testing.', 'muted'));
            return output;
        } catch (error) {
            output.push(line(`Gateway/request error: ${String(error?.name === 'AbortError' ? 'TIMEOUT' : error?.message || error).slice(0, 220)}`, 'danger'));
            output.push(line(`Gateway: ${DEFAULT_PROXY}/api/proxy`, 'muted'));
            return output;
        }
    };
    const activate = api => Object.freeze({
        wpcrack: async ({ args = [] } = {}) => {
            const action = String(args[0] || 'help').trim().toLowerCase();
            if (action === 'help' || action === '--help' || action === '-h') return [line(MANIFEST.help, 'muted'), line(`Usage: ${MANIFEST.usage}`)];
            if (action === 'proxy-test') {
                try {
                    const result = await readResponse(api, 'https://example.com/');
                    return [line(`Gateway: ${DEFAULT_PROXY}`, 'muted'), line(`Proxy test: HTTP ${result.status}`, result.ok ? 'success' : 'warning'), line(`Response length: ${result.body.length} bytes`, 'muted')];
                } catch (error) { return [line(`Proxy test failed: ${error?.message || error}`, 'danger')]; }
            }
            if (action === 'audit') {
                const target = args.slice(1).join(' ').trim();
                if (!target) return [line('Usage: wpcrack audit https://example.com', 'warning')];
                return audit(api, target);
            }
            return [line(`Unknown action: ${action}`, 'danger'), line(`Usage: ${MANIFEST.usage}`, 'muted')];
        }
    });
    const deactivate = () => true;
    const exported = Object.freeze({ manifest: MANIFEST, activate, deactivate });
    globalThis['__munitos_pkg_wpcrack'] = exported;
    if (typeof module === 'object' && module) module.exports = exported;
})();
