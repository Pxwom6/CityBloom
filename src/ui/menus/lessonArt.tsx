import type { ComponentChildren, JSX } from 'preact';

/**
 * A little picture for each lesson on the Learn screen (the menu refresh): the toy town drawn flat, in the
 * game's own colours, one thing happening in each. Decoration: the card says what the lesson is.
 */

const W = 240;
const H = 150;

function Scene(p: { id: string; top: string; foot: string; children: ComponentChildren }) {
  return (
    <svg
      class="lesson-art"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`la-${p.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color={p.top} />
          <stop offset="1" stop-color={p.foot} />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#la-${p.id})`} />
      {p.children}
    </svg>
  );
}

const at = (x: number, y: number, s = 1, turn = 0) =>
  `translate(${x} ${y})${s === 1 ? '' : ` scale(${s})`}${turn ? ` rotate(${turn})` : ''}`;

/** Things that stand on the ground are drawn from their foot's middle (0, 0) upwards. */
const Cloud = ({ x, y, s = 1, fill = '#fff' }: { x: number; y: number; s?: number; fill?: string }) => (
  <g transform={at(x, y, s)} fill={fill}>
    <ellipse cx="0" cy="0" rx="17" ry="7" />
    <circle cx="-6" cy="-4" r="7" />
    <circle cx="5" cy="-6" r="9" />
  </g>
);
const Tree = ({ x, y, s = 1, turn = 0 }: { x: number; y: number; s?: number; turn?: number }) => (
  <g transform={at(x, y, s, turn)}>
    <rect x="-1.6" y="-8" width="3.2" height="8" fill="#8a5a34" />
    <circle cx="0" cy="-14" r="8.5" fill="#4d9e4a" />
    <path d="M0-22.5a8.5 8.5 0 010 17c4-5 4-12 0-17z" fill="#3a823b" />
  </g>
);
const House = (p: { x: number; y: number; s?: number; wall: string; roof: string; turn?: number }) => (
  <g transform={at(p.x, p.y, p.s, p.turn)}>
    <rect x="-14" y="-17" width="28" height="17" fill={p.wall} />
    <rect x="5" y="-17" width="9" height="17" fill="#1d2b3a" opacity="0.1" />
    <path d="M-17-16.5L-9-28H9l8 11.5z" fill={p.roof} />
    <path d="M9-28l8 11.5H5L1-28z" fill="#1d2b3a" opacity="0.14" />
    <rect x="-3.5" y="-10" width="7" height="10" rx="1" fill="#7a4c2c" />
    <rect x="-11.5" y="-12" width="5.5" height="5.5" rx="1" fill="#bfe4f5" />
    <rect x="6.5" y="-12" width="5.5" height="5.5" rx="1" fill="#bfe4f5" />
  </g>
);
function Tower(p: { x: number; y: number; w: number; h: number; fill: string; pane?: string }) {
  const panes = [];
  const cols = Math.floor((p.w - 4) / 7);
  const rows = Math.floor((p.h - 6) / 8);
  const left = p.x + (p.w - (cols * 7 - 3)) / 2;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      panes.push(
        <rect x={left + c * 7} y={p.y - p.h + 5 + r * 8} width="4" height="4.5" fill={p.pane ?? '#d9eef8'} />,
      );
  return (
    <g>
      <rect x={p.x} y={p.y - p.h} width={p.w} height={p.h} rx="1.5" fill={p.fill} />
      <rect x={p.x + p.w * 0.66} y={p.y - p.h} width={p.w * 0.34} height={p.h} fill="#1d2b3a" opacity="0.1" />
      {panes}
    </g>
  );
}
const Car = ({ x, y, fill, s = 1 }: { x: number; y: number; fill: string; s?: number }) => (
  <g transform={at(x, y, s)}>
    <path d="M-10-10.5c1-4 3-6 6-6h8c3 0 5 2 6.5 6z" fill={fill} />
    <path d="M-7.5-10.5c.8-2.8 2-4 4-4H0v4zM2-10.5v-4h2c2 0 3.2 1.2 4 4z" fill="#d9f0fa" />
    <rect x="-16" y="-11" width="32" height="8.5" rx="3.5" fill={fill} />
    <rect x="-16" y="-5.5" width="32" height="3" rx="1.5" fill="#1d2b3a" opacity="0.18" />
    <circle cx="-8.5" cy="-3" r="3.8" fill="#28323d" />
    <circle cx="8.5" cy="-3" r="3.8" fill="#28323d" />
    <circle cx="-8.5" cy="-3" r="1.5" fill="#c9d2da" />
    <circle cx="8.5" cy="-3" r="1.5" fill="#c9d2da" />
  </g>
);
const Coin = ({ x, y, s = 1, turn = 0 }: { x: number; y: number; s?: number; turn?: number }) => (
  <g transform={at(x, y, s, turn)}>
    <circle r="12" fill="#d9940f" />
    <circle cx="-1" cy="-1" r="11" fill="#ffc531" />
    <circle cx="-1" cy="-1" r="8" fill="none" stroke="#e2a21c" stroke-width="1.6" />
    <path
      d="M2.2-4.2C1.4-5.5.2-6-1-6c-2 0-3.2 1-3.2 2.5 0 3.5 6.6 1.4 6.6 5C2.4 3 1 4-1 4c-1.6 0-2.9-.7-3.6-2M-1-8V6"
      fill="none"
      stroke="#a56a06"
      stroke-width="1.8"
      stroke-linecap="round"
    />
  </g>
);
const Stack = ({ x, y, n }: { x: number; y: number; n: number }) => (
  <g transform={at(x, y)}>
    {Array.from({ length: n }, (_, k) => (
      <g transform={`translate(${k % 2 ? 1.5 : 0} ${-k * 6})`}>
        <rect x="-14" y="-7" width="28" height="7" rx="3" fill="#d9940f" />
        <rect x="-14" y="-7" width="28" height="4.5" rx="2.2" fill="#ffc531" />
      </g>
    ))}
  </g>
);
const Heart = ({ x, y, s = 1, fill = '#e8534a' }: { x: number; y: number; s?: number; fill?: string }) => (
  <path
    transform={at(x, y, s)}
    d="M0 8C-9 1-10-3-10-5.5A5 5 0 01 0-7a5 5 0 0110 1.5C10-3 9 1 0 8z"
    fill={fill}
  />
);
/** Another player's pointer with their name, as a shared city shows it. */
const Pointer = (p: { x: number; y: number; fill: string; name: string; w: number }) => (
  <g transform={at(p.x, p.y)}>
    <path d="M0 0l7 24 5.5-9 10-2z" fill={p.fill} stroke="#fff" stroke-width="2.6" stroke-linejoin="round" />
    <rect x="16" y="17" width={p.w} height="17" rx="8.5" fill={p.fill} stroke="#fff" stroke-width="2.2" />
    <text x={16 + p.w / 2} y="29.3" text-anchor="middle" fill="#fff" font-size="10.5" font-weight="700">
      {p.name}
    </text>
  </g>
);
const Pin = ({ x, y, fill }: { x: number; y: number; fill: string }) => (
  <g transform={at(x, y)}>
    <ellipse cx="0" cy="0" rx="6" ry="2.5" fill="#1d2b3a" opacity="0.22" />
    <path d="M0 0c-3-8-11-12-11-20a11 11 0 0122 0c0 8-8 12-11 20z" fill={fill} />
    <circle cx="0" cy="-20" r="4.6" fill="#fff" />
  </g>
);

