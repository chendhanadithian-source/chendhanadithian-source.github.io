// The download buttons: <a data-download="language|editor|ide"> downloads that product's newest release.
//
// Where the files come from (set ONE of these when Althea is published):
//   github  'YOUR-GITHUB-NAME': the newest release of github.com/YOUR-GITHUB-NAME/althea (the language
//           and the editor) and of .../althea-studio (the IDE). Publishing a release there is all a new
//           version needs: the buttons find it by itself.
//   local   files beside this website, in its downloads folder (Althea-Language.zip, Althea-Editor.zip,
//           AltheaStudioSetup.exe): for a website that hosts its own files, and for trying the buttons.
const ALTHEA_DOWNLOADS = {
  github: 'chendhanadithian-source',
  local: 'downloads/',
  products: {
    language: { name: 'Althea language', repo: 'althea-downloads', file: /^Althea-Language-[\d.]+\.zip$/i, local: 'Althea-Language.zip', what: 'Windows · zip' },
    editor: { name: 'Althea Editor', repo: 'althea-downloads', file: /^Althea-Editor-[\d.]+\.zip$/i, local: 'Althea-Editor.zip', what: 'Windows · zip · includes the language' },
    'language-linux': { name: 'Althea language for Linux', repo: 'althea-downloads', file: /^Althea-Language-[\d.]+-linux-x64\.tar\.gz$/i, local: 'Althea-Language-linux-x64.tar.gz', what: 'Linux · x86-64 · tar.gz' },
    'language-mac': { name: 'Althea language for Mac', repo: 'althea-downloads', file: /^Althea-Language-[\d.]+-mac-arm64\.tar\.gz$/i, local: 'Althea-Language-mac-arm64.tar.gz', what: 'Mac · Apple Silicon · preview' },
    'editor-linux': { name: 'Althea Editor for Linux', repo: 'althea-downloads', file: /^Althea-Editor-[\d.]+-linux-x64\.tar\.gz$/i, local: 'Althea-Editor-linux-x64.tar.gz', what: 'Linux · x86-64 · includes the language' },
    'editor-mac': { name: 'Althea Editor for Mac', repo: 'althea-downloads', file: /^Althea-Editor-[\d.]+-mac-arm64\.tar\.gz$/i, local: 'Althea-Editor-mac-arm64.tar.gz', what: 'Mac · Apple Silicon · preview · includes the language' },
    // the IDE: coming soon (its line back here, and its buttons on the pages, when it is released)
    // ide: { name: 'Althea IDE', repo: 'althea-studio', file: /^AltheaStudioSetup-[\d.]+\.exe$/i, local: 'AltheaStudioSetup.exe', what: 'Windows · installer' },
  },
};

