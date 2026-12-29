import { requirementStatus, type RequirementContext } from '../data/projects';
import { treeProgress, type TierKey } from '../data/research';
import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import { BUILDABLE_ROADS, ROAD_TYPES, type RoadTypeId } from '../data/roads';
import type { ZoneLetter } from '../data/zones';
import type { RoadMode } from '../tools/roadTool';
import { LONG_PRESS_MS, type ToolId } from '../tools/manager';
import { formatMoney, useGame, useGameUpdates } from './hooks';
import { stillMouse, type At } from './stillMouse';
import { isOpen, opensAt } from '../client/opensAt';
import { TipBody, civicTip, dropTip, holdTip, roadTip, stopTip, type TipContent } from './choice';
import { bringIn, markMore, placeNear, tipShift } from './layout';
import { openMap, openSheets } from './onMap';
import { Brush } from './Slider';
import { isPhone } from '../game';
import { CIVIC, CIVIC_DEFS, type CivicCategory, type CivicDef } from '../data/civic';
import { defOn } from '../data/lands';
import { targetId, targetsFor } from '../models/customCheck';
import { NO_CUSTOM } from '../sim/rules';
import { customOff, placeOwn } from './ownBuildings';
import { lifeReady } from '../data/cityLife';
import { BeachButton, BeachOptions } from './WaterLife';
import { HighButton } from './HighButton';
import { ParkButton, ParkOptions } from './ParkButton';
import { parkMay } from '../client/roomForPark';
import { ZooButton, ZooOptions, zooHere } from './ZooButton';
import { UNIT } from '../data/war';
import { TRAM } from '../data/balance';
import { POLICY, type PolicyId } from '../data/policies';
import { districtColour } from '../client/districtView';
import { MAPS } from '../client/overlay';
import { RAMP_STOPS, rampGradient } from '../client/ramps';
import { onBuildMenu } from '../client/buildMenu';
import {
  IconMilitary,
  IconBolt,
  IconBulldozer,
  IconDrop,
  IconLayers,
  IconTrash,
  IconFlame,
  IconShield,
  IconHealth,
  IconBook,
  IconTree,
  IconBus,
  IconCurve,
  IconUpgrade,
  IconEraser,
  IconFactory,
  IconFreeform,
  IconGrid,
  IconHouse,
  IconLock,
  IconPointer,
  IconRoad,
  IconShop,
  IconStraight,
  IconRedo,
  IconCamera,
  IconWalk,
  IconCrane,
  IconUndo,
  IconZone,
  IconAlert,
  IconQuake,
  IconTornado,
  IconWaves,
  IconMeteor,
  IconSaucer,
  IconDuck,
  IconLandmark,
  IconCrate,
  IconOneWay,
  IconDrawOneWay,
  IconRoundabout,
  IconTram,
  IconDistrict,
  IconTerrain,
  IconRaise,
  IconMore,
  IconBuild,
  IconLower,
  IconLevel,
  IconSmooth,
} from './icons';
import { DISASTER_KINDS } from '../sim/systems/disasters';
import { modKey } from '../client/platform';
import { DISASTER_INFO } from '../tools/disasterTool';
import { TERRAFORM, TERRAFORM_MODES, type TerraformMode } from '../data/terraform';

/**
 * A tooltip over a button. `quiet`: the button's own options are open just above it, where the tooltip
 * would cover them, so a mouse over it opens none (a long press by touch asks for it, and gets it). `shut`: the
 * button is locked, and a finger's tap on it is answered with the tooltip, which says what unlocks it (the theme park
 * and the zoo said nothing at all).
 */
function Tip(props: { tip: TipContent; quiet?: boolean; shut?: boolean; children: ComponentChildren }) {
  const { tip, quiet, shut, children } = props;
  const [open, setOpen] = useState(false);
  const tipRef = useRef<HTMLSpanElement>(null);
  // By touch (M49) it opens on a long press, not on a tap (a tap's made-up mouse events opened it and nothing
  // closed it), as a card of its own (`HeldTip`: inside a phone's scrolling row it was cut off), and the press
  // that opened it doesn't also press the button.
  const press = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number; at: number } | null>(
    null,
  );
  const opened = useRef(false);
  /** When the finger came down (by the events' own clock). */
  const downAt = useRef(0);
  /** The button came up under a mouse lying still: its tooltip waits for the mouse to move from here. */
  const still = useRef<At | null>(null);
  // A tooltip is centred on its button: over a button at the edge of the window it would run off the
  // screen, so measure it where it opens (before it is drawn) and slide it back inside.
  useLayoutEffect(() => {
    const el = tipRef.current;
    if (!el) return;
    el.style.removeProperty('--tip-shift');
    const r = el.getBoundingClientRect();
    el.style.setProperty('--tip-shift', `${tipShift(r.left, r.right, window.innerWidth)}px`);
  }, [open]);
  // Options opened by a key while the mouse is over the button.
  useLayoutEffect(() => {
    if (quiet) setOpen(false);
  }, [quiet]);
  const endPress = () => {
    if (press.current) clearTimeout(press.current.timer);
    press.current = null;
  };
  return (
    <span
      class="tip-anchor"
      onPointerEnter={(e) => {
        if (e.pointerType !== 'mouse') return;
        const at = { x: e.clientX, y: e.clientY };
        still.current = stillMouse.came(at) ? null : at;
        if (!quiet && !still.current) setOpen(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'mouse') return;
        still.current = null;
        setOpen(false);
      }}
      onPointerDown={(e) => {
        still.current = null;
        // Pressed: read by now, and what the press opens is under it. Coming back to the button shows it.
        if (e.pointerType === 'mouse') return setOpen(false);
        endPress();
        opened.current = false;
        downAt.current = e.timeStamp;
        const el = e.currentTarget;
        const show = () => {
          press.current = null;
          opened.current = true;
          navigator.vibrate?.(10);
          holdTip(el, tip);
        };
        press.current = {
          x: e.clientX,
          y: e.clientY,
          at: e.timeStamp,
          timer: setTimeout(show, LONG_PRESS_MS),
        };
      }}
      onPointerMove={(e) => {
        const s = still.current;
        if (s && (s.x !== e.clientX || s.y !== e.clientY)) {
          still.current = null;
          if (!quiet) setOpen(true);
        }
        const p = press.current;
        if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) endPress();
      }}
      onPointerUp={(e) => {
        // Held long enough, but a busy page ran the timer late: a long press all the same.
        const p = press.current;
        if (p && (shut || e.timeStamp - p.at >= LONG_PRESS_MS)) {
          opened.current = true;
          holdTip(e.currentTarget, tip, true);
        } else if (opened.current && e.timeStamp - downAt.current < LONG_PRESS_MS) {
          // And a quick tap, heard after the timer had run, is a tap.
          opened.current = false;
          dropTip();
        }
        endPress();
      }}
      onPointerCancel={endPress}
      onClickCapture={(e) => {
        // The long press showed the tooltip: lifting the finger is not a press of the button.
        if (opened.current) {
          opened.current = false;
          e.stopPropagation();
          e.preventDefault();
        }
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
      {open && (
        <span class="tip" role="tooltip" ref={tipRef}>
          <TipBody tip={tip} />
        </span>
      )}
    </span>
  );
}