const Traffic = () => (
  <Scene id="traffic" top="#8fd0f2" foot="#dff3fb">
    <circle cx="204" cy="28" r="13" fill="#ffdf6b" />
    <Cloud x={46} y={30} />
    <Cloud x={150} y={22} s={0.7} />
    <Tower x={14} y={92} w={26} h={48} fill="#e9a06b" />
    <Tower x={44} y={92} w={20} h={34} fill="#7fb4d6" />
    <Tower x={150} y={92} w={24} h={52} fill="#8aa6c9" />
    <Tower x={178} y={92} w={32} h={36} fill="#e58a72" />
    <path d="M0 88h240v14H0z" fill="#7ec363" />
    <Tree x={76} y={96} s={0.9} />
    <Tree x={226} y={96} />
    <path d="M0 98h240v52H0z" fill="#59636f" />
    <path d="M0 98h240v4H0z" fill="#d6d2c4" />
    <path
      d="M6 126h20M46 126h20M86 126h20M126 126h20M166 126h20M206 126h20"
      stroke="#f3efe2"
      stroke-width="3"
    />
    <Car x={32} y={121} fill="#e8534a" />
    <Car x={212} y={121} fill="#3f8fd1" />
    <Car x={30} y={146} fill="#57b36a" s={1.05} />
    {/* The bus, in front. */}
    <g transform="translate(66 60)">
      <rect x="0" y="0" width="112" height="60" rx="9" fill="#ffc531" />
      <rect x="0" y="42" width="112" height="18" rx="8" fill="#e59b13" />
      <rect x="7" y="8" width="17" height="21" rx="3" fill="#cfeaf7" />
      <rect x="28" y="8" width="17" height="21" rx="3" fill="#cfeaf7" />
      <rect x="49" y="8" width="17" height="21" rx="3" fill="#cfeaf7" />
      <rect x="71" y="8" width="13" height="42" rx="3" fill="#cfeaf7" />
      <path d="M89 8h14c4 0 7 3 7 7v16H89z" fill="#cfeaf7" />
      <g fill="#33475b">
        <circle cx="15.5" cy="20" r="4" />
        <path d="M9 29a6.5 6.5 0 0113 0z" />
        <circle cx="57.5" cy="20" r="4" />
        <path d="M51 29a6.5 6.5 0 0113 0z" />
      </g>
      <path d="M77.5 8v42" stroke="#e59b13" stroke-width="2" />
      <circle cx="105" cy="45" r="3.2" fill="#fff6cf" />
      <circle cx="25" cy="60" r="10" fill="#28323d" />
      <circle cx="90" cy="60" r="10" fill="#28323d" />
      <circle cx="25" cy="60" r="4" fill="#c9d2da" />
      <circle cx="90" cy="60" r="4" fill="#c9d2da" />
    </g>
  </Scene>
);