(() => {
const config = ALTHEA_DOWNLOADS;
const buttons = [...document.querySelectorAll('[data-download]')];
if (!buttons.length) return;

// the visitor's system: a language button outside the Windows/Linux/Mac row gives that system's download
const ua = navigator.userAgent || '';
const os = /iPhone|iPad|iPod|Android/.test(ua) ? '' : /Macintosh|Mac OS X/.test(ua) ? 'mac' : /Linux|X11; (Ubuntu|Fedora)/.test(ua) ? 'linux' : 'windows';
const osName = { mac: 'Mac', linux: 'Linux', windows: 'Windows' };
for (const button of buttons) {
  const base = button.dataset.download.replace(/-(linux|mac)$/, '');
  if (button.closest('.os-row')) { if (button.dataset.download === `${base}-${os}` || (os === 'windows' && button.dataset.download === base)) button.classList.add('os-match'); continue; }
  if ((base !== 'language' && base !== 'editor') || button.dataset.download !== base || (os !== 'mac' && os !== 'linux')) continue;
  const meta = button.parentElement.querySelector(`.download-meta[data-for="${base}"]`);
  button.dataset.download = `${base}-${os}`;
  if (meta) meta.dataset.for = `${base}-${os}`;
  const label = [...button.childNodes].reverse().find((n) => n.nodeType === 3 && n.textContent.trim());
  if (label) label.textContent = `${label.textContent.trim()} for ${osName[os]}`;
}

const size = (bytes) => bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : bytes >= 1e6 ? `${Math.round(bytes / 1e6)} MB` : `${Math.max(1, Math.round(bytes / 1e3))} KB`;

// the repository's published releases, newest first, asked once a visit (GitHub allows 60 questions
// an hour per visitor); a system whose file the newest release lacks gets the newest release that has
// one (a release can come out for Windows before its Linux and Mac builds are ready)
const releases = {};
function publishedReleases(repo) {
  if (!releases[repo]) {
    const key = `altheaReleases:${config.github}/${repo}`;
    let kept = null;
    try { kept = JSON.parse(sessionStorage.getItem(key) || 'null'); } catch (e) {}
    releases[repo] = kept ? Promise.resolve(kept)
      : fetch(`https://api.github.com/repos/${config.github}/${repo}/releases?per_page=10`, { headers: { Accept: 'application/vnd.github+json' } })
        .then((r) => (r.ok ? r.json() : null))
        .then((list) => {
          if (!Array.isArray(list)) return null;
          const slim = list.filter((r) => !r.draft && !r.prerelease)
            .map((r) => ({ tag: r.tag_name, page: r.html_url, assets: (r.assets || []).map((a) => ({ name: a.name, url: a.browser_download_url, size: a.size })) }));
          try { sessionStorage.setItem(key, JSON.stringify(slim)); } catch (e) {}
          return slim;
        })
        .catch(() => null);
  }
  return releases[repo];
}

// where a product's file is: { url, version, bytes } or null when it is not out yet. A button with
// data-version="2" takes only Althea 2's releases (none for its system yet: "coming soon")
async function locate(product, major) {
  if (config.github) {
    const list = (await publishedReleases(product.repo)) || [];
    for (const release of list) {
      if (major && !new RegExp(`^v?${major}\\.`, 'i').test(release.tag || '')) continue;
      const asset = release.assets.find((a) => product.file.test(a.name));
      if (asset) return { url: asset.url, version: String(release.tag || '').replace(/^v/i, ''), bytes: asset.size };
    }
    return null;
  }
  if (config.local) {
    const url = config.local + product.local;
    try {
      const reply = await fetch(url, { method: 'HEAD', cache: 'no-store' });
      if (!reply.ok) return null;
      return { url, version: '', bytes: Number(reply.headers.get('content-length')) || 0 };
    } catch (e) { return null; }
  }
  return null;
}

// a short note under the buttons: "Downloading…", or why there is nothing yet
let note = null;
function say(text) {
  if (!note) {
    note = document.createElement('div');
    note.className = 'download-note';
    document.body.appendChild(note);
  }
  note.textContent = text;
  note.classList.add('show');
  clearTimeout(say.timer);
  say.timer = setTimeout(() => note.classList.remove('show'), 4200);
}

const asked = {};
const find = (id, major) => asked[`${id}@${major}`] || (asked[`${id}@${major}`] = locate(config.products[id], major));

for (const button of buttons) {
  const id = button.dataset.download;
  const product = config.products[id];
  if (!product) continue;
  const meta = button.parentElement.querySelector(`.download-meta[data-for="${id}"]`);
  button.classList.add('download-pending');
  const major = button.dataset.version || '';
  const system = id.endsWith('-mac') ? 'Mac' : id.endsWith('-linux') ? 'Linux' : 'Windows';
  let ready = null;   // the file, once found (the click is decided at once: it cannot wait)
  find(id, major).then((where) => {
    ready = where;
    button.classList.remove('download-pending');
    if (where) {
      button.href = where.url;
      if (where.url.startsWith(config.local || '\0')) button.setAttribute('download', '');
      button.classList.add('download-ready');
      if (meta) meta.textContent = [product.what, where.version && `v${where.version}`, where.bytes && size(where.bytes)].filter(Boolean).join(' · ');
    } else {
      button.classList.add('download-soon');
      const label = [...button.childNodes].reverse().find((n) => n.nodeType === 3 && n.textContent.trim());
      if (label) label.textContent = button.closest('.os-row') ? `${label.textContent.trim()}: coming soon` : `Coming soon for ${system}`;
      if (meta) meta.textContent = `${product.what} · coming soon`;
    }
  });
  button.addEventListener('click', (e) => {
    if (!ready) {
      e.preventDefault();
      say(button.classList.contains('download-pending') ? 'One moment: finding the newest version…'
        : major ? `Althea ${major} for ${system} is coming soon.` : `The ${product.name} download is coming soon.`);
      return;
    }
    say(`Downloading the ${product.name}…`);
  });
}
})();