export function ToolButton(props: {
  id: string;
  active: boolean;
  onClick: () => void;
  tip: TipContent;
  children: ComponentChildren;
  disabled?: boolean;
  class?: string;
  /** Its options are open above it (see `Tip`). */
  quiet?: boolean;
}) {
  return (
    <Tip tip={props.tip} quiet={props.quiet} shut={props.disabled}>
      <button
        class={`tool-btn ${props.active ? 'active' : ''} ${props.class ?? ''}`}
        data-testid={props.id}
        aria-label={props.tip.title}
        aria-pressed={props.active}
        disabled={props.disabled}
        onClick={props.onClick}
      >
        {props.children}
      </button>
    </Tip>
  );
}

const ROAD_ICON_COLOURS: Record<RoadTypeId, string> = {
  dirt: '#b59a6d',
  street: '#6b7079',
  avenue: '#4d5259',
  boulevard: '#3a3f46',
  motorway: '#2f343a',
  ramp: '#5a6068',
  rail: '#7a6a58',
  mainline: '#7a6a58',
  highway: '#333',
};
const ZONES: {
  z: ZoneLetter | 'none';
  name: string;
  Icon: typeof IconHouse;
  key: string;
  cls: string;
  effect: string;
}[] = [
  {
    z: 'R',
    name: 'Residential',
    Icon: IconHouse,
    key: 'Z',
    cls: 'zone-r',
    effect: 'Homes. Residents want jobs, shops and services.',
  },
  {
    z: 'C',
    name: 'Commercial',
    Icon: IconShop,
    key: 'X',
    cls: 'zone-c',
    effect: 'Shops and offices. Need customers, workers and goods.',
  },
  {
    z: 'I',
    name: 'Industrial',
    Icon: IconFactory,
    key: 'C',
    cls: 'zone-i',
    effect: 'Factories. Need workers and a way to ship freight.',
  },
  {
    z: 'none',
    name: 'Dezone',
    Icon: IconEraser,
    key: 'V',
    cls: '',
    effect: 'Remove zoning from empty cells.',
  },
];

/** The civic categories on the bar (the phone's Build sheet), in order; Military only with war on. */
type Category = [CivicCategory, typeof IconBolt, string, string];
export function categories(war: boolean): Category[] {
  return [
    ['power', IconBolt, 'Power', 'Power plants. Electricity flows along the roads.'],
    [
      'water',
      IconDrop,
      'Water and sewage',
      'Pumps bring water in; outflows or treatment plants take sewage away.',
    ],
    [
      'garbage',
      IconTrash,
      'Garbage and snow',
      'Trucks collect garbage from buildings in reach; a public works depot sends ploughs to clear snow.',
    ],
    ['fire', IconFlame, 'Fire', 'Fire stations cover what their engines can reach quickly by road.'],
    ['police', IconShield, 'Police', 'Police stations deter crime and answer calls along the roads.'],
    ['health', IconHealth, 'Health', 'Clinics and hospitals treat the sick and run ambulances.'],
    ['education', IconBook, 'Education', 'Schools seat the children of nearby homes; libraries help too.'],
    ['parks', IconTree, 'Parks and plazas', 'Lift moods and land value in the streets around them.'],
    [
      'transit',
      IconBus,
      'Transit',
      'Buses, trams and trains: riders leave their cars at home. Depots run round the stops you place; trains run between stations.',
    ],
    [
      'landmark',
      IconLandmark,
      'Tourism and landmarks',
      'Landmarks draw visitors who spend money and shop; hotels keep them overnight.',
    ],
    [
      'special',
      IconCrate,
      'Trade, research and ports',
      'Freight, ore mines and oil wells earn export income; a research park grows high-tech industry; an airport brings visitors and a seaport ships goods.',
    ],
    [
      'project',
      IconCrane,
      'Big projects',
      'A stadium, a launch complex, a solar tower array, a garden expo, a convention centre: built in stages over months, each with a lasting perk.',
    ],
    // Only in a city with war on (M34).
    ...(war
      ? [
          [
            'military',
            IconMilitary,
            'Military',
            'Forces and defences: a military HQ first (it opens the war room), then barracks, depots, an airfield, a naval yard, defences and shelters. Each has upkeep, staff and power; neighbours feel safer for some and mind the noise of others.',
          ],
        ]
      : []),
  ] as Category[];
}

