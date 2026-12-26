import { Vector3 } from 'three';
import type { Game } from '../game';
import type { MapCheck, MapData } from '../sim/terrain/customMap';
import { downloadMap, writeMap } from './maps';
import { goTo } from './goTo';
import { openShareMap } from './mapDoor';

/** A change is in the draft within this long (ms). */
const DRAFT_MS = 5000;

/**
 * The map editor (M24) on the page: keeps the map being edited in the player's maps (a draft saved
 * within a few seconds of each change, and as the page is put away, so nothing is lost), runs the
 * playability check, exports the file, and starts a city on the map. Labels mark where the highway
 * and railway come in, and the places the check complains about. DESIGN.md §3.25.
 */
export class MapEditor {
  check: MapCheck | null = null;
  /** Changed since it was last saved. */
  dirty = false;
  private edits = 0;
  savedAt: string | null = null;
  private checkTimer: ReturnType<typeof setTimeout> | null = null;
  private draftTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly labels: HTMLDivElement;
  private readonly pool: HTMLDivElement[] = [];
  private readonly v = new Vector3();
  private frame = 0;

  constructor(
    private game: Game,
    /** The map's record in the player's maps. */
    readonly id: string,
  ) {
    this.labels = document.createElement('div');
    this.labels.className = 'district-labels editor-labels';
    this.labels.setAttribute('aria-hidden', 'true');
    game.renderer.canvas.parentElement!.appendChild(this.labels);
    void this.runCheck().catch(() => undefined);
  }

  /** The map was edited: check it again shortly, and keep a draft. */
  changed(): void {
    this.dirty = true;
    this.edits++;
    if (this.checkTimer) clearTimeout(this.checkTimer);
    this.checkTimer = setTimeout(() => void this.runCheck().catch(() => undefined), 700);
    // From the first change not kept yet: put off by each stroke, there was none while the player kept painting.
    this.draftTimer ??= setTimeout(() => void this.save(true), DRAFT_MS);
    this.game.notify();
  }

  private async exported(): Promise<{ map: MapData; check: MapCheck }> {
    const out = (await this.game.client.query({ type: 'exportMap' })) as { map: MapData; check: MapCheck };
    this.check = out.check;
    this.game.notify();
    return out;
  }

  async runCheck(): Promise<MapCheck> {
    return (await this.exported()).check;
  }

  /** Save to the player's maps: playable maps appear on the new-city screen. */
  async save(quiet = false): Promise<boolean> {
    if (this.draftTimer) clearTimeout(this.draftTimer);
    this.draftTimer = null;
    let map: MapData;
    let check: MapCheck;
    try {
      ({ map, check } = await this.exported());
      const { edits } = this;
      const info = await writeMap(this.id, map, check.ok);
      this.savedAt = info.savedAt;
      // (Painted on while it was being written: that is for the next draft.)
      this.dirty = this.edits !== edits;
    } catch {
      if (!quiet) this.game.toast('The map could not be saved in this browser.', 'bad', 5000);
      return false;
    }
    if (!quiet)
      this.game.toast(
        check.ok
          ? `Saved “${map.name}”. It’s playable: find it on the new-city screen.`
          : `Saved “${map.name}” as a draft. Fix ${check.problems.length === 1 ? 'the problem' : `the ${check.problems.length} problems`} to play it.`,
        check.ok ? 'ok' : 'info',
        5000,
      );
    this.game.notify();
    return check.ok;
  }

  async exportFile(): Promise<void> {
    try {
      downloadMap((await this.exported()).map);
    } catch {
      this.game.toast('The map couldn’t be exported. Try again in a moment.', 'bad', 5000);
    }
  }

  /** Leaving was refused once because the map wouldn't save: the second time it goes without. */
  private leaveUnsaved = false;

  /** To the main menu, the map saved first (as leaving a city does, `Game.quitToMenu`). */
  async leave(): Promise<void> {
    await this.save(true);
    if (this.dirty && !this.leaveUnsaved) {
      this.leaveUnsaved = true;
      this.game.toast(
        'The map could not be saved in this browser. Export it to a file, or choose Main menu again to leave without it.',
        'bad',
        9000,
      );
      return;
    }
    goTo(location.pathname);
  }

  /** Found a city on the map (saved first); an unplayable map says why instead. */
  async play(): Promise<void> {
    const ok = await this.save(true);
    const name = this.game.world.stats.map?.name ?? 'New Town';
    if (this.dirty) {
      this.game.toast(
        'The map could not be saved in this browser, so no city can be built on it yet.',
        'bad',
        6000,
      );
      return;
    }
    if (!ok) {
      this.game.toast(`Not playable yet: ${this.check?.problems[0]?.text ?? 'check the map'}`, 'bad', 6000);
      this.game.audio?.play('error');
      return;
    }
    const q = new URLSearchParams({ new: '1', map: this.id, name, difficulty: 'normal' });
    goTo(`${location.pathname}?${q.toString()}`);
  }

  /** Share the map with a code (saved first: what is shared is what is kept). */
  async share(): Promise<void> {
    await this.save(true);
    if (!this.dirty) return openShareMap(this.game, this.id);
    this.game.toast(
      'The map could not be saved in this browser, so it can’t have a code. Export it to a file instead.',
      'bad',
      6000,
    );
  }

  /** Each frame: the entry labels and the check's complaints, where they are on the map. */
  update(): void {
    if (++this.frame % 4 !== 0) return;
    const m = this.game.world.stats.map;
    const marks: { x: number; z: number; text: string; cls: string }[] = [];
    if (m) {
      marks.push({ x: 30, z: m.highwayZ, text: '→ Highway comes in here', cls: 'entry' });
      if (m.railZ !== null)
        marks.push({ x: 30, z: m.railZ, text: '→ Railway comes in here', cls: 'entry rail' });
    }
    for (const p of this.check?.problems ?? [])
      if (p.at) marks.push({ ...p.at, text: `⚠ ${p.text}`, cls: 'problem' });
    const r = this.game.renderer;
    const rect = r.canvas.getBoundingClientRect();
    while (this.pool.length < marks.length) {
      const el = document.createElement('div');
      this.labels.appendChild(el);
      this.pool.push(el);
    }
    this.pool.forEach((el, n) => {
      const mk = marks[n];
      if (!mk) {
        el.style.display = 'none';
        return;
      }
      this.v.set(mk.x, Math.max(0, this.game.world.heightAt(mk.x, mk.z)) + 8, mk.z).project(r.camera);
      if (this.v.z > 1 || Math.abs(this.v.x) > 1.05 || Math.abs(this.v.y) > 1.05) {
        el.style.display = 'none';
        return;
      }
      el.style.display = '';
      el.className = `district-label editor-label ${mk.cls}`;
      el.textContent = mk.text;
      el.style.transform = `translate(${((this.v.x + 1) / 2) * rect.width}px, ${((1 - this.v.y) / 2) * rect.height}px) translate(0, -50%)`;
    });
  }
}