const Money = () => (
  <Scene id="money" top="#ffd9a0" foot="#fff1d6">
    <g fill="#f3bf7c" opacity="0.6">
      <rect x="22" y="78" width="16" height="42" rx="3" />
      <rect x="42" y="62" width="16" height="58" rx="3" />
      <rect x="182" y="48" width="16" height="72" rx="3" />
      <rect x="202" y="30" width="16" height="90" rx="3" />
    </g>
    <path d="M0 116c60-8 180-8 240 0v34H0z" fill="#8bcb6c" />
    <Stack x={40} y={132} n={3} />
    <Stack x={202} y={134} n={5} />
    <Stack x={176} y={139} n={2} />
    {/* The piggy bank. */}
    <g>
      <ellipse cx="116" cy="136" rx="52" ry="6" fill="#1d2b3a" opacity="0.16" />
      <rect x="82" y="112" width="15" height="24" rx="5" fill="#d9738a" />
      <rect x="130" y="112" width="15" height="24" rx="5" fill="#d9738a" />
      <path d="M66 88c-9-2-11-10-6-13" fill="none" stroke="#d9738a" stroke-width="4" stroke-linecap="round" />
      <ellipse cx="114" cy="90" rx="50" ry="35" fill="#f59ab0" />
      <path d="M66 98c6 17 26 27 48 27s42-10 48-27c-10 12-28 17-48 17s-38-5-48-17z" fill="#e27f97" />
      <path d="M133 66c2-9 10-15 19-15 1 9-3 16-10 20z" fill="#e27f97" />
      <rect x="152" y="82" width="20" height="22" rx="9" fill="#e27f97" />
      <circle cx="160" cy="93" r="2" fill="#9c4257" />
      <circle cx="166" cy="93" r="2" fill="#9c4257" />
      <circle cx="141" cy="83" r="3.6" fill="#3a2430" />
      <circle cx="142.2" cy="81.8" r="1.2" fill="#fff" />
      <path d="M98 60c8-3 20-3 28 0" fill="none" stroke="#9c4257" stroke-width="4" stroke-linecap="round" />
    </g>
    <Coin x={112} y={34} s={1.35} turn={-12} />
    <Coin x={70} y={46} s={0.7} turn={14} />
    <Coin x={152} y={26} s={0.6} turn={20} />
  </Scene>
);