export function Toolbar() {
  const game = useGameUpdates(100);
  const tools = game.tools;
  const active: ToolId = tools.activeId;
  // Whose options are out: the tool in hand's, or a row left open with nothing in hand (`ToolManager.shelf`).
  const row: ToolId = tools.row;
  // Unlocks go by the highest population reached (and the unlock-all cheat / sandbox).
  const shut = (population: number) => !isOpen(game.world, population);
  const use = (id: ToolId) => tools.toggle(id);
  // Which menu is open is the game's to know (`Game.popup`), so Escape and a phone's Back close it.
  const mapsOpen = game.popup === 'maps';
  const disastersOpen = game.popup === 'disasters';
  const closePopup = () => game.openPopup(null);
  // Phones (M49): one row along the bottom; Build and More open sheets above it.
  const phone = isPhone();
  const sheet = game.popup === 'build' || game.popup === 'tools' ? game.popup : null;
  // On a phone, panels open as sheets above the bar and whatever options sit on it: they're placed
  // by its height as it stands (M49). On a bigger screen only the notices are (`--toolbar-stack`): they
  // came up over the options of the tool in hand.
  const wrap = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = wrap.current;
    const ui = document.getElementById('ui');
    if (!el || !ui) return;
    const height = phone ? '--toolbar-height' : '--toolbar-stack';
    const fit = () => ui.style.setProperty(height, `${el.offsetHeight}px`);
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => {
      watch.disconnect();
      ui.style.removeProperty(height);
    };
  }, [phone]);
  // A phone's options rows scroll sideways: each says which way there is more (`data-more`, which
  // fades that end of the row), so the buttons past the edge aren't a secret.
  const optionsKey = `${row}:${tools.place.category}:${tools.road.mode}`;
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el || !phone) return;
    const offs = [...el.querySelectorAll<HTMLElement>('.subbar')].map(markMore);
    return () => offs.forEach((off) => off());
  }, [phone, optionsKey]);
  // The one just picked comes clear of the fade at the row's end (a ferry pier picked there was half gone).
  const picked = tools.place.armed ? tools.place.def : '';
  useLayoutEffect(() => {
    const row = phone ? wrap.current?.querySelector<HTMLElement>('.subbar') : null;
    const el = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!row || !el || !picked) return;
    if (row.clientWidth) return bringIn(row, el);
    // (Picked in a panel that is only now closing over it: as soon as the row is to be seen.)
    const seen = new ResizeObserver(() => {
      if (!row.clientWidth) return;
      seen.disconnect();
      bringIn(row, el);
    });
    seen.observe(row);
    return () => seen.disconnect();
  }, [phone, optionsKey, picked]);
  // With Build, More or a maps menu open, the last tool's options step aside (M49 follow-up: two
  // sheets stacked took half a phone's screen).
  const sheetOpen = phone && (!!sheet || mapsOpen || disastersOpen);
  // By touch there's no Escape (M49): Cancel gives up the road being drawn and puts the tool down. On a phone
  // it stands above the options row, always in reach (at the row's end it was off the screen); while a
  // question is open, only the question's own buttons show.
  const asking = !!game.question;
  const roadDone = active === 'road' &&
    (phone || game.pointerType === 'touch') &&
    tools.road.drawing &&
    !asking && (
      <button class="btn" data-testid="road-done" onClick={() => tools.putDown()}>
        Cancel
      </button>
    );
  return (
    <div
      class={`toolbar-wrap${phone ? ' phone' : ''}${sheetOpen ? ' sheet-open' : ''}${phone && asking ? ' asking' : ''}`}
      ref={wrap}
    >
      {phone && roadDone && <div class="road-done-row">{roadDone}</div>}
      {row === 'road' && (
        <div class="subbar panel" data-testid="road-options">
          {BUILDABLE_ROADS.map((id) => {
            const rt = ROAD_TYPES[id];
            const locked = shut(rt.unlockPopulation);
            return (
              <ToolButton
                key={id}
                id={`road-${id}`}
                active={active === 'road' && tools.road.type === id}
                disabled={locked}
                onClick={() => tools.choose('road', tools.road.type === id, () => tools.road.setType(id))}
                tip={roadTip(game.world, id, locked)}
              >
                {locked ? (
                  <IconLock />
                ) : (
                  <span class="road-swatch" style={{ background: ROAD_ICON_COLOURS[id] }} />
                )}
                <span class="tool-label">
                  {rt.name.replace(' road', '').replace('City highway', 'Highway')}
                </span>
              </ToolButton>
            );
          })}
          <span class="sep" />
          {(
            [
              [
                'straight',
                IconStraight,
                'Straight',
                'Drag, or click start and end. Keeps drawing from the last end.',
              ],
              ['curve', IconCurve, 'Curve', 'Click the start, the bend, then the end.'],
              ['free', IconFreeform, 'Free-form', 'Press and draw any shape.'],
              [
                'upgrade',
                IconUpgrade,
                'Upgrade',
                'Click a road to change it to the selected type. Buildings along it stay where they can; a gentler type may need its slope regraded.',
              ],
              [
                'oneway',
                IconOneWay,
                'One-way',
                'Click a road to make it one-way; click again to turn it round, and again for two-way. Free. One-way roads carry a quarter more traffic, but trips may have to go round.',
              ],
              [
                'roundabout',
                IconRoundabout,
                'Roundabout',
                'Click a junction (or a road) for a roundabout: it gets the largest ring that fits, down to a mini roundabout. Drag out, or press [ and ], to choose the size. A roundabout passes far more traffic than a plain junction, at a few seconds more for each car when quiet.',
              ],
              [
                'tram',
                IconTram,
                'Tram track',
                `Click a street, avenue or boulevard to lay tram track ($${TRAM.trackCost}/m); click again to take it up. Drag along roads to lay a whole line. A tram depot on the track runs trams round the tram stops.${shut(TRAM.unlockPopulation) ? ` Unlocks at ${opensAt(game.world, TRAM.unlockPopulation).toLocaleString('en-US')} residents.` : ''}`,
              ],
            ] as [RoadMode, typeof IconCurve, string, string][]
          ).map(([m, Icon, name, how]) => (
            <ToolButton
              key={m}
              id={`mode-${m}`}
              active={active === 'road' && tools.road.mode === m}
              disabled={m === 'tram' && shut(TRAM.unlockPopulation)}
              onClick={() => tools.road.setMode(m)}
              tip={{ title: name, lines: [how], key: 'Tab' }}
            >
              {m === 'tram' && shut(TRAM.unlockPopulation) ? <IconLock /> : <Icon />}
            </ToolButton>
          ))}
          <ToolButton
            id="draw-oneway"
            active={tools.road.oneWay}
            onClick={() => {
              tools.road.oneWay = !tools.road.oneWay;
              game.notify();
            }}
            tip={{
              title: 'Draw one-way',
              lines: ['New roads run one-way, in the direction you draw them. Ramps always do.'],
              key: 'O',
            }}
          >
            <IconDrawOneWay />
          </ToolButton>
          {!phone && roadDone}
          <ToolButton
            id="grid-snap"
            active={tools.road.grid}
            onClick={() => {
              tools.road.grid = !tools.road.grid;
              game.notify();
            }}
            tip={{ title: 'Grid snap', lines: ['Snap to an 8 m grid and 8 m lengths.'], key: 'G' }}
          >
            <IconGrid />
          </ToolButton>
          {tools.road.mode === 'roundabout' && (
            // The ring's size (P5): the largest that fits, or one chosen with [ ] or these.
            <>
              <span class="subbar-note" data-testid="ring-size">
                {tools.road.ringSize === undefined
                  ? 'Ring: the largest that fits'
                  : `Ring: ${tools.road.ringSize * 2} m across`}
              </span>
              <button
                class="btn small"
                data-testid="ring-smaller"
                aria-label="Smaller ring"
                title="Smaller ring ([)"
                onClick={() => tools.road.stepRing(-1)}
              >
                −
              </button>
              <button
                class="btn small"
                data-testid="ring-larger"
                aria-label="Larger ring"
                title="Larger ring (])"
                onClick={() => tools.road.stepRing(1)}
              >
                +
              </button>
              <button
                class="btn small"
                data-testid="ring-auto"
                disabled={tools.road.ringSize === undefined}
                title="The largest ring that fits"
                onClick={() => tools.road.stepRing(0)}
              >
                Fit
              </button>
            </>
          )}
        </div>
      )}
      {active === 'district' && <DistrictOptions />}
      {row === 'terrain' && <TerrainOptions />}
      {row === 'beach' && <BeachOptions />}
      {row === 'park' && <ParkOptions />}
      {row === 'zone' && (
        <div class="subbar panel" data-testid="zone-options">
          {ZONES.map(({ z, name, Icon, key, cls, effect }) => (
            <ToolButton
              key={z}
              id={`zone-${z}`}
              class={cls}
              active={active === 'zone' && tools.zone.zone === z}
              onClick={() => tools.choose('zone', tools.zone.zone === z, () => tools.zone.setZone(z))}
              tip={{
                title: name,
                lines: [
                  effect,
                  ...(z === 'none'
                    ? []
                    : ['Bigger buildings grow here as the city does; the road sets how big.']),
                  'Zoning is free. Shift-click a road to fill both sides.',
                ],
                key,
              }}
            >
              <Icon />
              <span class="tool-label">{name}</span>
            </ToolButton>
          ))}
          <span class="sep" />
          <Brush
            min={8}
            max={96}
            step={8}
            value={tools.zone.radius}
            onInput={(m) => {
              tools.zone.radius = m;
              game.notify();
            }}
          />
        </div>
      )}
      {row === 'place' && tools.place.category === 'zoo' && <ZooOptions />}
      {(row === 'stop' || (row === 'place' && tools.place.category !== 'zoo')) && (
        <div class="subbar panel" data-testid="place-options">
          {row === 'place' && tools.place.category === 'landmark' && <BuildYourOwn />}
          {CIVIC_DEFS.filter(
            (d) =>
              d.category === (row === 'stop' ? 'transit' : tools.place.category) &&
              onBuildMenu(d, game.world.stats) &&
              // (One a city.)
              (!d.home || game.home.due),
          ).map((def) => {
            if (def.project) return <ProjectButton key={def.id} def={def} />;
            // (On the islands and in the desert a building or two opens early, at a price of its own.)
            const d = defOn(game.world.land, def);
            const locked = shut(d.unlockPopulation);
            return (
              <ToolButton
                key={d.id}
                id={`place-${d.id}`}
                active={active === 'place' && tools.place.armed && tools.place.def === d.id}
                disabled={locked}
                onClick={() => tools.choose('place', tools.place.holds(d.id), () => tools.place.setDef(d.id))}
                tip={civicTip(game.world, d, locked, [
                  ...(d.military ? militaryLines(d) : []),
                  ...(d.railLink
                    ? [
                        'This city has no link to the regional railway yet (its west edge was built up when rail arrived). Click on the west edge to lay one.',
                      ]
                    : []),
                ])}
              >
                {locked ? <IconLock /> : null}
                <span class="tool-label">
                  {d.name}
                  {!locked && <small class="tool-price">{d.cost ? formatMoney(d.cost) : 'Free'}</small>}
                </span>
              </ToolButton>
            );
          })}
          {(row === 'stop' || tools.place.category === 'transit') && (
            <ToolButton
              id="place-busstop"
              active={active === 'stop' && !tools.stop.tram}
              onClick={() => tools.choose('stop', !tools.stop.tram, () => (tools.stop.tram = false))}
              tip={stopTip(game.world, false, false)}
            >
              <span class="tool-label">Bus stop</span>
            </ToolButton>
          )}
          {(row === 'stop' || tools.place.category === 'transit') && (
            <ToolButton
              id="place-tramstop"
              active={active === 'stop' && tools.stop.tram}
              disabled={shut(TRAM.unlockPopulation)}
              onClick={() => tools.choose('stop', tools.stop.tram, () => (tools.stop.tram = true))}
              tip={stopTip(game.world, true, shut(TRAM.unlockPopulation))}
            >
              {shut(TRAM.unlockPopulation) ? <IconLock /> : null}
              <span class="tool-label">Tram stop</span>
            </ToolButton>
          )}
          {row === 'place' && tools.place.category === 'landmark' && <OwnLandmarks />}
          {row === 'place' && tools.place.category === 'parks' && lifeReady('water') && <BeachButton />}
          {row === 'place' && tools.place.category === 'parks' && parkMay(game) && <ParkButton />}
          {row === 'place' && tools.place.category === 'parks' && <HighButton />}
          {row === 'place' && tools.place.category === 'parks' && zooHere(game) && <ZooButton />}
        </div>
      )}
      {mapsOpen && <MapsMenu onClose={closePopup} />}
      {disastersOpen && <DisastersMenu onClose={closePopup} />}
      {phone && sheet && <PhoneSheet which={sheet} close={closePopup} />}
      {phone ? (
        <PhoneBar />
      ) : (
        <div class="toolbar toolbar-main panel" data-testid="toolbar">
          <ToolButton
            id="tool-select"
            active={row === 'select'}
            onClick={() => use('select')}
            tip={{ title: 'Select', lines: ['Drag to pan. Click things to inspect them.'], key: 'H / Esc' }}
          >
            <IconPointer />
          </ToolButton>
          <ToolButton
            id="tool-road"
            active={row === 'road'}
            quiet={active === 'road'}
            onClick={() => use('road')}
            tip={{
              title: 'Roads',
              lines: ['Build roads off the highway. Buildings grow along them.'],
              key: 'T',
            }}
          >
            <IconRoad />
          </ToolButton>
          <ToolButton
            id="tool-zone"
            active={active === 'zone'}
            quiet={active === 'zone'}
            onClick={() => use('zone')}
            tip={{
              title: 'Zoning',
              lines: ['Paint residential, commercial and industrial zones.'],
              key: 'Z X C V',
            }}
          >
            <IconZone />
          </ToolButton>
          <ToolButton
            id="tool-district"
            active={active === 'district'}
            quiet={active === 'district'}
            onClick={() => use('district')}
            tip={{
              title: 'Districts',
              lines: [
                'Paint named districts over the city, each with its own policies. The Districts panel shows their figures.',
              ],
              key: 'I',
            }}
          >
            <IconDistrict />
          </ToolButton>
          <ToolButton
            id="tool-terrain"
            active={active === 'terrain'}
            quiet={active === 'terrain'}
            onClick={() => use('terrain')}
            tip={{
              title: 'Terrain',
              lines: [
                'Raise, lower, level or smooth the ground, paid for by the earth moved. Level a hillside before building for more lots.',
                'Roads and buildings hold the ground they stand on; water is left alone.',
              ],
              key: 'Shift+T',
            }}
          >
            <IconTerrain />
          </ToolButton>
          {categories(!!game.world.stats.war).map(([cat, Icon, name, blurb]) => (
            <ToolButton
              key={cat}
              id={`tool-${cat}`}
              active={tools.browsing(cat)}
              quiet={tools.browsing(cat)}
              onClick={() => tools.toggleCategory(cat)}
              tip={{ title: name, lines: [blurb] }}
            >
              <Icon />
            </ToolButton>
          ))}
          <ToolButton
            id="tool-bulldoze"
            active={active === 'bulldoze'}
            onClick={() => use('bulldoze')}
            tip={{ title: 'Bulldoze', lines: ['Demolish roads and buildings. Roads refund 25%.'], key: 'B' }}
          >
            <IconBulldozer />
          </ToolButton>
          <ToolButton
            id="tool-disasters"
            active={disastersOpen || active === 'disaster'}
            quiet={disastersOpen}
            onClick={() => {
              if (tools.activeId === 'disaster') tools.use('select');
              game.togglePopup('disasters');
            }}
            tip={{
              title: 'Disasters',
              lines: ['Set off anything from an earthquake to a giant duck, or switch random disasters off.'],
            }}
          >
            <IconAlert />
          </ToolButton>
          <span class="sep" />
          <ToolButton
            id="tool-maps"
            active={mapsOpen || game.overlay.active !== null}
            quiet={mapsOpen}
            onClick={() => game.togglePopup('maps')}
            tip={{
              title: 'Data maps',
              lines: ['See power, water, garbage, land value, pollution and resources at a glance.'],
              key: 'L',
            }}
          >
            <IconLayers />
          </ToolButton>
          <ToolButton
            id="tool-undo"
            active={false}
            disabled={!game.world.stats.undoAvailable}
            onClick={() => void game.undo()}
            tip={{
              title: game.world.stats.undoLabel ? `Undo the ${game.world.stats.undoLabel}` : 'Undo',
              lines: [
                'Take back the last action (up to 30), with its money: roads, zoning, buildings, bulldozing, moves.',
              ],
              key: `${modKey('Z')} or U`,
            }}
          >
            <IconUndo />
          </ToolButton>
          <ToolButton
            id="tool-redo"
            active={false}
            disabled={!game.world.stats.redoAvailable}
            onClick={() => void game.redo()}
            tip={{
              title: game.world.stats.redoLabel ? `Redo the ${game.world.stats.redoLabel}` : 'Redo',
              lines: ['Put back what you just undid.'],
              key: modKey('Z', true),
            }}
          >
            <IconRedo />
          </ToolButton>
          {game.walks && (
            <ToolButton
              id="tool-walk"
              active={active === 'walk'}
              onClick={() => tools.toggle('walk')}
              tip={{
                title: 'Step inside',
                lines: [
                  'Go down into your city: walk its streets, hop into a car and drive. Click where to start.',
                ],
                key: 'Shift+I',
              }}
            >
              <IconWalk />
            </ToolButton>
          )}
          <ToolButton
            id="tool-photo"
            active={false}
            onClick={() => game.enterPhoto()}
            tip={{
              title: 'Photo mode',
              lines: [
                'Hide the interface, bring the camera down to street level, set the light, lens and colour, ride along with a car, and save a picture.',
              ],
              key: 'K',
            }}
          >
            <IconCamera />
          </ToolButton>
        </div>
      )}
    </div>
  );
}

