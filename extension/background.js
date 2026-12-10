/* Hebrew UI – service worker.
 * Its only job: hand the packaged site files (registry, dictionary, optional CSS) to the
 * content script. It makes no network requests – every fetch below is a file inside the
 * extension package. */
async function readPackaged(path, type) {
  const res = await fetch(chrome.runtime.getURL(path));
  return type === 'json' ? res.json() : res.text();
}

function findSite(sites, host) {
  return sites.find((s) => s.hosts.some((h) => host === h || host.endsWith('.' + h)));
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.type !== 'hui:init') return;
  (async () => {
    const { sites, keep } = await readPackaged('sites/sites.json', 'json');
    const site = findSite(sites, msg.host);
    if (!site) return sendResponse({ site: null });
    const dict = await readPackaged('sites/' + site.dictionary, 'json');
    const css = site.css ? await readPackaged('sites/' + site.css, 'text') : '';
    sendResponse({ site, dict, css, keep: keep || [] });
  })().catch((err) => sendResponse({ site: null, error: String(err) }));
  return true; // async response
});

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') chrome.runtime.openOptionsPage();
});
