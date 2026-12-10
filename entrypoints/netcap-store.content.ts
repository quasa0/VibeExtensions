// Runtime-registered ISOLATED-world network response store, active ONLY on user-enabled sites.
//
// Keeps the bounded ring buffer in a private isolated-world closure so page JavaScript, third-party
// scripts, and XSS payloads can never read historical captured responses.

import {
  createNetcapStore,
  NETCAP_MSG_TAG,
  type CapturedRequest,
  type NetcapListOptions,
  type NetcapReadOptions,
} from '@/lib/netcap';

type NetcapStoreMsg =
  | { type: 'netcap.list'; opts?: NetcapListOptions }
  | { type: 'netcap.read'; opts: NetcapReadOptions };

export default defineContentScript({
  registration: 'runtime',
  exclude: ['safari'],
  main() {
    const store = createNetcapStore(Date.now());

    window.addEventListener('message', (ev: MessageEvent) => {
      if (ev.source !== window) return;
      const data = ev.data as { [NETCAP_MSG_TAG]?: unknown; entry?: Omit<CapturedRequest, 'id'> } | null;
      if (!data || data[NETCAP_MSG_TAG] !== true || !data.entry || typeof data.entry !== 'object') return;
      try {
        store.record(data.entry);
      } catch {
        /* ignore malformed entry */
      }
    });

    chrome.runtime.onMessage.addListener((msg: NetcapStoreMsg, _sender, sendResponse) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'netcap.list') {
        sendResponse(store.list(msg.opts));
        return;
      }
      if (msg.type === 'netcap.read') {
        sendResponse(store.read(msg.opts));
        return;
      }
    });
  },
});