/**
 * The phone's bottom bar (M49): the tools a thumb wants most in one row with their names, Build and
 * More opening sheets above it, and Undo always there.
 */
function PhoneBar() {
  const game = useGameUpdates(100);
  const tools = game.tools;
  // Only what is really open, or in hand, is lit: a sheet's own button while the sheet is open, else the
  // button of the tool in hand (or of the row left open). Zones and Build were lit side by side.
  const popup = game.popup;
  const open =
    popup === 'build'
      ? 'build'
      : popup === 'maps'
        ? 'maps'
        : popup === 'tools' || popup === 'disasters'
          ? 'more'
          : null;
  const active: ToolId | null = open ? null : tools.row;
  const use = (id: ToolId) => {
    game.openPopup(null);
    tools.toggle(id);
  };
  const building = active === 'place' || active === 'stop' || active === 'beach' || active === 'park';
  const more = active === 'district' || active === 'terrain' || active === 'disaster';
  return (
    <div class="toolbar toolbar-main phone-bar panel" data-testid="toolbar">
      <ToolButton
        id="tool-select"
        active={active === 'select'}
        onClick={() => use('select')}
        tip={{ title: 'Select', lines: ['Tap things to inspect them; hold a finger on one for the same.'] }}
      >
        <IconPointer />
        <span class="phone-label">Select</span>
      </ToolButton>
      <ToolButton
        id="tool-road"
        active={active === 'road'}
        onClick={() => use('road')}
        tip={{
          title: 'Roads',
          lines: ['Tap twice, or drag, to draw a road. Once it is built, one finger moves the map again.'],
        }}
      >
        <IconRoad />
        <span class="phone-label">Roads</span>
      </ToolButton>
      <ToolButton
        id="tool-zone"
        active={active === 'zone'}
        onClick={() => use('zone')}
        tip={{ title: 'Zoning', lines: ['Paint zones with a finger. Two fingers move the map.'] }}
      >
        <IconZone />
        <span class="phone-label">Zones</span>
      </ToolButton>
      <ToolButton
        id="tool-build"
        active={open === 'build' || building}
        onClick={() => {
          // Choosing something to build puts down whatever is in hand.
          if (game.popup !== 'build') tools.use('select');
          game.togglePopup('build');
        }}
        tip={{ title: 'Build', lines: ['Power, water, services, parks, transport and more.'] }}
      >
        <IconBuild />
        <span class="phone-label">Build</span>
      </ToolButton>
      <ToolButton
        id="tool-bulldoze"
        active={active === 'bulldoze'}
        onClick={() => use('bulldoze')}
        tip={{ title: 'Bulldoze', lines: ['Tap roads and buildings to demolish them. Roads refund 25%.'] }}
      >
        <IconBulldozer />
        <span class="phone-label">Clear</span>
      </ToolButton>
      <ToolButton
        id="tool-maps"
        active={open === 'maps' || (!open && game.overlay.active !== null && !tools.place.lending)}
        onClick={() => game.togglePopup('maps')}
        tip={{ title: 'Data maps', lines: ['Power, water, land value, pollution and more at a glance.'] }}
      >
        <IconLayers />
        <span class="phone-label">Maps</span>
      </ToolButton>
      <ToolButton
        id="tool-more"
        active={open === 'more' || more}
        onClick={() => game.togglePopup('tools')}
        tip={{
          title: 'More',
          lines: [
            `${game.walks ? 'Walk about the city, districts' : 'Districts'}, terrain, disasters, photo mode and redo.`,
          ],
        }}
      >
        <IconMore />
        <span class="phone-label">More</span>
      </ToolButton>
      <ToolButton
        id="tool-undo"
        active={false}
        disabled={!game.world.stats.undoAvailable}
        onClick={() => void game.undo()}
        tip={{
          title: game.world.stats.undoLabel ? `Undo the ${game.world.stats.undoLabel}` : 'Undo',
          lines: ['Take back the last action, with its money.'],
        }}
      >
        <IconUndo />
        <span class="phone-label">Undo</span>
      </ToolButton>
    </div>
  );
}