const Services = () => (
  <Scene id="services" top="#a9dcf4" foot="#eaf7ee">
    <Cloud x={196} y={26} s={0.9} />
    <Cloud x={30} y={22} s={0.7} />
    <path d="M0 104c70-10 170-10 240 0v46H0z" fill="#7ec363" />
    <Tree x={18} y={112} />
    <Tree x={226} y={114} s={1.1} />
    {/* The fire station, its engine at the door. */}
    <g transform="translate(34 48)">
      <rect x="0" y="14" width="72" height="54" fill="#d9573f" />
      <rect x="50" y="14" width="22" height="54" fill="#1d2b3a" opacity="0.1" />
      <rect x="-3" y="9" width="78" height="8" rx="2" fill="#f3e6cf" />
      <rect x="25" y="-6" width="18" height="15" fill="#c84c36" />
      <path d="M22-6l12-9 12 9z" fill="#4b5a69" />
      <circle cx="34" cy="2" r="4" fill="#ffe08a" />
      <rect x="9" y="28" width="54" height="40" rx="3" fill="#6d3125" />
      <rect x="14" y="36" width="44" height="36" rx="5" fill="#ef4a3a" />
      <rect x="18" y="40" width="36" height="14" rx="3" fill="#cfeaf7" />
      <rect x="28" y="31" width="16" height="6" rx="3" fill="#5ab7f0" />
      <rect x="14" y="58" width="44" height="6" fill="#fff" />
      <circle cx="20" cy="61" r="3" fill="#ffe08a" />
      <circle cx="52" cy="61" r="3" fill="#ffe08a" />
      <rect x="17" y="70" width="9" height="7" rx="2" fill="#28323d" />
      <rect x="46" y="70" width="9" height="7" rx="2" fill="#28323d" />
    </g>
    {/* The clinic. */}
    <g transform="translate(128 44)">
      <rect x="0" y="0" width="76" height="74" rx="3" fill="#fbfaf5" />
      <rect x="54" y="0" width="22" height="74" fill="#1d2b3a" opacity="0.07" />
      <rect x="-3" y="-4" width="82" height="7" rx="2" fill="#8fb9cf" />
      <path d="M32 9h12v9h9v12h-9v9H32v-9h-9V18h9z" fill="#e8534a" />
      <rect x="28" y="50" width="20" height="24" rx="2" fill="#9fd3ea" />
      <path d="M38 50v24" stroke="#fff" stroke-width="2" />
      <rect x="7" y="50" width="13" height="12" rx="2" fill="#bfe4f5" />
      <rect x="56" y="50" width="13" height="12" rx="2" fill="#bfe4f5" />
    </g>
    <path d="M0 124h240v26H0z" fill="#c9c6b8" />
    <path d="M0 131h240v19H0z" fill="#59636f" />
    <Heart x={118} y={30} s={1.35} />
    <Heart x={98} y={22} s={0.7} fill="#f59ab0" />
    <Heart x={140} y={18} s={0.55} fill="#f59ab0" />
  </Scene>
);

const Disasters = () => (
  <Scene id="disasters" top="#4a5470" foot="#a3a9b4">
    <g fill="#363f57">
      <ellipse cx="60" cy="12" rx="70" ry="20" />
      <ellipse cx="170" cy="8" rx="80" ry="22" />
      <ellipse cx="124" cy="22" rx="46" ry="14" />
    </g>
    <path d="M0 116c70-8 170-8 240 0v34H0z" fill="#66994f" />
    <path d="M196 28l-15 27h11l-9 26 25-33h-12l11-20z" fill="#ffd84d" />
    {/* The funnel. */}
    <g>
      <path d="M62 34c10 30 34 62 47 80h14c10-20 40-50 48-80z" fill="#9aa4b4" />
      <ellipse cx="116" cy="34" rx="56" ry="11" fill="#dfe4ea" />
      <ellipse cx="112" cy="50" rx="44" ry="9.5" fill="#c6ced8" />
      <ellipse cx="119" cy="65" rx="33" ry="8" fill="#dfe4ea" />
      <ellipse cx="112" cy="79" rx="25" ry="7" fill="#c6ced8" />
      <ellipse cx="117" cy="91" rx="18" ry="6" fill="#dfe4ea" />
      <ellipse cx="113" cy="102" rx="12" ry="5" fill="#c6ced8" />
      <ellipse cx="116" cy="112" rx="7.5" ry="4" fill="#dfe4ea" />
      <ellipse cx="114" cy="121" rx="22" ry="5" fill="#8a7a60" opacity="0.6" />
    </g>
    <House x={60} y={72} s={0.9} wall="#f3dfb8" roof="#d9573f" turn={-22} />
    <Tree x={176} y={96} s={0.9} turn={38} />
    <g fill="#5b4a38">
      <rect x="82" y="26" width="9" height="3.5" rx="1" transform="rotate(24 86 28)" />
      <rect x="156" y="62" width="10" height="3.5" rx="1" transform="rotate(-32 161 64)" />
      <rect x="80" y="98" width="8" height="3.5" rx="1" transform="rotate(-14 84 100)" />
    </g>
    <House x={30} y={134} wall="#bfd7e6" roof="#6b7f92" />
    <House x={204} y={136} s={1.15} wall="#f0c9a0" roof="#9c5a3c" />
  </Scene>
);

