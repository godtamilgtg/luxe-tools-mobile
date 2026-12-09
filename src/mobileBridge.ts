import type { ActivityDraft, LuxeApi, Preset, PresenceResult, PresenceStatus, PresetResult } from '../shared/types';
import { cleanText, sanitizeDraft } from '../shared/validate';

/**
 * Phone/tablet bridge. Installed only when the Electron preload did not provide window.luxe.
 * Presets live in this app's own storage. Discord Rich Presence needs the Discord desktop app's
 * local IPC, which iOS and Android do not offer, so Start/Update report that plainly.
 */
const KEY = 'luxe.presets.v1';
const MAX = 100;
const IDLE: PresenceStatus = {
  phase: 'idle', applicationId: null, user: null, startedAt: null,
  detail: 'Editor and presets work on this phone. Sending Rich Presence needs the Discord desktop app.',
  recovery: null
};

const read = (): Preset[] => {
  try {
    const p: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    if (!Array.isArray(p)) return [];
    return p.filter((x) => typeof x?.id === 'string' && typeof x?.name === 'string')
      .map((x) => ({ id: x.id, name: cleanText(x.name, 40), draft: sanitizeDraft(x.draft), updatedAt: Number(x.updatedAt) || 0 }));
  } catch { return []; }
};
const write = (p: Preset[]) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage unavailable */ } };
const nm = (raw: unknown) => { const n = cleanText(raw, 80).trim(); return n.length >= 1 && n.length <= 40 ? n : null; };
const sorted = (p: Preset[]) => [...p].sort((a, b) => a.name.localeCompare(b.name));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

const unavailable = (): PresenceResult => ({
  ok: false,
  status: IDLE,
  error: {
    code: 'DISCORD_NOT_RUNNING',
    message: 'Rich Presence can’t be sent from a phone.',
    recovery: 'Build your activity here, save it as a preset, then use LUXE TOOLS on Windows to start it.'
  }
});

const api: LuxeApi = {
  presence: {
    start: async (_d: ActivityDraft) => unavailable(),
    update: async (_d: ActivityDraft) => unavailable(),
    stop: async () => unavailable(),
    status: async () => IDLE,
    onStatus: () => () => undefined
  },
  presets: {
    list: async (): Promise<PresetResult> => ({ ok: true, presets: sorted(read()) }),
    save: async (name, d): Promise<PresetResult> => {
      const p = read(); const n = nm(name);
      if (!n) return { ok: false, message: 'Preset names must be 1–40 characters.', presets: sorted(p) };
      const draft = sanitizeDraft(d);
      const ex = p.find((x) => x.name.toLowerCase() === n.toLowerCase());
      if (ex) Object.assign(ex, { draft, updatedAt: Date.now() });
      else if (p.length >= MAX) return { ok: false, message: `You can keep up to ${MAX} presets.`, presets: sorted(p) };
      else p.push({ id: uid(), name: n, draft, updatedAt: Date.now() });
      write(p);
      return { ok: true, presets: sorted(p), message: ex ? `Updated “${n}”.` : `Saved “${n}”.` };
    },
    rename: async (id, name): Promise<PresetResult> => {
      const p = read(); const n = nm(name); const t = p.find((x) => x.id === id);
      if (!t) return { ok: false, message: 'That preset no longer exists.', presets: sorted(p) };
      if (!n) return { ok: false, message: 'Preset names must be 1–40 characters.', presets: sorted(p) };
      if (p.some((x) => x.id !== id && x.name.toLowerCase() === n.toLowerCase())) return { ok: false, message: 'Another preset already uses that name.', presets: sorted(p) };
      t.name = n; write(p);
      return { ok: true, presets: sorted(p), message: `Renamed to “${n}”.` };
    },
    remove: async (id): Promise<PresetResult> => {
      const p = read(); const next = p.filter((x) => x.id !== id);
      if (next.length === p.length) return { ok: false, message: 'That preset no longer exists.', presets: sorted(p) };
      write(next);
      return { ok: true, presets: sorted(next), message: 'Preset deleted.' };
    }
  }
};

export function installMobileBridge(): void {
  if (!(window as { luxe?: LuxeApi }).luxe) window.luxe = api;
}
