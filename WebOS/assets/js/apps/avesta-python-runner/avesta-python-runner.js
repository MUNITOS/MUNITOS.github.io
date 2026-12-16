(() => {
  'use strict';

  const APP_ID = 'avesta-python-runner';
  const WEBSITE_URL = 'https://Avesta-cyber-team.lovable.app/tools';

  const mount = ({ root }) => {
    if (!root) throw new Error('AVESTA_RUNNER_ROOT_UNAVAILABLE');

    const previousStyle = root.getAttribute('style');
    root.style.setProperty('padding', '0', 'important');
    root.style.setProperty('overflow', 'hidden', 'important');
    root.style.setProperty('height', '100%', 'important');

    const surface = document.createElement('main');
    surface.className = 'avesta-python-runner-surface';

    const welcome = document.createElement('section');
    welcome.className = 'avesta-python-runner-welcome';

    const heading = document.createElement('h1');
    heading.className = 'avesta-python-runner-title';
    heading.textContent = 'Welcome Sir';

    const runButton = document.createElement('button');
    runButton.className = 'avesta-python-runner-button';
    runButton.type = 'button';
    runButton.textContent = 'Run WebSite';
    runButton.addEventListener('click', () => {
      const frame = document.createElement('iframe');
      frame.className = 'avesta-python-runner-frame';
      frame.title = 'Avesta Cyber Team tools';
      frame.src = WEBSITE_URL;
      frame.loading = 'eager';
      frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-forms allow-downloads allow-modals');
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.allow = 'fullscreen';
      surface.classList.add('is-running');
      surface.replaceChildren(frame);
    }, { once: true });

    welcome.append(heading, runButton);
    surface.append(welcome);
    root.replaceChildren(surface);

    return () => {
      surface.querySelector('iframe')?.setAttribute('src', 'about:blank');
      root.replaceChildren();
      if (previousStyle === null) root.removeAttribute('style');
      else root.setAttribute('style', previousStyle);
    };
  };

  window.dispatchEvent(new CustomEvent('munitos-internal:application-module-ready', {
    detail: Object.freeze({ id: APP_ID, mount })
  }));
})();