const Districts = () => (
  <Scene id="districts" top="#9ad7e6" foot="#d9f1ec">
    <path d="M-6 96L118 40l128 50-124 66z" fill="#5c8f45" transform="translate(0 7)" />
    <path d="M-6 96L118 40l128 50-124 66z" fill="#8dc96c" />
    {/* Four quarters, each in its colour, streets between them. */}
    <path d="M10 94L62 71l54 23-54 26z" fill="#ffd66b" />
    <path d="M71 67l47-21 54 21-48 24z" fill="#f28fa5" />
    <path d="M133 95l48-24 51 20-50 26z" fill="#7fbdf0" />
    <path d="M71 124l53-26 50 23-52 27z" fill="#b79be8" />
    <path
      d="M10 94L62 71l54 23-54 26zM71 67l47-21 54 21-48 24zM133 95l48-24 51 20-50 26zM71 124l53-26 50 23-52 27z"
      fill="none"
      stroke="#fff"
      stroke-width="2"
      stroke-dasharray="5 4"
      stroke-linejoin="round"
    />
    <House x={48} y={100} s={0.62} wall="#fff3d6" roof="#d9573f" />
    <House x={74} y={104} s={0.62} wall="#fff3d6" roof="#c8823c" />
    <Tower x={110} y={74} w={16} h={30} fill="#fff" pane="#f28fa5" />
    <Tower x={130} y={78} w={14} h={20} fill="#fbe0e6" pane="#f28fa5" />
    <Tower x={186} y={98} w={20} h={18} fill="#eaf4fc" pane="#7fbdf0" />
    <rect x="200" y="68" width="5" height="16" fill="#eaf4fc" />
    <Tree x={112} y={130} s={0.7} />
    <Tree x={138} y={134} s={0.7} />
    <Pin x={60} y={82} fill="#d9820f" />
    <Pin x={121} y={40} fill="#d1476a" />
    <Pin x={180} y={74} fill="#2f7fc4" />
    <Pin x={124} y={116} fill="#7a5bd0" />
  </Scene>
);

/** One of the toy town's people, from the feet up, waving if they like. */
const Someone = (p: {
  x: number;
  y: number;
  s?: number;
  shirt: string;
  skin: string;
  hair: string;
  wave?: boolean;
}) => (
  <g transform={at(p.x, p.y, p.s)}>
    {p.wave && <path d="M7-17l9-10" stroke={p.skin} stroke-width="4.4" stroke-linecap="round" />}
    <path d="M-9 0v-13a9 9 0 0118 0V0z" fill={p.shirt} />
    <path d="M3-21.4A9 9 0 019-13V0H4z" fill="#1d2b3a" opacity="0.12" />
    <circle cx="0" cy="-29" r="8.6" fill={p.skin} />
    <path d="M-8.8-28.5a8.8 8.8 0 0117.6 0c-3-4.4-14-5.4-17.6 0z" fill={p.hair} />
    <circle cx="-3" cy="-28" r="1.2" fill="#2a1c17" />
    <circle cx="3" cy="-28" r="1.2" fill="#2a1c17" />
    <path
      d="M-2.8-24.6q2.8 2.6 5.6 0"
      stroke="#2a1c17"
      stroke-width="1.2"
      fill="none"
      stroke-linecap="round"
    />
  </g>
);

const Street = () => (
  <Scene id="street" top="#8fd3f4" foot="#e8f6d8">
    <circle cx="42" cy="34" r="12" fill="#fff3c4" />
    <Cloud x={186} y={32} s={0.8} fill="#fff" />
    <House x={30} y={92} s={1.25} wall="#fbe3e0" roof="#c8534a" />
    <House x={96} y={92} s={1.25} wall="#fff4dc" roof="#5b7fc4" />
    <House x={212} y={92} s={1.25} wall="#e3f0dc" roof="#4d9e4a" />
    {/* The pavement, the kerb and the road. */}
    <path d="M0 92h240v20H0z" fill="#d9d2c0" />
    <path d="M0 112h240v5H0z" fill="#b9b2a2" />
    <path d="M0 117h240v33H0z" fill="#59636e" />
    <path d="M8 134h26M58 134h26M108 134h26M158 134h26M208 134h26" stroke="#ffd257" stroke-width="3" />
    <Someone x={70} y={114} s={1.15} skin="#f0c39a" hair="#d8433b" shirt="#2e86de" wave />
    {/* A car, and the way it is to go. */}
    <g transform="translate(166 136)">
      <path d="M-26-16c4-13 8-17 17-17h14c9 0 13 6 16 17z" fill="#f2b81c" />
      <path d="M-18-17c3-8 5-11 10-11h4v11zM0-17v-11h5c5 0 8 4 10 11z" fill="#dff1fb" />
      <rect x="-36" y="-17" width="72" height="16" rx="7" fill="#f2b81c" />
      <rect x="-36" y="-8" width="72" height="7" rx="3.5" fill="#1d2b3a" opacity="0.14" />
      <rect x="-8" y="-39" width="13" height="6" rx="2" fill="#fff" />
      <circle cx="-20" cy="0" r="8" fill="#28323d" />
      <circle cx="20" cy="0" r="8" fill="#28323d" />
      <circle cx="-20" cy="0" r="3.2" fill="#dfe6ec" />
      <circle cx="20" cy="0" r="3.2" fill="#dfe6ec" />
    </g>
    <path d="M206 76h14v-8l14 13-14 13v-8h-14z" fill="#ffc531" stroke="#fff" stroke-width="2.5" />
  </Scene>
);