/** A sheet above the phone's bar (M49): Build's categories, or More's tools. */
function PhoneSheet(props: { which: 'build' | 'tools'; close: () => void }) {
  const game = useGameUpdates(100);
  const tools = game.tools;
  const active: ToolId = tools.activeId;
  if (props.which === 'build')
    return (
      <div class="phone-sheet panel" data-testid="build-sheet">
        {categories(!!game.world.stats.war).map(([cat, Icon, name, blurb]) => (
          <ToolButton
            key={cat}
            id={`tool-${cat}`}
            active={tools.browsing(cat)}
            onClick={() => {
              tools.place.browse(cat);
              props.close();
            }}
            tip={{ title: name, lines: [blurb] }}
          >
            <Icon />
            <span class="phone-label">{name}</span>
          </ToolButton>
        ))}
        {parkMay(game) && <ParkButton sheet={props.close} />}
        <HighButton sheet={props.close} />
        {zooHere(game) && <ZooButton sheet={props.close} />}
      </div>
    );
  const use = (id: ToolId) => {
    props.close();
    tools.toggle(id);
  };
  return (
    <div class="phone-sheet panel" data-testid="more-sheet">
      <ToolButton
        id="tool-district"
        active={active === 'district'}
        onClick={() => use('district')}
        tip={{ title: 'Districts', lines: ['Paint named districts, each with its own policies.'] }}
      >
        <IconDistrict />
        <span class="phone-label">Districts</span>
      </ToolButton>
      <ToolButton
        id="tool-terrain"
        active={active === 'terrain'}
        onClick={() => use('terrain')}
        tip={{
          title: 'Terrain',
          lines: ['Raise, lower, level or smooth the ground: you see the price before anything moves.'],
        }}
      >
        <IconTerrain />
        <span class="phone-label">Terrain</span>
      </ToolButton>
      <ToolButton
        id="tool-disasters"
        active={active === 'disaster'}
        onClick={() => {
          if (tools.activeId === 'disaster') tools.use('select');
          game.openPopup('disasters');
        }}
        tip={{ title: 'Disasters', lines: ['Set one off, or switch random disasters off.'] }}
      >
        <IconAlert />
        <span class="phone-label">Disasters</span>
      </ToolButton>
      <ToolButton
        id="tool-redo"
        active={false}
        disabled={!game.world.stats.redoAvailable}
        onClick={() => void game.redo()}
        tip={{
          title: game.world.stats.redoLabel ? `Redo the ${game.world.stats.redoLabel}` : 'Redo',
          lines: ['Put back what you just undid.'],
        }}
      >
        <IconRedo />
        <span class="phone-label">Redo</span>
      </ToolButton>
      {game.walks && (
        <ToolButton
          id="tool-walk"
          active={active === 'walk'}
          onClick={() => use('walk')}
          tip={{ title: 'Step inside', lines: ['Go down into your city, on foot or at the wheel.'] }}
        >
          <IconWalk />
          <span class="phone-label">Walk</span>
        </ToolButton>
      )}
      <ToolButton
        id="tool-photo"
        active={false}
        onClick={() => {
          props.close();
          game.enterPhoto();
        }}
        tip={{ title: 'Photo mode', lines: ['Hide the interface, set the light and save a picture.'] }}
      >
        <IconCamera />
        <span class="phone-label">Photo</span>
      </ToolButton>
    </div>
  );
}

