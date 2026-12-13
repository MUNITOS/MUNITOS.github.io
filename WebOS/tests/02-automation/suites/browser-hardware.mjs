import { createMunitosRuntime, executeMunitosCommand } from '../../_shared/munitos-vm.mjs';
import { result, normalizeError } from '../../_shared/assertions.mjs';

const strip = value => String(value ?? '').replace(/<[^>]*>/g, '').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&');

export async function runBrowserHardwareTests(root) {
  const outcomes = [];
  const add = (id, passed, summary, details = {}) => outcomes.push(result(id, passed ? 'PASS' : 'FAIL', summary, details));
  let runtime;
  try {
    runtime = await createMunitosRuntime(root);
    const nav = runtime.sandbox.navigator;
    nav.hardwareConcurrency = 6;
    nav.deviceMemory = 8;
    nav.platform = 'Linux x86_64';
    nav.vendor = 'QA Browser Vendor';
    nav.userAgent = 'QA Browser/120.0';
    nav.userAgentData = {
      platform: 'Linux', brands: [{ brand: 'Chromium', version: '120' }],
      async getHighEntropyValues() { return { architecture: 'x86', bitness: '64', model: '', platformVersion: '6.8' }; }
    };
    nav.connection = { effectiveType: '4g', downlink: 25.5, rtt: 42, saveData: false };
    nav.gpu = { async requestAdapter() { return { info: { vendor: 'QA GPU Vendor', architecture: 'test-arch', device: 'QA Adapter', description: 'QA WebGPU Adapter' } }; } };
    nav.getBattery = async () => ({ charging: true, level: 0.83, chargingTime: 1200, dischargingTime: Infinity });
    nav.usb = { async getDevices() { return [{ vendorId: 0x1234, productId: 0xabcd, manufacturerName: 'QA Devices', productName: 'Authorized USB Device' }]; } };
                                                                                 
                                                                              
    nav.storage = {
      async estimate() { return { usage: 157286400, quota: 1073741824 }; },
      async persisted() { return true; }
    };
    runtime.sandbox.screen = { width: 1920, height: 1080, availWidth: 1920, availHeight: 1040, colorDepth: 24, pixelDepth: 24 };
    runtime.sandbox.innerWidth = 1365;
    runtime.sandbox.innerHeight = 768;
    runtime.sandbox.devicePixelRatio = 2;
    runtime.sandbox.performance.memory = { usedJSHeapSize: 25 * 1024 * 1024, totalJSHeapSize: 64 * 1024 * 1024, jsHeapSizeLimit: 2048 * 1024 * 1024 };

    const stats = runtime.internalApi.commands.filesystem.stats();
    const total = Number(stats?.limits?.maxTotalBytes);
    const expectedCapacity = Number.isFinite(total) ? runtime.internalApi.commands.filesystem.humanSize(total) : 'Unknown';
    const cases = [
      ['lscpu', /Architecture:\s+x86_64[\s\S]*CPU op-mode bitness:\s+64[\s\S]*CPU\(s\):\s+6[\s\S]*Platform:\s+Linux[\s\S]*Device model:\s+Unknown/i],
      ['nproc', /^6$/],
      ['arch', /^x86_64$/],
      ['getconf _NPROCESSORS_ONLN', /^6$/],
      ['getconf _NPROCESSORS_CONF', /^6$/],
      ['getconf LONG_BIT', /^64$/],
      ['lsmem', /Runtime heap used:[\s\S]*Runtime heap committed:[\s\S]*Runtime heap limit:[\s\S]*Device memory estimate:\s+8 GB \(estimated\)[\s\S]*MUNITOS VFS storage budget:/i],
      ['free -h', /Runtime Heap Used:[\s\S]*Runtime Heap Committed:[\s\S]*Runtime Heap Limit:[\s\S]*Device Memory Estimate:\s+8 GB \(estimated\)/i],
      ['df -h', /Filesystem[\s\S]*MUNITOS-VFS[\s\S]*\/\s*(?:Nodes:|$)/i],
      ['storageinfo', /VFS Usage:[\s\S]*VFS Capacity:[\s\S]*Remaining Space:[\s\S]*Node Count:[\s\S]*Maximum Nodes:[\s\S]*Maximum File Size:[\s\S]*Persistence Status:[\s\S]*Local Writes:[\s\S]*IndexedDB Writes:/i],
      ['lsblk', /NAME\s+SIZE\s+TYPE\s+MOUNTPOINT[\s\S]*MUNITOS-VFS[\s\S]*managed\s+\//i],
      ['gpuinfo', /GPU Adapter: QA GPU Vendor \/ test-arch \/ QA Adapter \/ QA WebGPU Adapter/i],
      ['screeninfo', /Screen: 1920x1080[\s\S]*Available Area: 1920x1040[\s\S]*Viewport: 1365x768[\s\S]*Color Depth: 24 bits[\s\S]*Pixel Depth: 24 bits[\s\S]*Device Pixel Ratio: 2/i],
      ['battery', /Charging: yes[\s\S]*Level: 83%[\s\S]*Charging Time: 1200 seconds[\s\S]*Discharging Time: Unknown/i],
      ['networkinfo', /Connectivity: Online[\s\S]*Effective Type: 4g[\s\S]*Downlink Estimate: 25\.5 Mbps \(estimated\)[\s\S]*RTT Estimate: 42 ms \(estimated\)[\s\S]*Save Data: Disabled/i],
      ['lsusb', /1234:abcd QA Devices Authorized USB Device/i],
      ['browserinfo', /User Agent: QA Browser\/120\.0[\s\S]*Platform: Linux[\s\S]*Browser Brands: Chromium\/120/i],
      ['uname -a', /^MUNITOS\s+munitos\s+2\.9\.1\s+MUNITOS-Managed-Runtime\s+x86_64\s+MUNITOS WebOS$/i],
      ['uptime', /up\s+\d{2}:\d{2}:\d{2}/i],
      ['neofetch', /MUNITOS WebOS[\s\S]*OS\s+: MUNITOS WebOS[\s\S]*Runtime\s+: MUNITOS-Managed-Runtime[\s\S]*VFS\s+:/i],
      ['sysinfo', /MUNITOS System Information[\s\S]*OS\s+: MUNITOS WebOS[\s\S]*Runtime\s+: MUNITOS-Managed-Runtime[\s\S]*VFS\s+:/i],
      ['sw', /Registration: Not Registered[\s\S]*Controller: None[\s\S]*State: Unknown[\s\S]*Lifecycle: Inactive/i]
    ];
    for (const [command, pattern] of cases) {
      const execution = await executeMunitosCommand(runtime, command, { timeoutMs: 15000 });
      const output = strip(execution.output).trim();
      const passed = execution.exitCode === 0 && pattern.test(output);
      add(`hardware:${command.replace(/\s+/g, '-')}`, passed,
        `${command} reports measured environment values, managed-runtime identity, or Unknown for absent fields.`,
        { exitCode: execution.exitCode, expectedPattern: String(pattern), output: output.slice(0, 1800) });
    }
    const userAgentData = nav.userAgentData;
    nav.userAgentData = undefined;
    nav.platform = 'Linux aarch64';
    nav.userAgent = 'QA Linux arm64';
    const architectureFallback = await executeMunitosCommand(runtime, 'arch', { timeoutMs: 10000 });
    add('hardware:arch-fallback-without-user-agent-data', architectureFallback.exitCode === 0 && /^aarch64$/.test(strip(architectureFallback.output).trim()),
      'arch uses explicit ARM64 platform/User-Agent tokens when User-Agent Client Hints are unavailable.',
      { exitCode: architectureFallback.exitCode, output: strip(architectureFallback.output) });
    nav.userAgentData = userAgentData;
    nav.platform = 'Linux x86_64';
    nav.userAgent = 'QA Browser/120.0';

    const df = strip((await executeMunitosCommand(runtime, 'df -h')).output);
    const storage = strip((await executeMunitosCommand(runtime, 'storageinfo')).output);
    const lsblk = strip((await executeMunitosCommand(runtime, 'lsblk')).output);
    const vfsCapacity = Number.isFinite(total) && df.includes(expectedCapacity) && storage.includes(expectedCapacity) && lsblk.includes(expectedCapacity);
    add('hardware:vfs-capacity-is-authoritative', vfsCapacity,
      'df, storageinfo and lsblk use filesystem.stats().limits.maxTotalBytes rather than origin quota estimates.',
      { expectedCapacity, df, storageinfo: storage, lsblk, injectedOriginQuota: '1 GiB' });

    const forbiddenText = 'The requested operation is outside the execution privileges assigned to MUNITOS-managed commands.';
    for (const [id, input, name] of [
      ['lsns', 'lsns', 'lsns'],
      ['getconf-page-size', 'getconf PAGE_SIZE', 'getconf'],
      ['mknod-character', 'mknod /home/munitos/qa-char c 1 1', 'mknod'],
      ['mknod-block', 'mknod /home/munitos/qa-block b 1 1', 'mknod']
    ]) {
      const execution = await executeMunitosCommand(runtime, input, { timeoutMs: 10000 });
      const output = strip(execution.output).trim();
      add(`hardware:central-forbidden-${id}`, execution.exitCode === 126
        && output.includes(`${name}: operation is restricted by the MUNITOS security policy.`)
        && output.includes(forbiddenText)
        && !/not exposed|browser runtime|browser API/i.test(output),
      `${input} uses the shared MUNITOS policy handler with exit code 126.`,
      { exitCode: execution.exitCode, output });
    }

    const noDevicesRuntime = await createMunitosRuntime(root);
    try {
      const emptyUsb = await executeMunitosCommand(noDevicesRuntime, 'lsusb', { timeoutMs: 10000 });
      const noSw = await executeMunitosCommand(noDevicesRuntime, 'sw', { timeoutMs: 10000 });
      const gpu = await executeMunitosCommand(noDevicesRuntime, 'gpuinfo', { timeoutMs: 10000 });
      const unknownHardware = [emptyUsb.exitCode === 0 && /No managed USB devices registered\./.test(strip(emptyUsb.output)),
        noSw.exitCode === 0 && /Registration: Not Registered/.test(strip(noSw.output)),
        gpu.exitCode === 0 && /GPU Adapter: Unknown/.test(strip(gpu.output))];
      add('hardware:missing-optional-data-is-nonfatal', unknownHardware.every(Boolean),
        'Absent USB, Service Worker and GPU information is represented as empty/Unknown without failing the commands.',
        { lsusb: strip(emptyUsb.output), sw: strip(noSw.output), gpuinfo: strip(gpu.output), exitCodes: [emptyUsb.exitCode, noSw.exitCode, gpu.exitCode] });
    } finally {
      try { await noDevicesRuntime.close(); } catch { }
    }

    const outputsToAudit = [];
    for (const [command] of cases) {
      const execution = await executeMunitosCommand(runtime, command, { timeoutMs: 15000 });
      outputsToAudit.push(`${command}\n${strip(execution.output).trim()}`);
    }
    const auditedText = outputsToAudit.join('\n');
    const browserExcuses = /not exposed by browser|not exposed to browser|browser runtime limitation|physical memory is not exposed|StorageManager is unavailable|browser API limitation/i.test(auditedText);
    const fabricatedHostClaims = /Host kernel details|Physical RAM used\/free|\b(?:sda|vda|nvme0n1)\b|Page Size:\s*4096|CPU vendor:\s*(?!Unknown)/i.test(auditedText);
    add('hardware:managed-output-no-browser-excuses-or-fabrication', !browserExcuses && !fabricatedHostClaims,
      'Hardware and runtime commands avoid browser-oriented excuses and do not invent host kernel, block devices, RAM, or page-size values.',
      { browserExcuses, fabricatedHostClaims });
  } catch (error) {
    outcomes.push(result('hardware:unexpected-error', 'FAIL', 'The managed hardware information suite terminated unexpectedly.', { error: normalizeError(error) }));
  } finally {
    try { await runtime?.close(); } catch { }
  }
  return outcomes;
}