const Life = () => (
  <Scene id="citylife" top="#f9a8b4" foot="#ffeccb">
    <circle cx="196" cy="52" r="15" fill="#fff3c4" />
    <Cloud x={52} y={44} s={0.8} fill="#fff" />
    <path d="M0 98c50-16 180-16 240 0v52H0z" fill="#86c46a" />
    <House x={28} y={106} s={1.05} wall="#fff4dc" roof="#5b7fc4" />
    <House x={214} y={106} s={1.05} wall="#fbe3e0" roof="#c8534a" />
    <path d="M0 122h240v28H0z" fill="#d9d2c0" />
    {/* Bunting from one side of the street to the other. */}
    <path d="M0 20Q60 44 120 30T240 18" stroke="#6b4a3a" stroke-width="1.4" fill="none" />
    {(
      [
        [14, 25, '#e8534a'],
        [36, 32, '#ffc531'],
        [58, 35.5, '#3f8fd6'],
        [80, 36, '#4d9e4a'],
        [102, 33.5, '#e8534a'],
        [124, 29.4, '#ffc531'],
        [146, 25.6, '#3f8fd6'],
        [168, 22.6, '#4d9e4a'],
        [190, 20.4, '#e8534a'],
        [212, 19, '#ffc531'],
      ] as const
    ).map(([x, y, fill]) => (
      <path key={x} d={`M${x} ${y}h13l-6.5 13z`} fill={fill} />
    ))}
    {/* The stall, with something on it for everybody. */}
    <g transform="translate(120 128)">
      <path d="M-31-52v52M31-52v52" stroke="#8a5a34" stroke-width="3.4" />
      <path d="M-38-52l6-15h64l6 15z" fill="#fff" />
      <path d="M-38-52l6-15h11l-3 15zM-10-52l1-15H2l1 15zM17-52l-3-15h11l5 15z" fill="#e8534a" />
      <path
        d="M-38-52a7 7 0 0014 0zM-24-52a7 7 0 0014 0zM-10-52a6.5 6.5 0 0013 0zM3-52a7 7 0 0014 0zM17-52a7 7 0 0014 0z"
        fill="#1d2b3a"
        opacity="0.12"
      />
      <rect x="-35" y="-20" width="70" height="20" rx="2" fill="#b87a45" />
      <rect x="-35" y="-20" width="70" height="4" fill="#d79a5e" />
      <circle cx="-22" cy="-25" r="5" fill="#f2902f" />
      <circle cx="-13" cy="-24" r="4" fill="#f2902f" />
      <path d="M0-20l3-11h10l3 11z" fill="#8a5bd0" />
      <circle cx="26" cy="-25" r="5" fill="#4d9e4a" />
    </g>
    <Someone x={52} y={142} shirt="#3f8fd6" skin="#9b6440" hair="#2b2320" wave />
    <Someone x={82} y={146} s={0.78} shirt="#ffc531" skin="#e8b98f" hair="#a5402c" />
    <Someone x={184} y={143} shirt="#4f9a6a" skin="#f6d7bd" hair="#c9c9cc" />
    {/* Reading all about it. */}
    <g transform="translate(184 128) rotate(-5)">
      <rect
        x="-13"
        y="-9"
        width="26"
        height="18"
        rx="1.5"
        fill="#fffdf4"
        stroke="#1d2b3a"
        stroke-opacity="0.18"
      />
      <path d="M-9-5h18" stroke="#2f3945" stroke-width="2.4" />
      <path d="M-9 0h8M-9 3.6h8M3 0h6M3 3.6h6" stroke="#8a93a0" stroke-width="1.5" />
      <path d="M0-2v10" stroke="#1d2b3a" stroke-opacity="0.18" />
    </g>
  </Scene>
);