export function ToolHintLabel() {
  const game = useGameUpdates(30);
  const h = game.hint;
  const ref = useRef<HTMLDivElement>(null);
  // On a phone a hint is about the map: with a sheet, a card or a question open there is nothing for it to say.
  const touch = game.pointerType === 'touch';
  const away = isPhone() && !!(game.panel || game.selected || game.popup || game.question);
  // Keep it on screen: long explanations wrap, and near the right or bottom edge the hint moves to
  // the other side of the cursor.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !h) return;
    const w = el.offsetWidth;
    const ht = el.offsetHeight;
    let x = h.x + 18;
    let y = h.y + 18;
    // By touch (M49) the hint goes above the finger, where it isn't hidden by the hand, and on the map
    // alone: it lay across the tools, the top bar and the budget's title (the owner's phone).
    if (touch) {
      const { free, stands } = openMap();
      ({ x, y } = placeNear({ width: w, height: ht }, h, [h], free, stands, 44));
    } else {
      if (x + w > window.innerWidth - 8) x = Math.max(8, h.x - 18 - w);
      if (y + ht > window.innerHeight - 8) y = Math.max(8, h.y - 18 - ht);
    }
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
  });
  if (!h || away) return null;
  return (
    <div
      ref={ref}
      class={`tool-hint ${h.tone}`}
      style={{ left: `${h.x + 18}px`, top: `${h.y + 18}px` }}
      data-testid="tool-hint"
    >
      {h.text}
    </div>
  );
}

/**
 * A tool's question at the pointer (P2: a road that would demolish buildings), in the style of the
 * inspector's bulldoze confirmation: the safe answer first and focused, so Enter keeps them. By touch it
 * is a small card beside what it asks about (`ToolQuestion.about`), never over it, and stays beside it as
 * the map moves; nothing in it is focused, for there is no Enter to press.
 */
export function ToolQuestionCard() {
  const game = useGameUpdates(100);
  const q = game.question;
  const ref = useRef<HTMLDivElement>(null);
  const touch = game.pointerType === 'touch';
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !q || touch) return;
    let x = q.x + 18;
    let y = q.y + 18;
    if (x + el.offsetWidth > window.innerWidth - 8) x = Math.max(8, q.x - 18 - el.offsetWidth);
    if (y + el.offsetHeight > window.innerHeight - 8) y = Math.max(8, q.y - 18 - el.offsetHeight);
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
  });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !q || !touch) return;
    const c = game.renderer.controller;
    // Where the finger came up, held to its spot of the ground.
    const ground = c.screenToGround(q.x, q.y);
    const at = ground && { x: ground.x, z: ground.z };
    const spots = q.about?.length ? q.about : at ? [at] : [];
    const on = (p: { x: number; z: number }) => c.groundToScreen(p.x, p.z);
    let placed: { x: number; y: number } | null = null;
    let was: { x: number; y: number } | null = null;
    let [sheets, beside] = ['', ''];
    let raf = 0;
    const follow = () => {
      raf = requestAnimationFrame(follow);
      const now = at ? on(at) : { x: q.x, y: q.y };
      const moving = !!was && Math.hypot(now.x - was.x, now.y - was.y) > 0.5;
      was = now;
      const open = openSheets();
      const resting = open === sheets;
      sheets = open;
      // It stays put through a small move of the map, and goes back beside its spot once the map rests. And it
      // makes way for a panel or a menu, once that has come to rest (it lay over the maps, and over six of the
      // buttons in the top bar's More menu).
      if (placed) {
        const same = open === beside && Math.hypot(now.x - placed.x, now.y - placed.y) < 2;
        if (moving || !resting || same) return;
      }
      [placed, beside] = [now, open];
      const { free, stands } = openMap(el);
      const size = { width: el.offsetWidth, height: el.offsetHeight };
      const { x, y } = placeNear(size, now, spots.map(on), free, stands);
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
    };
    follow();
    return () => cancelAnimationFrame(raf);
  }, [q, touch]);
  if (!q) return null;
  return (
    <div
      ref={ref}
      class={`tool-question panel ${touch ? 'by-touch' : ''}`}
      style={touch ? undefined : { left: `${q.x + 18}px`, top: `${q.y + 18}px` }}
      role="alertdialog"
      aria-label="Confirm"
      data-testid="tool-question"
    >
      <p>{q.text}</p>
      <div class="actions">
        <button
          class="btn"
          data-testid="tool-question-no"
          onClick={() => game.answer(false)}
          autoFocus={!touch}
        >
          {q.no}
        </button>
        <button
          class={`btn ${q.danger ? 'danger' : 'active'}`}
          data-testid="tool-question-yes"
          onClick={() => game.answer(true)}
        >
          {q.yes}
        </button>
      </div>
    </div>
  );
}

const DISASTER_ICONS = {
  earthquake: IconQuake,
  tornado: IconTornado,
  flood: IconWaves,
  meteor: IconMeteor,
  ufo: IconSaucer,
  duck: IconDuck,
};

