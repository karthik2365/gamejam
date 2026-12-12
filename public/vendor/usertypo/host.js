/* SPDX-License-Identifier: AGPL-3.0-only
 * Local host adapter. The upstream game scripts are unchanged.
 */
(function () {
  'use strict';
  const games = {
    'tile-type': { name: 'Tile Type', root: 'tt-root', className: 'tt-page', api: 'usertypoTileType', page: './pages/minigames/tile-type.html', dependencies: ['./minigames/src/tile-type/songs.js'] },
    'tug-of-type': { name: 'Tug of Type', root: 'tt-root', className: 'tt-page', api: 'usertypoTugOfType' },
    'type-bomb': { name: 'Type Bomb', root: 'tb-root', className: 'tb-page', api: 'usertypoTypeBomb' },
    'type-shooter': { name: 'Type Shooter', root: 'ts-root', className: 'ts-page', api: 'usertypoTypeShooter' },
  };
  const id = new URLSearchParams(location.search).get('game');
  const game = games[id];
  const loading = document.getElementById('import-loading');
  if (!game) {
    loading.textContent = 'Unknown game. Return to the minigames homepage.';
    return;
  }
  document.title = game.name;
  document.body.dataset.game = id;
  let toastTimer;
  window.usertypoNotifications = {
    showToast(message) {
      const toast = document.getElementById('import-toast');
      toast.textContent = message;
      toast.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { toast.hidden = true; }, 4000);
    },
  };
  const loadScript = source => new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = source;
    script.dataset.usertypoLazy = source;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`Could not load ${source}`));
    document.head.appendChild(script);
  });
  async function start() {
    let root;
    if (game.page) {
      const response = await fetch(game.page);
      if (!response.ok) throw new Error('Could not load original game page');
      const page = new DOMParser().parseFromString(await response.text(), 'text/html');
      const original = page.querySelector('main.tt-page');
      if (!original) throw new Error('Original game root is missing');
      page.querySelectorAll('style').forEach(style => document.head.appendChild(document.importNode(style, true)));
      root = document.importNode(original, true);
    } else {
      root = document.createElement('main');
      root.className = game.className;
    }
    root.id = game.root;
    document.getElementById('import-root').replaceWith(root);
    for (const dependency of game.dependencies || []) await loadScript(dependency);
    await loadScript(`./minigames/src/${id}/game.js`);
    window[game.api].mount(root);
    loading.remove();
  }
  start().catch(error => {
    loading.textContent = `Could not start ${game.name}. Please reload.`;
    console.error(error);
  });
  document.addEventListener('click', event => {
    const anchor = event.target.closest('a[href]');
    if (!anchor || new URL(anchor.href).pathname !== '/minigames') return;
    event.preventDefault();
    if (window.parent !== window)
      window.parent.postMessage({ type: 'keyclash:minigame-back' }, location.origin);
    else location.href = '/';
  });
  window.addEventListener('pagehide', () => {
    clearTimeout(toastTimer);
    const api = window[game.api];
    if (api?.destroy) api.destroy();
    else api?.unmount();
  }, { once: true });
})();