const Friends = () => (
  <Scene id="friends" top="#c4b4f5" foot="#f1e9ff">
    <Cloud x={38} y={26} s={0.8} />
    <Cloud x={206} y={34} />
    <path d="M0 108c60-12 180-12 240 0v42H0z" fill="#7ec363" />
    <Tower x={30} y={112} w={24} h={40} fill="#7fb4d6" />
    <Tower x={58} y={114} w={28} h={58} fill="#f0b45e" />
    <Tower x={184} y={112} w={28} h={34} fill="#e58a72" />
    <path d="M0 122h240v28H0z" fill="#c9c6b8" />
    <path d="M0 127h240v23H0z" fill="#59636f" />
    <path
      d="M4 139h18M38 139h18M72 139h18M106 139h18M140 139h18M174 139h18M208 139h18"
      stroke="#f3efe2"
      stroke-width="2.6"
    />
    {/* What they're building between them, half up. */}
    <g transform="translate(104 58)">
      <rect x="0" y="22" width="58" height="42" fill="#fff" />
      <rect x="40" y="22" width="18" height="42" fill="#1d2b3a" opacity="0.08" />
      <rect x="6" y="28" width="10" height="11" rx="1.5" fill="#9fd3ea" />
      <rect x="24" y="28" width="10" height="11" rx="1.5" fill="#9fd3ea" />
      <rect x="42" y="28" width="10" height="11" rx="1.5" fill="#9fd3ea" />
      <rect x="6" y="46" width="10" height="11" rx="1.5" fill="#9fd3ea" />
      <rect x="42" y="46" width="10" height="11" rx="1.5" fill="#9fd3ea" />
      <rect x="24" y="46" width="10" height="18" rx="1.5" fill="#7a5bd0" />
      <g stroke="#e59b13" stroke-width="2.6" fill="none">
        <path d="M2 22V2M20 22V2M38 22V2M56 22V2M0 3h58M0 13h58M2 13l18-10M20 13L38 3M38 13L56 3" />
      </g>
    </g>
    <Pointer x={64} y={30} fill="#d9731f" name="You" w={32} />
    <Pointer x={162} y={48} fill="#6a48c9" name="Mate" w={36} />
  </Scene>
);

const War = () => (
  <Scene id="war" top="#f7a55b" foot="#ffe2ad">
    <circle cx="176" cy="62" r="24" fill="#fff0bd" />
    <Cloud x={52} y={28} fill="#ffd1a0" />
    <Cloud x={204} y={24} s={0.8} fill="#ffd1a0" />
    <path d="M0 92c40-20 90-20 130-4s80 10 110-6v68H0z" fill="#c9843f" opacity="0.55" />
    <path d="M0 112c70-16 170-12 240 2v36H0z" fill="#7a9a4a" />
    {/* The bunker and its flag. */}
    <g transform="translate(182 72)">
      <path d="M22-34v36" stroke="#5a4632" stroke-width="3" />
      <path d="M23-34c8-4 14 4 24 0v15c-10 4-16-4-24 0z" fill="#e8534a" />
      <path d="M-8 44V22C-8 8 6 0 22 0s30 8 30 22v22z" fill="#9aa39a" />
      <path d="M30 1c13 3 22 10 22 21v22H36z" fill="#1d2b3a" opacity="0.12" />
      <rect x="2" y="19" width="34" height="7" rx="3" fill="#39434a" />
    </g>
    {/* The toy tank. */}
    <g transform="translate(24 58)">
      <ellipse cx="62" cy="76" rx="62" ry="6" fill="#1d2b3a" opacity="0.18" />
      <rect x="90" y="17" width="56" height="8" rx="3" fill="#4f6b33" transform="rotate(-7 90 21)" />
      <path d="M34 34l7-20c1-4 4-6 8-6h32c5 0 8 2 10 6l7 20z" fill="#739545" />
      <path d="M72 8h9c5 0 8 2 10 6l7 20H78z" fill="#5d7c37" />
      <rect x="52" y="1" width="20" height="8" rx="3" fill="#5d7c37" />
      <path d="M8 50l10-17h90l14 17z" fill="#86aa52" />
      <rect x="2" y="46" width="122" height="28" rx="14" fill="#3f4a35" />
      <g fill="#8b9a78">
        <circle cx="17" cy="60" r="8.5" />
        <circle cx="39" cy="61" r="8.5" />
        <circle cx="62" cy="61" r="8.5" />
        <circle cx="85" cy="61" r="8.5" />
        <circle cx="108" cy="60" r="8.5" />
      </g>
      <g fill="#3f4a35">
        <circle cx="17" cy="60" r="3" />
        <circle cx="39" cy="61" r="3" />
        <circle cx="62" cy="61" r="3" />
        <circle cx="85" cy="61" r="3" />
        <circle cx="108" cy="60" r="3" />
      </g>
      <path d="M58 15l2.4 4.8 5.3.7-3.9 3.7 1 5.3-4.8-2.6-4.8 2.6 1-5.3-3.9-3.7 5.3-.7z" fill="#fff6d8" />
    </g>
  </Scene>
);

