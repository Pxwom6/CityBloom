/**
 * The owner area's shared maps (docs/plans/map-codes.md): what is on the relay's shelf, newest first, each with
 * a picture of its land drawn from above (it carries no words, so the land is all there is to judge). Taking
 * one down stops its code at once, and the same map can't be shared again.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import type { OwnerApi, SharedMapRow, SharedMapUsage } from './api';
import { localDay, localWhen } from './time';
import { formatMapCode, fromBase64, parseMapCode } from '../../relay/mapWire';
import { customSource } from '../client/mapModel';
import { unpackMap } from '../client/mapPack';
import { drawFlatMap } from '../ui/mapPreview';

export function OwnerMaps(props: { api: OwnerApi; note: (t: string) => void }) {
  const { api, note } = props;
  const [rows, setRows] = useState<SharedMapRow[] | null>(null);
  const [usage, setUsage] = useState<SharedMapUsage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [find, setFind] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const load = () =>
    api.maps().then(
      (r) => {
        setRows(r.maps);
        setUsage(r.usage);
        setError(null);
      },
      (e: Error) => setError(e.message),
    );
  useEffect(() => {
    void load();
  }, []);
  // A code a player reports is found among them, however it is typed.
  const code = parseMapCode(find);
  const shown = rows?.filter((r) => !find.trim() || r.code === code || r.code.startsWith(find.toUpperCase()));
  return (
    <section class="owner-maps" data-testid="owner-maps">
      <div class="owner-filters">
        <label>
          Code{' '}
          <input
            type="text"
            value={find}
            placeholder="K7QM-2RXP"
            data-testid="owner-map-find"
            onInput={(e) => setFind(e.currentTarget.value)}
          />
        </label>
        {usage && (
          <span class="muted" data-testid="owner-map-usage">
            {usage.kept} kept ({(usage.bytes / 1e6).toFixed(1)} MB), {usage.today} new today,{' '}
            {usage.rowsToday} of {usage.rowsPerDay} rows today
          </span>
        )}
      </div>
      {error && <p class="owner-error">{error}</p>}
      {shown?.length === 0 && !error && <p class="muted">Nothing here.</p>}
      <ul class="owner-list">
        {shown?.map((r) => (
          <li key={r.code} class="owner-group owner-entry" data-testid={`owner-map-${r.code}`}>
            <button
              class="owner-entry-line owner-sub-line"
              aria-expanded={open === r.code}
              onClick={() => setOpen(open === r.code ? null : r.code)}
            >
              <b>{formatMapCode(r.code)}</b>
              <span class="muted">
                shared {localWhen(r.at)}, until {localDay(r.until - 1)}, {Math.round(r.bytes / 1024)} kB
              </span>
              {r.gone && <span class="owner-badge">Taken down</span>}
            </button>
            {open === r.code && !r.gone && (
              <Land api={api} code={r.code} note={note} reload={() => void load()} />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Land(props: { api: OwnerApi; code: string; note: (t: string) => void; reload: () => void }) {
  const { api, code, note } = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [bad, setBad] = useState(false);
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    let live = true;
    void api.map(code).then(
      (r) => {
        const bytes = fromBase64(r.map);
        const map = bytes && unpackMap(bytes);
        if (!live) return;
        setBad(!map);
        if (!map || !canvas.current) return;
        drawFlatMap(canvas.current, customSource(`owner:${code}`, map));
        setDrawn(true);
      },
      (e: Error) => note(e.message),
    );
    return () => {
      live = false;
    };
  }, [code]);
  const takeDown = () => {
    if (
      !confirm(`Take ${formatMapCode(code)} down? Its code stops working, and the map can’t be shared again.`)
    )
      return;
    void api.removeMap(code).then(
      () => {
        note('Taken down.');
        props.reload();
      },
      (e: Error) => note(e.message),
    );
  };
  return (
    <div class="owner-map-land">
      {bad ? (
        <p class="muted">Not a map the game would open: nobody can see it.</p>
      ) : (
        <canvas
          ref={canvas}
          role="img"
          aria-label="The land from above"
          aria-busy={!drawn}
          data-testid="owner-map-land"
        />
      )}
      <button class="owner-btn" data-testid="owner-map-delete" onClick={takeDown}>
        Take it down
      </button>
    </div>
  );
}
