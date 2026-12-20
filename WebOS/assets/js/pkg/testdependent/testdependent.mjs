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
        name: 'testdependent',
        version: '3.0.0',
        description: 'Minimal package dependency and direct API integration check.',
        help: 'Verify that the test package dependency and standard direct APIs are available.',
        usage: 'testdependent paq',
        dependencies: ['test'],
        subcommands: { paq: 'Verify the declared dependency and the always-available question API.' }
    });
    const line = (text, cls = 'output') => Object.freeze({ type: 'line', text: String(text), cls });
    const activate = api => Object.freeze({
        testdependent: ({ args = [] } = {}) => {
            if (String(args[0] || '').toLowerCase() !== 'paq') return [line(`Usage: ${MANIFEST.usage}`, 'muted')];
            const checks = {
                direct: api?.execution === 'direct',
                question: typeof api?.question === 'function',
                fetch: typeof api?.network?.fetch === 'function',
                dependency: Boolean(globalThis['__munitos_pkg_test'])
            };
            const failed = Object.values(checks).filter(ok => !ok).length;
            return [line(`Dependency test: ${failed ? 'FAIL' : 'PASS'}`, failed ? 'danger' : 'success'),
                ...Object.entries(checks).map(([name, ok]) => line(`${name}: ${ok ? 'available' : 'missing'}`, ok ? 'success' : 'danger'))];
        }
    });
    const deactivate = () => true;
    const exported = Object.freeze({ manifest: MANIFEST, activate, deactivate });
    globalThis['__munitos_pkg_testdependent'] = exported;
    if (typeof module === 'object' && module) module.exports = exported;
})();