/** Pick a disaster to aim, and switch random disasters on or off. */
function DisastersMenu({ onClose }: { onClose: () => void }) {
  const game = useGameUpdates(200);
  const on = game.randomDisasters;
  return (
    <div class="maps-menu disasters-menu panel" data-testid="disasters-menu">
      <div class="maps-group">
        <h4>Set off</h4>
        {DISASTER_KINDS.map((k) => {
          const Icon = DISASTER_ICONS[k];
          return (
            <button
              key={k}
              class="map-item disaster-item"
              data-testid={`disaster-${k}`}
              title={DISASTER_INFO[k].blurb}
              onClick={() => {
                game.tools.disaster.setKind(k);
                game.tools.use('disaster');
                onClose();
              }}
            >
              <Icon width={16} height={16} />
              {DISASTER_INFO[k].name}
            </button>
          );
        })}
      </div>
      <div class="maps-group">
        <h4>Random disasters</h4>
        <label class="volume-mute disaster-random">
          <input
            type="checkbox"
            checked={on}
            data-testid="random-disasters"
            onChange={(e) => game.setRandomDisasters((e.target as HTMLInputElement).checked)}
          />
          Now and then, once the city has grown
        </label>
      </div>
    </div>
  );
}

function MapsMenu({ onClose }: { onClose: () => void }) {
  const game = useGameUpdates(200);
  const groups = [...new Set(MAPS.map((m) => m.group))];
  return (
    <div class="maps-menu panel" data-testid="maps-menu">
      {groups.map((g) => (
        <div key={g} class="maps-group">
          <h4>{g}</h4>
          {MAPS.filter((m) => m.group === g && (m.id !== 'radiation' || game.world.stats.war)).map((m) => (
            <button
              key={m.id}
              class={`map-item ${game.overlay.active === m.id ? 'active' : ''}`}
              data-testid={`map-${m.id}`}
              onClick={() => {
                game.overlay.set(game.overlay.active === m.id ? null : m.id);
                onClose();
              }}
            >
              {m.name}
            </button>
          ))}
        </div>
      ))}
      {game.overlay.active && (
        <button class="map-item off" onClick={() => (game.overlay.set(null), onClose())}>
          Hide data map
        </button>
      )}
    </div>
  );
}

/** The tools whose options stand in a row over the toolbar, where a map's key would be. */
const TOOLS_WITH_A_ROW: readonly ToolId[] = [
  'road',
  'zone',
  'place',
  'stop',
  'district',
  'terrain',
  'beach',
  'park',
  'cleanup',
];

/** Legend for the active data map. */
export function MapLegend() {
  const game = useGameUpdates(300);
  const res = game.overlay.last;
  if (!game.overlay.active || !res) return null;
  const name = MAPS.find((m) => m.id === game.overlay.active)?.name ?? '';
  return (
    <div
      class={`legend panel ${game.panel === 'budget' ? 'beside-budget' : game.panel ? 'beside-panel' : ''} ${
        TOOLS_WITH_A_ROW.includes(game.tools.row) ? 'above-subbar' : ''
      }`}
      data-testid="map-legend"
    >
      <div class="legend-head">
        <strong>{name}</strong>
        <button class="btn icon" aria-label="Hide data map" onClick={() => game.overlay.set(null)}>
          ×
        </button>
      </div>
      <div class="legend-bar" style={{ background: rampGradient(res.ramp) }} />
      <div class="legend-labels">
        <span>{res.legend[0]}</span>
        <span>{res.legend[1]}</span>
      </div>
      {game.overlay.district !== null && game.world.districts.get(game.overlay.district) && (
        <div class="legend-note" data-testid="legend-district">
          Only {game.world.districts.get(game.overlay.district)!.name}{' '}
          <button class="btn small" onClick={() => game.overlay.setDistrict(null)}>
            Whole city
          </button>
        </div>
      )}
      {game.overlay.active === 'radiation' && (
        <div class="legend-bands" data-testid="radiation-bands">
          <span>
            <i style={{ background: RAMP_STOPS.hazard[0] }} /> In the air
          </span>
          <span>
            <i style={{ background: RAMP_STOPS.hazard[2] }} /> On open ground
          </span>
          <span>
            <i style={{ background: RAMP_STOPS.hazard[3] }} /> Closed: nothing can be built
          </span>
        </div>
      )}
      {game.overlay.active === 'traffic' && (
        <div class="legend-note muted" data-testid="traffic-legend-note">
          Discs: junctions and roundabouts · Chevrons: one-way roads and ramps
          {game.world.roadIslands().list.length > 0 &&
            ' · Dark red with no cars: no road link to the highway'}
        </div>
      )}
    </div>
  );
}

/** The fallout map's tooltip (M40): the dose under the pointer and how long the ground stays closed. */
export function RadiationTip() {
  const game = useGameUpdates(150);
  const r = game.overlay.reading;
  const ref = useRef<HTMLDivElement>(null);
  // A tool's hint sits at the pointer too (the zone tool's, the clean-up tool's): the reading goes under
  // it, and clear of it where the hint has wrapped to more lines or moved above the pointer (step 12:
  // the zone tool's hint stood over the reading's first line).
  useLayoutEffect(() => {
    const el = ref.current;
    const hint = document.querySelector('[data-testid="tool-hint"]');
    if (!el || !hint || r?.touch) return;
    const h = hint.getBoundingClientRect();
    const me = el.getBoundingClientRect();
    if (me.top >= h.bottom + 2 || me.bottom <= h.top - 2 || me.right <= h.left || me.left >= h.right) return;
    let y = h.bottom + 6;
    if (y + me.height > window.innerHeight - 8) y = Math.max(8, h.top - 6 - me.height);
    el.style.top = `${y}px`;
  });
  if (game.overlay.active !== 'radiation' || !r) return null;
  return (
    <div
      ref={ref}
      class="radiation-tip panel"
      data-testid="radiation-tip"
      style={{
        left: `${Math.max(8, Math.min(r.x + 14, window.innerWidth - 300))}px`,
        top: `${r.touch ? Math.max(8, r.y - 72) : r.y + (game.hint ? 58 : 18)}px`,
      }}
    >
      {r.text}
    </div>
  );
}

/** The landmarks' row begins with the way into the builder. */
function BuildYourOwn() {
  const game = useGame();
  return (
    <ToolButton
      id="place-build"
      active={false}
      onClick={() => game.openBuilder()}
      tip={{
        title: 'Build your own',
        lines: ['Put a building of your own together from walls, roofs and windows, then place it here.'],
      }}
    >
      <span class="tool-label">Build your own…</span>
    </ToolButton>
  );
}

/** The district tool's options (M21): the district to paint, a new one, the eraser, the brush. */
/**
 * The player's own landmarks among the city's (M46), each placed as it is, and My buildings, where
 * models are added and kept.
 */
function OwnLandmarks() {
  const game = useGameUpdates(300);
  const tools = game.tools;
  const off = customOff(game);
  // Every model of a landmark's size (its own target, or one it fits as well).
  const own = game.buildings.list().flatMap((m) => {
    const t = targetsFor(m).find((x) => x.kind === 'landmark');
    return t ? [{ m, t }] : [];
  });
  return (
    <>
      {own.map(({ m, t }) => {
        const def = CIVIC.get(targetId(t))!;
        return (
          <ToolButton
            key={m.hash}
            id={`place-own-${m.hash}`}
            active={tools.activeId === 'place' && tools.place.holds(tools.place.def, m.hash)}
            disabled={off}
            onClick={() =>
              tools.choose('place', tools.place.holds(tools.place.def, m.hash), () => placeOwn(game, m, t))
            }
            tip={{
              ...civicTip(game.world, def, false, off ? [NO_CUSTOM] : []),
              title: m.name,
              does: `Your own landmark, ${m.size.w} × ${m.size.d} m: it works like a park of its size.`,
            }}
          >
            <span class="tool-label">{m.name}</span>
          </ToolButton>
        );
      })}
      <ToolButton
        id="place-mybuildings"
        active={game.panel === 'buildings'}
        onClick={() => game.openPanel('buildings')}
        tip={{
          title: 'My buildings',
          lines: ['The buildings you made: landmarks of your own, or new looks for the city’s buildings.'],
        }}
      >
        <span class="tool-label">My buildings…</span>
      </ToolButton>
    </>
  );
}

