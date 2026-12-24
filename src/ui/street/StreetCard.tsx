/** The first time down in the street: what the hands do, drawn, and one button. */
export function StreetCard(p: { touch: boolean; left: boolean; swap: () => void; done: () => void }) {
  return (
    <div class="street-card-back">
      <div class="street-card panel" role="dialog" aria-label="Walking about" data-testid="street-card">
        {p.touch ? <Thumbs left={p.left} /> : <KeysArt />}
        <p>
          {p.touch
            ? 'One thumb walks: push further to run. The other looks round.'
            : 'W A S D walks, Shift runs, and the mouse looks round.'}{' '}
          {p.touch ? 'Near a car, “Hop in” takes the wheel.' : 'F hops into a car, or calls one.'}
        </p>
        <div class="street-card-foot">
          {p.touch && (
            <button class="btn" data-testid="street-swap" onClick={p.swap}>
              Swap sides
            </button>
          )}
          <button class="btn active" data-testid="street-card-go" onClick={p.done} autofocus>
            Off we go
          </button>
        </div>
      </div>
    </div>
  );
}

const INK = '#24303c';
const PAPER = '#fffdf8';

/** A phone held sideways, a thumb on either side. */
function Thumbs({ left }: { left: boolean }) {
  return (
    <svg viewBox="0 0 300 132" class="street-art" aria-hidden="true">
      <g transform={left ? 'matrix(-1 0 0 1 300 0)' : undefined}>
        <rect x="42" y="8" width="216" height="110" rx="18" fill="#2b3644" />
        <rect x="52" y="15" width="196" height="96" rx="11" fill="#a9d7ef" />
        <path d="M52 78h196v22a11 11 0 0 1-11 11H63a11 11 0 0 1-11-11z" fill="#8fc97a" />
        <path d="M133 111 146 62h10l14 49z" fill="#6d747c" />
        <path d="M150 68v6M150 80v8M150 95v11" stroke={PAPER} stroke-width="2" />
        <rect x="66" y="44" width="30" height="34" rx="2" fill="#f0c36a" />
        <path d="M62 45 81 31l19 14z" fill="#c9604a" />
        <rect x="190" y="36" width="34" height="42" rx="2" fill="#e8e2d2" />
        <rect x="196" y="42" width="8" height="8" fill="#6fa3c4" />
        <rect x="210" y="42" width="8" height="8" fill="#6fa3c4" />
        <rect x="196" y="56" width="8" height="8" fill="#6fa3c4" />
        <rect x="210" y="56" width="8" height="8" fill="#6fa3c4" />
        <g>
          <circle cx="150" cy="66" r="6" fill="#d8433b" />
          <rect x="144" y="71" width="12" height="14" rx="4" fill="#2f86c9" />
          <path d="M147 85v8M153 85v8" stroke={INK} stroke-width="3.4" stroke-linecap="round" />
        </g>
        <circle cx="84" cy="88" r="19" fill="none" stroke={PAPER} stroke-width="3" opacity=".9" />
        <path d="M84 64v-9m-4 4 4-5 4 5" stroke={PAPER} stroke-width="3" fill="none" stroke-linecap="round" />
        <path
          d="M196 86c10-7 24-7 34 0m-31-7-3 7 7 2m20-9 6 7-7 3"
          stroke={PAPER}
          stroke-width="3"
          fill="none"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <path d="M20 132c4-26 22-46 50-51 14-2 20 10 9 16-18 9-26 20-28 35z" fill="#e8b48c" />
        <path d="M280 132c-3-20-18-34-42-37-14-1-18 10-8 15 14 6 20 12 22 22z" fill="#e8b48c" />
      </g>
    </svg>
  );
}

function Key(p: { x: number; y: number; w?: number; children: string }) {
  const w = p.w ?? 30;
  return (
    <g>
      <rect x={p.x} y={p.y + 3} width={w} height="28" rx="7" fill="#cfc8b6" />
      <rect x={p.x} y={p.y} width={w} height="28" rx="7" fill={PAPER} stroke="#b9b29a" />
      <text x={p.x + w / 2} y={p.y + 19} text-anchor="middle" font-size="13" font-weight="700" fill={INK}>
        {p.children}
      </text>
    </g>
  );
}

function KeysArt() {
  return (
    <svg viewBox="0 0 300 118" class="street-art" aria-hidden="true">
      <Key x={52} y={8}>
        W
      </Key>
      <Key x={18} y={42}>
        A
      </Key>
      <Key x={52} y={42}>
        S
      </Key>
      <Key x={86} y={42}>
        D
      </Key>
      <Key x={132} y={8}>
        F
      </Key>
      <Key x={132} y={42} w={62}>
        Shift
      </Key>
      <Key x={18} y={78} w={176}>
        Space
      </Key>
      <rect x="222" y="24" width="52" height="78" rx="26" fill={PAPER} stroke="#b9b29a" stroke-width="2" />
      <path d="M248 24v28M222 52h52" stroke="#b9b29a" stroke-width="2" />
      <rect x="244.500" y="33" width="7" height="13" rx="3.500" fill="#2f86c9" />
      <path
        d="M214 63h-9m4-4-4 4 4 4M282 63h9m-4-4 4 4-4 4"
        stroke="#2f86c9"
        stroke-width="2.600"
        fill="none"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  );
}
