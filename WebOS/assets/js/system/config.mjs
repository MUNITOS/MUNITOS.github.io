(() => {
    'use strict';
    const freeze = value => {
        if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value;
        for (const item of Object.values(value)) freeze(item);
        return Object.freeze(value);
    };
    const config = freeze({
        version: '3.0.0',
        system: {
            name: 'MUNITOS WebOS',
            id: 'munitos',
            version: '3.0.0',
            hostname: 'MUNITOS',
            description: 'MUNITOS browser-native operating environment',
            runtime: 'browser'
        },
        paths: {
            home: '/home/munitos',
            rootHome: '/root',
            shadow: '/etc/shadow',
            programs: '/Program Files',
            packages: '/Program Files (x86)',
            appCatalog: 'assets/js/apps/index.json'
        },
        core: {
            defaultUser: 'munitos',
            accounts: [
                { username: 'root', displayName: 'Administrator', uid: 0, gid: 0, gecos: 'Administrator', home: '/root', shell: '/bin/sh', groups: ['root', 'wheel', 'shadow', 'sudo'] },
                { username: 'munitos', displayName: 'User', uid: 1000, gid: 1000, gecos: 'User', home: '/home/munitos', shell: '/bin/sh', groups: ['users', 'munitos', 'sudo'] }
            ],
            groups: [
                { name: 'root', gid: 0, members: ['root'] },
                { name: 'wheel', gid: 10, members: ['root'] },
                { name: 'users', gid: 100, members: ['munitos'] },
                { name: 'munitos', gid: 1000, members: ['munitos'] },
                { name: 'sudo', gid: 27, members: ['munitos'] },
                { name: 'shadow', gid: 42, members: ['root'] }
            ],
            password: {
                hashScheme: 'pbkdf2-sha256',
                iterations: 600000,
                minLength: 12,
                maxLength: 128,
                maxBytes: 1024
            }
        },
        kernel: {
            version: '3.0.0',
            packageCacheVersion: 3,
            packageCacheName: 'munitos-package-runtime-v3',
            packageTimeoutMs: 30000,
            packageLoadRetries: 2,
            schedulerYieldMs: 0,
            maxParallelPackages: 12,
            enableCacheStorage: true,
            enablePersistentStorage: true,
            enableBrowserFsAdapters: true,
            packageRegistryStorageKey: 'munitos-terminal-ui:pkg-registry:v1',
            packageCacheStorageKey: 'munitos-terminal-ui:pkg-cache:v1:1',
            packageDataStoragePrefix: 'munitos.package.data.v1:'
        }
    });
    Object.defineProperty(globalThis, 'MUNITOSConfig', {
        value: config,
        writable: false,
        configurable: false,
        enumerable: true
    });
})();
