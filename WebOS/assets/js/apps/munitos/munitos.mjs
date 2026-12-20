(() => {
  'use strict';

  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);

  const mount = ({ root }) => {
    const api = globalThis.MUNITOSApplicationsAPI;
    if (!api || typeof api.list !== 'function' || typeof api.popup?.open !== 'function') throw new Error('MUNITOS_APP_MANAGER_UNAVAILABLE');

    root.replaceChildren();
    const store = document.createElement('section');
    store.className = 'munitos-store';
    store.setAttribute('aria-labelledby', 'munitos-store-title');
    store.dataset.theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
    store.innerHTML = `
      <header class="store-header">
        <div><h1 id="munitos-store-title">MUNITOS SHOP</h1></div>
        <input class="store-search" type="search" placeholder="Search applications" aria-label="Search applications">
      </header>
      <div class="store-feature-art"><strong>Welcome, sir.</strong></div>
      <section class="store-list-view" data-store-list-view aria-labelledby="store-app-list-heading">
        <div class="store-section-title"><h2 id="store-app-list-heading">All applications</h2><span data-app-count role="status" aria-live="polite"></span></div>
        <section class="store-grid" data-app-grid aria-label="Available applications" aria-live="polite"></section>
      </section>`;
    root.append(store);

    const grid = store.querySelector('[data-app-grid]');
    const search = store.querySelector('.store-search');
    const count = store.querySelector('[data-app-count]');
    let appSnapshot = api.list();

    const appCard = app => `
      <article class="store-card" data-app-card="${escapeHTML(app.id)}" role="button" tabindex="0" aria-haspopup="dialog" aria-label="View details for ${escapeHTML(app.name)}">
        <div class="store-card-top"><img class="store-icon" src="${escapeHTML(app.icon)}" alt=""><div><h3>${escapeHTML(app.name)}</h3><small>Version ${escapeHTML(app.version)}</small></div></div>
        <p>${escapeHTML(app.description)}</p>
        <div class="store-card-status">${app.installed ? 'Installed' : 'Not installed'}</div>
      </article>`;

    const renderGrid = () => {
      const query = search.value.trim().toLowerCase();
      const visible = appSnapshot.filter(app => `${app.name} ${app.description} ${app.id}`.toLowerCase().includes(query));
      count.textContent = `${visible.length} apps`;
      grid.innerHTML = visible.map(appCard).join('') || '<div class="store-empty">No applications match this search.</div>';
    };

    const showActionMessage = (rootNode, message, isError = false) => {
      const old = rootNode.querySelector('[data-store-action-message]');
      old?.remove();
      const notice = document.createElement('p');
      notice.className = `store-action-message${isError ? ' is-error' : ''}`;
      notice.dataset.storeActionMessage = 'true';
      notice.setAttribute('role', isError ? 'alert' : 'status');
      notice.textContent = message;
      rootNode.querySelector('.store-detail-actions')?.before(notice);
    };

    const renderDetails = (popupRoot, app, popupId) => {
      const theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
      const surface = document.createElement('section');
      surface.className = 'munitos-store store-popup';
      surface.setAttribute('aria-labelledby', 'store-detail-title');
      surface.dataset.theme = theme;
      const screenshots = Array.isArray(app.screenshots) ? app.screenshots.slice(0, 3) : [];
      surface.innerHTML = `
        <div class="store-detail-head"><img class="store-icon" src="${escapeHTML(app.icon)}" alt=""><div><h2 id="store-detail-title">${escapeHTML(app.name)}</h2><p>${app.installed ? 'Installed' : 'Not installed'}</p></div></div>
        <dl class="store-app-metadata">
          <div><dt>Application name</dt><dd>${escapeHTML(app.name)}</dd></div>
          <div><dt>Application ID</dt><dd>${escapeHTML(app.id)}</dd></div>
          <div><dt>Version</dt><dd>${escapeHTML(app.version)}</dd></div>
        </dl>
        <div class="store-description"><h3>Description</h3><p>${escapeHTML(app.description)}</p></div>
        <div class="store-section-title"><h2>Screenshots</h2><span>${screenshots.length} / 3</span></div>
        ${screenshots.length ? `<div class="store-gallery">${screenshots.map((source, index) => `<img src="${escapeHTML(source)}" alt="${escapeHTML(app.name)} screenshot ${index + 1}" loading="lazy">`).join('')}</div>` : '<div class="store-empty">No screenshots are available for this application.</div>'}
        <div class="store-detail-actions"></div>`;

      const actions = surface.querySelector('.store-detail-actions');
      if (!app.installed) {
        const install = document.createElement('button');
        install.type = 'button'; install.className = 'store-button'; install.textContent = 'Install';
        install.addEventListener('click', async () => {
          install.disabled = true;
          try {
            const approved = await api.popup.confirm({
              appId: 'munitos', parentAppId: 'munitos', parentWindowId: popupId,
              titleSuffix: `Install ${app.name}`, mode: 'mandatory',
              message: `Install ${app.name} version ${app.version}?`,
              cancelLabel: 'Cancel', confirmLabel: 'Install'
            });
            if (!approved) { install.disabled = false; return; }
            await api.install(app.id);
            appSnapshot = api.list();
            renderGrid();
            const updated = appSnapshot.find(item => item.id === app.id);
            if (updated) renderDetails(popupRoot, updated, popupId);
          } catch (error) {
            showActionMessage(surface, `Installation failed: ${String(error?.message || error)}`, true);
            install.disabled = false;
          }
        });
        actions.append(install);
      } else {
        const installed = document.createElement('span');
        installed.className = 'store-installed-label';
        installed.textContent = 'Already installed';
        actions.append(installed);
      }

      if (app.installed && !app.defaultInstalled && app.id !== 'munitos') {
        const uninstall = document.createElement('button');
        uninstall.type = 'button'; uninstall.className = 'store-button secondary'; uninstall.textContent = 'Uninstall';
        uninstall.addEventListener('click', async () => {
          uninstall.disabled = true;
          try {
            const approved = await api.popup.confirm({
              appId: 'munitos', parentAppId: 'munitos', parentWindowId: popupId,
              titleSuffix: `Uninstall ${app.name}`, mode: 'mandatory', danger: true,
              message: `Remove ${app.name} from this MUNITOS installation?`,
              cancelLabel: 'Cancel', confirmLabel: 'Uninstall'
            });
            if (!approved) { uninstall.disabled = false; return; }
            api.uninstall(app.id);
            appSnapshot = api.list();
            renderGrid();
            const updated = appSnapshot.find(item => item.id === app.id);
            if (updated) renderDetails(popupRoot, updated, popupId);
          } catch (error) {
            showActionMessage(surface, `Uninstall failed: ${String(error?.message || error)}`, true);
            uninstall.disabled = false;
          }
        });
        actions.append(uninstall);
      }
      popupRoot.replaceChildren(surface);
    };

    const openDetails = id => {
      const app = appSnapshot.find(item => item.id === id);
      if (!app) return;
      void api.popup.open({
        appId: 'munitos', parentAppId: 'munitos', titleSuffix: app.name,
        mode: 'optional', kind: 'content', width: 720, height: 620,
        render: ({ root: popupRoot, id: popupId }) => renderDetails(popupRoot, app, popupId)
      }).catch(error => console.error('Unable to open application details:', error));
    };

    search.addEventListener('input', renderGrid);
    store.addEventListener('click', event => {
      const card = event.target.closest('[data-app-card]');
      if (card && !event.target.closest('button')) openDetails(card.dataset.appCard);
    });
    store.addEventListener('keydown', event => {
      const card = event.target.closest('[data-app-card]');
      if (card && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        openDetails(card.dataset.appCard);
      }
    });

    const unsubscribe = api.subscribe(snapshot => { appSnapshot = snapshot; renderGrid(); });
    renderGrid();
    return () => { unsubscribe?.(); root.replaceChildren(); };
  };

  window.dispatchEvent(new CustomEvent('munitos-internal:application-module-ready', {
    detail: Object.freeze({ id: 'munitos', mount })
  }));
})();