function DistrictOptions() {
  const game = useGameUpdates(200);
  const t = game.tools.district;
  // (The lit one pressed again stays in hand: the Districts panel, with its policies, comes and goes with it.)
  const pick = (d: number | 'new') => t.pick(d);
  const list = [...game.world.districts.values()].sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id);
  return (
    <div class="subbar panel" data-testid="district-options">
      <ToolButton
        id="district-new"
        active={t.district === 'new'}
        onClick={() => pick('new')}
        tip={{
          title: 'New district',
          lines: ['Your next stroke starts a district, named after the neighbourhood you start it in.'],
        }}
      >
        <span class="tool-label">+ New</span>
      </ToolButton>
      {list.map((d) => (
        <ToolButton
          key={d.id}
          id={`district-pick-${d.id}`}
          active={t.district === d.id}
          onClick={() => pick(d.id)}
          tip={{
            title: d.name,
            lines: [
              d.policies.length
                ? `Policies here: ${d.policies.map((p) => POLICY.get(p as PolicyId)?.name ?? p).join(', ')}`
                : 'No policies of its own yet: set them in the Districts panel.',
            ],
          }}
        >
          <span class="district-swatch" style={{ background: districtColour(d.color) }} />
          <span class="tool-label">{d.name}</span>
        </ToolButton>
      ))}
      <ToolButton
        id="district-erase"
        active={t.district === 0}
        onClick={() => pick(0)}
        tip={{ title: 'Erase', lines: ['Take cells out of any district.'] }}
      >
        <IconEraser />
      </ToolButton>
      <span class="sep" />
      <Brush
        min={16}
        max={192}
        step={16}
        value={t.radius}
        onInput={(m) => {
          t.radius = m;
          game.notify();
        }}
      />
      <ToolButton
        id="district-panel"
        active={game.panel === 'districts'}
        onClick={() => game.openPanel('districts')}
        tip={{ title: 'Districts panel', lines: ['Figures, names and policies for each district.'] }}
      >
        <span class="tool-label">Panel</span>
      </ToolButton>
    </div>
  );
}

const TERRAIN_ICON: Record<TerraformMode, typeof IconRaise> = {
  raise: IconRaise,
  lower: IconLower,
  level: IconLevel,
  smooth: IconSmooth,
};

/** The terrain tool's options (M24): raise, lower, level or smooth, and the brush. */
function TerrainOptions() {
  const game = useGameUpdates(200);
  const t = game.tools.terrain;
  return (
    <div class="subbar panel" data-testid="terrain-options">
      {TERRAFORM_MODES.map((m) => {
        const Icon = TERRAIN_ICON[m.id];
        return (
          <ToolButton
            key={m.id}
            id={`terrain-${m.id}`}
            active={game.tools.activeId === 'terrain' && t.mode === m.id}
            onClick={() => game.tools.choose('terrain', t.mode === m.id, () => t.setMode(m.id))}
            tip={{ title: m.name, lines: [m.blurb, 'Tab picks the next one.'] }}
          >
            <Icon />
          </ToolButton>
        );
      })}
      <span class="sep" />
      <Brush
        testid="terrain-brush"
        min={TERRAFORM.radius.min}
        max={TERRAFORM.radius.max}
        step={16}
        value={t.radius}
        onInput={(m) => {
          t.radius = m;
          game.notify();
        }}
      />
      <span class="subbar-note">${TERRAFORM.costPerCubicMetre.toFixed(2)} per m³ moved</span>
    </div>
  );
}

/** A big project in the build menu (M17): what it costs and takes, what it needs, and its perk. */
function ProjectButton({ def }: { def: CivicDef }) {
  const game = useGame();
  const tools = game.tools;
  const st = game.world.stats;
  const p = def.project!;
  const civics = [...game.world.civics.values()];
  const sandbox = game.world.options.sandbox;
  const ctx: RequirementContext = {
    population: st.unlockAll ? Infinity : st.peak,
    education: st.eduWorkforce,
    visitors: st.visitors,
    runs: (id) => civics.some((c) => c.def === id && c.stage === undefined),
    researched: (key) => !!st.war?.research?.done.includes(key as TierKey),
    // The atom bomb's buildings (M40): the same two facts the sim's gate reads.
    tree: {
      ...treeProgress(st.war?.research?.done ?? []),
      next: st.war?.atom?.research.next ?? undefined,
    },
    online: (id) =>
      id === 'nuclear'
        ? !!st.war?.atom?.nuclear
        : civics.some((c) => c.def === id && c.stage === undefined && c.damage <= 0 && !c.flooded),
  };
  const reqs = p.requires.map((r) => requirementStatus(r, ctx));
  const built = civics.find((c) => c.def === def.id);
  // Sandbox lifts a project's requirements, but not the atom bomb's (M40): the sim refuses those anyway.
  const blocked = (!sandbox || !!def.military?.atom) && reqs.some((r) => !r.met);
  return (
    <ToolButton
      id={`place-${def.id}`}
      active={game.tools.activeId === 'place' && tools.place.armed && tools.place.def === def.id}
      disabled={blocked || !!built}
      onClick={() => tools.choose('place', tools.place.holds(def.id), () => tools.place.setDef(def.id))}
      tip={civicTip(game.world, def, false, [
        `Perk: ${p.perk}`,
        // (What is still wanted; what is met says nothing a player can act on.)
        ...reqs.filter((r) => !r.met).map((r) => `✗ ${r.label} (${r.now})`),
        ...(built ? [built.stage === undefined ? 'Already built' : 'Under construction'] : []),
      ])}
    >
      {blocked ? <IconLock /> : null}
      <span class="tool-label">{def.name}</span>
    </ToolButton>
  );
}

/** A military building's tooltip lines (M34): what it trains and what it needs; the rest is in its line. */
function militaryLines(d: CivicDef): string[] {
  const m = d.military!;
  const out: string[] = [];
  const trains = (m.trains ?? []).map((k) => UNIT.get(k)).filter((u) => u && !u.research);
  if (trains.length)
    out.push(`Trains ${trains.map((u) => u!.plural.toLowerCase()).join(', ')}; keeps ${m.holds ?? 0}`);
  if (m.shelters) out.push(`Shelters ${m.shelters} residents in a raid`);
  if (m.radar) out.push(`Sees forces coming ${(m.radar / 1000).toFixed(0)} km out`);
  if (d.requires) out.push(`Needs a ${CIVIC.get(d.requires)?.name ?? d.requires} first`);
  return out;
}