const Buildings = () => (
  <Scene id="buildings" top="#2f6fae" foot="#4b93cf">
    <path
      d="M0 25h240M0 50h240M0 75h240M0 100h240M0 125h240M24 0v150M48 0v150M72 0v150M96 0v150M120 0v150M144 0v150M168 0v150M192 0v150M216 0v150"
      stroke="#fff"
      stroke-width="1"
      opacity="0.2"
    />
    <path d="M0 126h240v24H0z" fill="#7ec363" />
    {/* The crane. */}
    <g stroke="#ffc531" fill="none">
      <path d="M34 128V18M46 128V18" stroke-width="4" />
      <path
        d="M34 28l12 14M46 42L34 56M34 56l12 14M46 70L34 84M34 84l12 14M46 98l-12 14M34 112l12 14"
        stroke-width="2.4"
      />
      <path d="M14 18h166" stroke-width="5" />
      <path d="M40 4L20 16M40 4l80 12M40 4v14" stroke-width="2.4" />
    </g>
    <rect x="8" y="16" width="14" height="14" rx="2" fill="#59636f" />
    <rect x="26" y="126" width="28" height="6" rx="2" fill="#59636f" />
    <path d="M140 20v14M140 34l-24 12M140 34l24 12" stroke="#28323d" stroke-width="2.4" fill="none" />
    {/* The roof coming down on a house of blocks. */}
    <path d="M96 66l18-21h52l18 21z" fill="#e8534a" />
    <path d="M148 45h18l18 21h-28z" fill="#1d2b3a" opacity="0.16" />
    <g>
      <rect x="102" y="80" width="26" height="24" rx="2" fill="#ffd66b" />
      <rect x="128" y="80" width="26" height="24" rx="2" fill="#7fd0a0" />
      <rect x="154" y="80" width="26" height="24" rx="2" fill="#f59ab0" />
      <rect x="102" y="104" width="26" height="25" rx="2" fill="#8fc6f2" />
      <rect x="128" y="104" width="26" height="25" rx="2" fill="#fff" />
      <rect x="154" y="104" width="26" height="25" rx="2" fill="#ffb35c" />
      <rect x="109" y="86" width="12" height="11" rx="1.5" fill="#fff" opacity="0.8" />
      <rect x="135" y="86" width="12" height="11" rx="1.5" fill="#fff" opacity="0.8" />
      <rect x="161" y="86" width="12" height="11" rx="1.5" fill="#fff" opacity="0.8" />
      <rect x="135" y="109" width="12" height="20" rx="1.5" fill="#2f6fae" />
      <rect
        x="102"
        y="80"
        width="78"
        height="49"
        fill="none"
        stroke="#1d2b3a"
        stroke-width="1"
        opacity="0.12"
      />
    </g>
    <path
      d="M140 71v5M136 73.5l4 4 4-4"
      stroke="#fff"
      stroke-width="2.2"
      fill="none"
      stroke-linecap="round"
    />
    <Tree x={208} y={132} />
  </Scene>
);

const ART: Record<string, () => JSX.Element> = {
  traffic: Traffic,
  money: Money,
  services: Services,
  disasters: Disasters,
  districts: Districts,
  citylife: Life,
  street: Street,
  friends: Friends,
  war: War,
  buildings: Buildings,
};

/** The lesson's picture, or null for a lesson without one yet. */
export function LessonArt({ id }: { id: string }) {
  const Art = ART[id];
  return Art ? <Art /> : null;
}
export const hasLessonArt = (id: string): boolean => id in ART;
