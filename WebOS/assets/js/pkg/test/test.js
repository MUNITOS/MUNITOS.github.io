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
        name: 'test',
        version: '2.9.1',
        description: 'Minimal MUNITOS package author smoke test.',
        help: 'Run the package runtime smoke test.',
        usage: 'test paq',
        subcommands: { paq: 'Verify direct package execution and the standard command output contract.' }
    });
    const line = (text, cls = 'output') => Object.freeze({ type: 'line', text: String(text), cls });
    const activate = api => Object.freeze({
        test: ({ args = [] } = {}) => {
            const action = String(args[0] || '').trim().toLowerCase();
            if (action !== 'paq') return [line(`Usage: ${MANIFEST.usage}`, 'muted')];
            const checks = {
                direct: api?.execution === 'direct',
                question: typeof api?.question === 'function',
                network: typeof api?.network?.fetch === 'function',
                window: typeof api?.window === 'object',
                noCoreOrFilesystemInjection: !['core', 'filesystem', 'fs'].some(key => Object.hasOwn(api || {}, key))
            };
            const failed = Object.entries(checks).filter(([, ok]) => !ok).map(([name]) => name);
            return [
                line(`PAQ: ${failed.length ? 'FAIL' : 'PASS'}`, failed.length ? 'danger' : 'success'),
                ...Object.entries(checks).map(([name, ok]) => line(`${name}: ${ok ? 'available' : 'missing'}`, ok ? 'success' : 'danger'))
            ];
        }
    });
    const deactivate = () => true;
    const exported = Object.freeze({ manifest: MANIFEST, activate, deactivate });
    globalThis['__munitos_pkg_test'] = exported;
    if (typeof module === 'object' && module) module.exports = exported;
})();
