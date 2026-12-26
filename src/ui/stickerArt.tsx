/**
 * The stickers, drawn (City Life, feature 5): toy things in the game's flat, bright style, each cut out with
 * a white edge. A sticker is a line of shapes on a 100 by 100 sheet, so sixty of them are a few kilobytes and
 * the same shapes make the picture, its white edge, its shadow and the silver outline it leaves when it
 * isn't won yet.
 *
 * The shapes, one after another between bars:
 *   gM10 20h30z      filled with paint `g`: a path (M…), or
 *   go50 50 20       a circle (x y r), `ge` an ellipse (x y rx ry), `gr` a box (x y w h, and round corners),
 *   gD gS gO gU gC   or one of the backs: a disc, a shield, an octagon, a burst, a cloud
 *   -k4M10 20h30     drawn as a line of paint `k`, 4 wide (`-k4:6 5M…` dashed 6 on, 5 off, with square ends)
 *   &tree 20 80 .8 9 one of PARTS there, at that size, turned that far (`&car*b …`: its red parts in `b`)
 */
import { flagPieces } from '../render/looks';

const PAINT: Record<string, string> = {
  k: '#28323d',
  w: '#ffffff',
  c: '#fdf0d0',
  l: '#dfe6ec',
  a: '#a9b6c2',
  A: '#6b7886',
  r: '#e8534a',
  R: '#b4362e',
  o: '#f58b33',
  y: '#ffc531',
  Y: '#d9940f',
  g: '#5cb14f',
  G: '#35803f',
  m: '#a9dfa4',
  t: '#2fae9b',
  T: '#1c7a6f',
  s: '#bfe4f5',
  b: '#3b8fd9',
  B: '#1f5f9e',
  v: '#8d68cc',
  V: '#4e3f7d',
  p: '#f58fae',
  P: '#c9527a',
  n: '#9a653a',
  N: '#5f3d22',
  u: '#e0b277',
  f: '#f6cda6',
  z: 'rgba(29,43,58,.15)',
  x: 'rgba(255,255,255,.5)',
};

const burst = (points: number, out: number, inn: number): string => {
  let d = '';
  for (let k = 0; k < points * 2; k++) {
    const a = (k / points) * Math.PI;
    const r = k % 2 ? inn : out;
    d += `${k ? 'L' : 'M'}${(50 + Math.sin(a) * r).toFixed(1)} ${(50 - Math.cos(a) * r).toFixed(1)}`;
  }
  return `${d}z`;
};
const BACKS: Record<string, string> = {
  D: 'M50 8a42 42 0 010 84 42 42 0 010-84z',
  S: 'M50 8l35 9v32c0 23-17 36-35 44C32 85 15 72 15 49V17z',
  O: 'M33 8h34l25 25v34L67 92H33L8 67V33z',
  U: burst(14, 44, 36),
  C: 'M26 74a19 19 0 01-2-38 25 25 0 0147-9 23 23 0 013 47z',
};

/** Things more than one sticker has, drawn round their own middle or from their own foot. */
const PARTS: Record<string, string> = {
  wheel: 'ko0 0 8|lo0 0 3.5',
  tree: 'nr-3 -14 6 14 1|go0 -26 14|zM0-40a14 14 0 010 28c7-8 7-20 0-28z',
  star: 'yM0-12l3.700 7.600 8.300 1.200-6 5.900 1.400 8.300L0 7l-7.400 4 1.400-8.300-6-5.900 8.300-1.200z',
  heart: 'rM0 10C-13 1-14-4-14-8A7.500 7.500 0 010-9a7.500 7.500 0 0114 1C14-4 13 1 0 10z',
  flake: '-w3.500M0-11V11M-9.500-5.500l19 11M-9.500 5.500l19-11',
  cloud: 'wM-15 9a9 9 0 01-1-18 12 12 0 0122-4 11 11 0 0110 22z',
  coin: 'Yo0 0 14|yo-1-1 12.500|-Y2.500M4-5C3-8 1-8-1-8c-3 0-5 2-5 4 0 5 10 3 10 7 0 3-3 4-5 4-3 0-5-1-6-3M-1-11V10',
  smile: 'ko-6-2 2|ko6-2 2|-k2.500M-6 5c3 4 9 4 12 0',
  flower: 'po0-7 5|po7-2 5|po4 6 5|po-4 6 5|po-7-2 5|yo0 0 4.500',
  flame:
    'oM0-16c2 7 10 9 10 18a10 10 0 01-20 0c0-5 3-7 4-11 2 1 3 2 4 4 2-3 3-7 2-11z|yM0-2c1 4 5 5 5 9a5 5 0 01-10 0c0-4 4-5 5-9z',
  car: 'rM-12-11c2-7 4-9 8-9h7c5 0 7 3 9 9z|sM-8-11c1-4 3-6 5-6h2v6zM2-11v-6h2c3 0 4 2 5 6z|rr-19-12 38 9 4|zr-19-7 38 4 2|ko-10-2 5|ko10-2 5|lo-10-2 2|lo10-2 2|yo17-9 2',
  blade: 'wM0 0c-5-8-4-20 0-30 4 10 5 22 0 30z',
  arrow: '-w8M-22-13A26 26 0 0110-24|wM8-36L28-20 5-11z',
  house: 'cr-15-20 30 20|RM-19-19L0-36l19 17z|nr-4-11 8 11 1|br-12-15 6 6 1|br6-15 6 6 1',
  face: 'fo0 0 14|ko-5 0 1.800|ko5 0 1.800|-k2.200M-5 5c3 4 7 4 10 0',
};

/** One picture for each sticker, by its id. */
export const ART: Readonly<Record<string, string>> = {
  // Building.
  firstStreet:
    'gD|sM11 35a42 42 0 0178 0c-26-6-52-6-78 0z|mM11 35c26-6 52-6 78 0v6H9z|AM36 38h10l14 53a42 42 0 01-36-7z|-w3M41 43v6M42 56l1 8M43 72l1 11|-n6M72 20v38|-R6M63 17h18|aM61 52h22v15c0 9-6 14-11 17-5-3-11-8-11-17z|zM72 52h11v15c0 9-6 14-11 17z|nM56 84c4-7 26-9 32-1l-9 7c-9 3-17 2-23-6z',
  lightsOn:
    'yU|wM50 20a23 23 0 0113 42c-3 3-4 5-4 8H41c0-3-1-5-4-8a23 23 0 0113-42z|zM50 20a23 23 0 0113 42c-3 3-4 5-4 8h-7c10-12 12-34-2-50z|-o3M44 70V52l-4-7 6 2 4-5 4 5 6-2-4 7v18|Ar41 70 18 6 2|kr42 77 16 5 2|kM45 82h10c-1 4-3 6-5 6s-4-2-5-6z',
  skyline:
    'oD|yo50 44 19|rM9 58h82a42 42 0 01-82 0z|wM48 14h4l3 40H45z|we50 32 11 5|zM50 27c6 0 11 2 11 5s-5 5-11 5z|cr22 38 15 36|RM19 39l11-16 10 16z|wo29.500 47 5|-k1.500M29 44v4h3|-w3o71 50 13|-w2M71 37v26M58 50h26M62 41l18 18M80 41L62 59|-w3M71 50l-8 23M71 50l8 23|GM12 68h76a42 42 0 01-76 0z',
  topFloor:
    '-A3M50 24V8|rM51 7l15 5-15 5z|br34 22 32 70 3|zr54 22 12 70|-s7:6 6M43 28v52M57 28v52|yr45 82 10 10 1|&cloud 26 66 1|&cloud 77 44 .9',
  cutTheRibbon:
    'bM4 44c15 6 30 5 44 0v20c-14 5-29 6-44 0l5-10zM96 44c-15 6-30 5-44 0v20c14 5 29 6 44 0l-5-10z|zM9 54c13 4 27 4 39 0v10c-14 5-29 6-44 0zM91 54c-13 4-27 4-39 0v10c14 5 29 6 44 0z|lM22 8c10 8 22 26 36 56l-9 5C36 48 24 26 22 8z|aM78 8C68 16 56 34 42 64l9 5c13-21 25-43 27-61z|-r7o35 80 10|-r7o65 80 10|ko50 54 3.500|&star 50 16 .7|&star 14 26 .6|&star 86 26 .6',
  castaway:
    'bD|sM8 50a42 42 0 0184 0z|yo70 28 9|uM18 66c10-14 54-14 64 0-8 10-56 10-64 0z|-n6M50 60c0-14 2-22-4-34|gM46 28C36 18 24 20 18 30c10-3 18-2 28-2zM46 28c0-12 10-18 22-14-10 3-16 6-22 14zM46 28c10-6 24 0 26 12-8-6-16-10-26-12zM46 28c-14 0-20 8-20 18 6-8 12-12 20-18z|wM14 72c10 5 62 5 72 0-8 12-64 12-72 0z|no42 32 3|no50 33 3',
  // People.
  village:
    'mM8 46l28-9 28 9 28-9v42l-28 9-28-9-28 9z|zM36 37l28 9v42l-28-9z|-w5M9 66c14-8 18 6 34 0s26-14 48-10|-b4M22 42c4 14-4 26 2 41|rM50 8a19 19 0 0119 19c0 14-13 21-19 35-6-14-19-21-19-35A19 19 0 0150 8z|zM50 8a19 19 0 0119 19c0 14-13 21-19 35z|wo50 27 8',
  safeStreets:
    'yS|bM50 15l28 7v27c0 18-13 29-28 36-15-7-28-18-28-36V22z|zM50 15l28 7v27c0 18-13 29-28 36z|&star 50 47 1.900',
  scholars:
    'rr20 70 60 11 3|wr26 73 54 5|tr14 81 62 11 3|wr20 84 56 5|BM27 46v17c9 9 37 9 46 0V46L50 57z|BM50 18l43 20-43 20L7 38z|zM50 18l43 20-43 20z|-y3M50 38l32 7v18|yM78 62h8l2 13H76z',
  metropolis:
    'yM10 80V36l13 13V24h12v18h7V10h16v32h7V24h12v25l13-13v44z|zM58 80V42h7V24h12v25l13-13v44z|-Y4:4 4M50 15v36M29 29v26M71 29v26|or10 74 80 16 4|ro50 82 5|bo30 82 4|bo70 82 4|wo50 10 4|wo29 23 3|wo71 23 3',
  secondTerm:
    'wr32 12 36 44 3|lM60 12h5a3 3 0 013 3v41h-8z|-g7M41 30l7 8 13-16|br14 48 72 42 5|zr14 48 72 9|kr28 50 44 5 2|&star 50 74 1.200',
  oohAah:
    '-n4M50 62l-6 32|yM50 6l13 20H37z|rr37 26 26 40 2|zr52 26 11 40|-w5M37 38h26M37 52h26|oM43 66h14l-7 14z|&star 18 28 .9|&star 82 24 .8|&star 80 62 .7|&star 20 64 .6',
  // Money.
  debtFree:
    '&link 36 64 1.200-45|&link 64 36 1.200 135|-y5M40 28L32 16M52 24V8M28 40L14 34M60 72l8 12M48 76v16M72 60l14 6',
  nestEgg:
    'Ne50 62 40 9|YM50 10c13 0 23 20 23 34S63 70 50 70 27 58 27 44s10-34 23-34z|yM48 12c11 0 20 18 20 31S59 67 48 67 28 56 28 44s9-32 20-32z|xM42 22c-6 6-9 14-8 22 3-2 4-12 11-20z|nM8 60c22 12 62 12 84 0 0 20-16 31-42 31S8 80 8 60z|-u3M14 72l16 8 14-8 16 10 14-10 10 6|-N3M20 80l16-6 18 12 20-10|&star 78 24 .8',
  payday:
    'uM37 28h26c18 13 27 28 27 42 0 15-14 20-40 20S10 85 10 70c0-14 9-29 27-42z|zM63 28c18 13 27 28 27 42 0 15-14 20-34 20 14-18 16-42 0-62z|uM36 9c7 5 21 5 28 0l-2 17H38z|Rr34 23 32 8 4|&coin 50 62 1.600',
  lightTouch:
    '&coin 38 64 1.900|wM90 8C64 6 46 26 40 54l8 6c26-4 42-24 42-52z|sM90 8C70 24 54 42 48 60c26-4 42-24 42-52z|-A2.500M84 14C66 30 50 46 36 72|-A2M70 27l2 9M59 38l3 9',
  windowShopping:
    '-P5M36 40V26a14 14 0 0128 0v14|pr18 34 64 57 5|zM64 34h13a5 5 0 015 5v47a5 5 0 01-5 5H60z|wM38 52h24l9 10-21 21-21-21z|sM29 62h42L50 83z|zM50 52h12l9 10-21 21 8-21z|-b2M29 62h42M42 62l8 20 8-20M38 52l4 10 8-10 8 10 4-10',
  backOfTheNet:
    'wo50 50 41|-a2.500M50 34V20M66 45l13-5M60 63l8 11M40 63l-8 11M34 45l-13-5|kM50 33l17 12-6 19H39l-6-19z|kM50 9c7 0 13 2 18 5L50 24 32 14c5-3 11-5 18-5zM91 48L80 60l-11-1 4-20 12-5c4 4 6 9 6 14zM9 48l11 12 11-1-4-20-12-5c-4 4-6 9-6 14zM68 73l14 3c-5 6-11 10-18 12l-6-9zM32 73l-14 3c5 6 11 10 18 12l6-9z|zM62 11a41 41 0 010 78c18-20 18-58 0-78z',
  // Green.
  greenGrid:
    'sD|yo26 30 9|gM11 66c22-14 56-14 78 0a42 42 0 01-78 0z|wM52 40h4l3 42H49z|zM54 40h2l3 42h-5z|&blade 54 40 1.100|&blade 54 40 1.100 120|&blade 54 40 1.100 240|ao54 40 4|&tree 26 78 .6|&tree 78 78 .5',
  greenThumb:
    'gM36 46c8-5 12-15 12-28 0-9 14-9 15 3 1 8-2 14-4 19h22c10 0 11 12 4 14 6 2 5 12-1 13 4 3 2 11-4 12 2 5 0 10-7 10H50c-6 0-10-3-14-5z|zM85 54c6 2 5 12-1 13H64c-4-4-4-9 0-13zM80 79c2 5 0 10-7 10H58c-4-4-4-7 0-10z|br10 42 27 48 5|ko23 80 3|yM54 8c0-6 6-8 14-6-1 7-7 10-14 8z',
  secondLife:
    '-G5M50 54V34|gM50 48c-10 0-16-5-18-13 10-1 16 4 18 13zM50 44c1-8 7-13 17-12-1 8-7 12-17 12z|&flower 50 22 1.300|lM26 52h48v34c0 8-48 8-48 0z|rr26 60 48 20|ae50 53 24 6|Ne50 53 19 4|zM62 58h12v28c0 3-5 5-12 6z|-w5M42 74a9 9 0 0116-8|wM52 68h10V58z',
  freshAir:
    'lr58 34 16 34|Rr58 38 16 6|oM10 92V60l18-11v11l18-11v11l18-11v43z|or60 58 30 34|zM64 58h26v34H64z|sM18 70h10v9H18zM35 70h10v9H35zM52 70h10v9H52zM72 70h10v9H72z|&flower 66 17 1.300|&flower 40 26 .8|&flower 86 34 .6',
  clearStream:
    'bM50 6c18 23 32 38 32 54a32 32 0 01-64 0C18 44 32 29 50 6z|BM22 74a32 32 0 0056 0c-18 8-38 8-56 0z|oM26 56c8-15 30-15 40-3l13-9v25l-13-9c-10 12-32 11-40-4z|yM42 48c6 5 6 12 0 17 8 1 16-2 20-8-4-7-12-10-20-9z|wo36 54 4|ko35 54 2|xM46 18c-10 12-16 20-18 28 8-6 16-14 18-28z',
  sandcastle:
    'uM8 88c16-16 68-16 84 0z|YM22 80V48h7v6h6v-6h7v6h16v-6h7v6h6v-6h7v32z|zM58 80V54h7v-6h6v6h7v26z|uM36 54V32h6v5h5v-5h6v5h5v-5h6v22z|NM44 80V70a6 6 0 0112 0v10z|-A2.500M50 32V12|rM51 11l17 6-17 6z|&star 16 84 .7|bo82 84 5|-w3M78 84h8',
  // Getting about.
  roundWeGo: 'bD|-w3o50 50 37|&arrow 50 50|&arrow 50 50 1 120|&arrow 50 50 1 240',
  roomForOneMore:
    'yr14 12 72 72 11|zr14 62 72 22 8|kr30 17 40 8 3|sr21 30 58 28 5|fo35 48 8|bM26 58c1-6 17-6 18 0z|uo52 45 8|rM42 58c1-8 19-8 20 0z|fo67 49 7|gM59 58c1-5 15-5 16 0z|ko33 47 1.500|ko38 47 1.500|ko49 44 1.500|ko55 44 1.500|ko65 48 1.500|ko70 48 1.500|wo25 69 5|wo75 69 5|kr36 67 28 5 2|kr20 82 14 10 3|kr66 82 14 10 3|kr8 34 7 14 3|kr85 34 7 14 3',
  dingDing:
    '-k4M44 30l10-14M34 12h36|tr8 28 84 46 10|cr8 54 84 7|Tr8 62 84 12 4|sr15 35 14 14 2|sr33 35 14 14 2|sr69 35 16 14 2|kr51 34 14 38 2|sr53 36 5 32 1|sr59 36 4 32 1|yo86 66 4|&wheel 26 78 .9|&wheel 74 78 .9|Ar6 85 88 4 2|&star 82 14 .7',
  allAboard:
    '&cloud 30 16 .9|&cloud 50 9 .5|rr56 26 32 42 3|Rr50 20 44 8 4|sr63 34 18 14 2|gr14 42 46 24 8|zr14 56 74 12|-y4M28 42v24M46 42v24|kM18 42l-3-18h16l-3 18z|yo13 53 4|Rr8 64 82 9 3|&wheel 24 80 1.200|&wheel 46 80 1.200|&wheel 74 78 1.600|-a3M24 80h50|Ar4 90 92 4 2',
  upAndOver:
    'mD|AM9 62h82l-5 14H14z|-w3M16 69h9M32 69h9M59 69h9M75 69h9|aM8 60c6-30 78-30 84 0h-8c-10-14-18-18-22-18v36h-8V41h-8v37h-8V42c-6 1-14 5-22 18z|-A8M9 54c14-26 68-26 82 0|&car 50 32 .9|&tree 20 90 .4|&tree 80 90 .4',
  shipmates:
    'wM30 26h40v22H30z|yM42 10h16v16H42z|Yr42 14 16 4|sr35 31 9 9 2|sr56 31 9 9 2|wM14 46h72l-4 14H18z|sr22 50 56 6 2|rM8 60h84c-2 16-10 24-20 24H28C18 84 10 76 8 60z|zM8 60h84l-1 6H9z|&smile 50 72 1.200|-b5M6 90c7-6 12-6 18 0s11 6 18 0 11-6 17 0 11 6 18 0 10-6 17 0',
  // On foot.
  onFoot:
    'yD|aM9 68h82c-7 14-22 24-41 24S16 82 9 68z|lM9 68h82l-4 8H13z|-B10M49 50L38 70|-B10M51 50l13 18|kr27 69 17 7 3|kr59 67 17 7 3|rr38 28 24 27 8|zr54 28 8 27 5|-r7M41 34l-11 12|-r7M59 34l12 8|fo50 20 11|RM39 18a11 11 0 0122 0z|Rr50 15 18 4 2',
  goodShoes:
    'gD|rM15 64c0-14 2-23 6-27l15 3c4 10 14 14 30 18 12 3 19 7 19 15v2H15z|zM15 64h64c4 2 6 5 6 9v2H15z|wr11 73 78 9 4|-w3.500M42 47l8-7M50 52l8-7M58 56l8-7|yo27 54 5',
  longWayHome:
    'mD|-A14M30 86c2-22 44-16 44-35S38 42 46 14|-w2:5 5M30 86c2-22 44-16 44-35S38 42 46 14|&house 64 32 .9|&tree 22 56 .8|&tree 84 74 .7|&car 38 85 1.100',
  onlyLooking:
    'cr19 9 62 83 6|Nr27 17 46 75 2|fo64 42 9|nM55 40c0-12 18-12 18 0-6-4-12-4-18 0z|ko62 43 1.700|ko69 43 1.700|-k2M63 47q3 2 5 0|bM27 17l29 8v67H27z|zM47 22l9 3v67h-9z|xr32 30 13 16 2|yo49 60 3|gr12 88 76 7 3',
  bestShirt:
    'yU|-A4M50 30v-5c8-1 7-12-1-11-4 0-6 3-5 6|-A4M26 44L50 30l24 14|bM32 40l11-5c4 5 10 5 14 0l11 5 17 14-10 12-7-5v28H32V61l-7 5-10-12z|zM58 89V35l10 5 17 14-10 12-7-5v28z|&star 50 62 1.200',
  manyHats:
    'pD|rM23 78c0-34 54-34 54 0z|re50 79 37 6|zM60 54c12 4 17 12 17 24H64c2-10 0-18-4-24z|yo50 67 6|BM30 54c-3-10 3-17 20-17s23 7 20 17z|br30 50 40 7 2|kM35 57h30l-4 5H39z|yM34 37c-1-14 6-21 16-21s17 7 16 21z|kr34 32 32 5 1|YM60 37h17c3 0 2 5-2 5H60z',
  // Weather.
  snowPatrol:
    'bD|wM11 66a42 42 0 0078 0z|lM11 66a42 42 0 0078 0c-20 6-58 6-78 0z|or8 36 36 28 3|we26 36 17 7|oM46 26h16c8 0 14 10 16 20v18H46z|sM52 32h9c5 0 8 6 9 13H52z|zr8 56 70 10|kr50 18 10 8 2|yr52 13 6 9 2|&wheel 24 70 1.100|&wheel 62 70 1.100|kr76 58 8 4|yM82 42c12 6 12 28 6 38l-9-2c4-10 5-24 3-36z|&flake 78 24 .7|&flake 30 18 .6|wo44 14 2.500|wo66 12 2',
  keepCool:
    'yU|rM34 38a16 16 0 0132 0v30a4 4 0 01-4 4H38a4 4 0 01-4-4z|oM34 44h32v14H34z|yM34 58h32v10a4 4 0 01-4 4H38a4 4 0 01-4-4z|zM56 24c6 3 10 8 10 14v30a4 4 0 01-4 4h-6z|xr40 32 5 32 2.500|ur45 72 10 18 4|zr45 72 10 5|sM62 76c3 5 5 7 5 9a4 4 0 01-9 0c0-2 2-4 4-9z',
  fourSeasons:
    'mM50 50V8a42 42 0 00-42 42z|bM50 50h42A42 42 0 0050 8z|oM50 50v42a42 42 0 0042-42z|VM50 50H8a42 42 0 0042 42z|-w4M50 8v84M8 50h84|&flower 30 31 1.100|yo69 31 8|-y3M69 18v2M69 42v3M56 31h2M80 31h3M60 22l1 1M78 22l-1 1M60 40l1-1M78 40l-1-1|RM80 58c2 16-6 26-18 24-4-12 2-22 18-24z|-c2.500M58 86l14-18|&flake 32 68 1',
  flashPhoto:
    'VM28 60a16 16 0 01-1-32 21 21 0 0139-6 19 19 0 017 38z|vM28 52a13 13 0 011-20 21 21 0 0130-10C44 22 36 34 40 52z|yM54 38L32 64h13l-7 26 29-35H53l12-17z|-w5M12 26V12h14M74 12h14v14M88 74v14H74M26 88H12V74|-k2.500M12 26V12h14M74 12h14v14M88 74v14H74M26 88H12V74',
  bitOfEverything:
    'yo50 32 13|-o3M50 13V7M31 20l-4-5M69 20l4-5|-r8M16 72a34 34 0 0168 0|-y8M24 72a26 26 0 0152 0|-g8M32 72a18 18 0 0136 0|-b8M40 72a10 10 0 0120 0|&cloud 25 72 .9|&cloud 76 72 .9|-b3.500M20 86l-2 6M30 86l-2 6|yM78 82l-9 9h5l-3 7 10-10h-5l4-6z',
  highNoon:
    'oD|yo70 32 11|uM9 62h82a42 42 0 01-82 0z|gr42 22 16 60 8|-g10M48 56H28V42M52 48h20V34|zM50 22a8 8 0 018 8v52h-8z|-G2M46 32v6M46 46v6M46 64v6M54 38v6M54 58v6|NM30 26c10 5 30 5 40 0-2 8-38 8-40 0zM39 25c0-15 22-15 22 0z|rM39 25c6 3 16 3 22 0v-3c-6 3-16 3-22 0z',
  // Disasters.
  comeback:
    'Rr10 74 24 11 2|rr37 78 26 11 2|Rr66 73 24 11 2|rr22 64 22 10 2|Rr50 66 20 11 2|-G6M48 70V42|gM48 52C32 53 20 43 18 27c17-1 29 8 30 25zM48 44c-1-17 10-29 30-32 1 20-11 32-30 32z|zM48 52C44 40 32 30 18 27c1 16 14 26 30 25zM48 44c6-14 16-24 30-32 1 20-11 32-30 32z',
  blueLights:
    'rM20 60c0-32 12-46 30-46s30 14 30 46z|zM50 14c18 0 30 14 30 46H62c4-18 0-36-12-46z|-R4M50 14v18M36 20c-6 10-8 22-8 38M64 20c6 10 8 22 8 38|RM8 60h84c1 11-3 17-10 18-14-7-50-7-64 0-7-1-11-7-10-18z|yM36 28h28v18c0 10-7 16-14 19-7-3-14-9-14-19z|&flame 50 47 .9|xM27 34c2-7 5-11 9-13-2 6-4 12-4 18z',
  onlyAScratch:
    'tM30 12l34 4-4 76H26z|zM52 15l12 1-4 76H48z|-s7:6 7M39 22l-2 62M54 24l-3 60|uM16 66L68 34a9 9 0 0110 15L26 81a9 9 0 01-10-15z|cM38 53l16-10 9 15-16 10z|-Y2.500M24 70l3 4M32 65l3 4M66 44l3 4M73 40l3 3|-k3M84 16l8-8M86 24l9-2M78 12l2-8',
  fullSet:
    '&cardA 50 92 .950-39|&cardB 50 92 .950-13|&cardC 50 92 .950 13|&cardD 50 92 .950 39|-n4.500M19 37l7 6-5 6 5 8|-w3.500M33 35h17M36 42h12M39 48h8M42 54h3|-w3.500M55 39c4-6 6 4 10 0M54 47c4-6 6 4 10 0M53 55c3-5 5 4 9 0|yM90 36L72 47l8 8z|Ao74 53 6.500',
  souvenir:
    'rM94 8C64 10 34 24 14 48l38 42C76 68 90 40 94 8z|oM88 14C64 18 38 30 22 50l32 32c20-18 30-42 34-68z|yM78 24C60 28 44 36 34 50l20 22c12-14 20-30 24-48z|Ao38 64 27|zM52 41a27 27 0 01-36 38c22 4 38-14 36-38z|zo28 58 5|zo46 80 5|zo50 52 4|&smile 37 66 1.100|&flower 24 38 .7',
  bigBreakfast:
    'sD|bM9 60c27-7 55-7 82 0a42 42 0 01-82 0z|&house 24 62 .55|&house 82 62 .5|yM22 44c10 2 14 8 22 8h22c14 0 20 8 18 17-2 11-14 15-30 15-22 0-34-10-36-24-1-6 1-12 4-16z|YM30 66c12 14 40 16 53 5-3 9-15 13-29 13-12 0-20-4-24-18z|yo62 32 19|oM74 31c7-5 15-2 20 3-5 7-14 8-20 4z|ko68 26 3.200|wo69 25 1.100|YM36 60c8 10 20 10 28 2-6-4-20-6-28-2z|yM58 14c-1-6 3-8 6-8-1 3 1 5 4 7z|-w3M12 84c10-5 16 4 26 0s16 4 26 0 14 3 22 0',
  // Trade.
  touristTrap:
    '-N6M36 30v-9a5 5 0 015-5h18a5 5 0 015 5v9|nr10 30 80 56 9|zr10 72 80 14 7|-u5M26 30v56M74 30v56|yr22 40 8 7 2|yr70 40 8 7 2|&heart 40 48 .8 -12|bo58 46 8|-w2M50 46h16M58 38v16|gr36 62 28 13 2|-w3M41 69h18',
  goodNeighbours:
    'nr46 8 8 84 2|zr50 8 4 84|gM18 16h52l11 9-11 9H18z|yM82 38H30l-11 9 11 9h52z|rM24 60h44l11 9-11 9H24z|-w3.500M26 25h36M38 47h36M32 69h28|we50 92 22 4|gM30 93c6-9 34-9 40 0z',
  nowBoarding: 'bD|&cloud 28 74 1|&cloud 72 26 .7|&plane 50 50 1.050 45',
  landAhoy:
    'br20 34 18 16 1|yr40 34 18 16 1|gr22 18 18 16 1|or42 18 14 16 1|wr62 14 22 36 2|sr66 20 14 7 1|-A3M73 14V6|zr62 40 22 10|kM6 50h88l-12 32H18z|rM14 68h72l-5 14H18z|wo78 58 3|wo68 58 3|-b5M4 88c8-7 13-7 19 0s12 7 19 0 12-7 18 0 12 7 19 0 11-7 17 0',
  buriedTreasure:
    'NM6 88c14-14 74-14 88 0z|yM52 88l-9-14 9-13h22l9 13-9 14z|YM63 61h11l9 13-9 14-8-14z|xM54 65h9l-6 8h-8z|-n8M18 82L60 30|aM30 18c26-12 54 8 58 40l-8 2C74 40 56 28 34 27z|zM60 21c16 6 26 20 28 37l-8 2c-3-14-11-24-24-29z|&star 84 82 .7|yo24 86 4',
  foreignExchange:
    'VD|&star 20 30 .5|&star 82 22 .45|&star 72 80 .4|mM36 42h28l14 46a42 42 0 01-56 0z|xM44 42h12l5 48c-8 2-14 2-22 0z|&car 50 76 .75-14|sM34 34a16 17 0 0132 0z|go50 29 6|ko47.500 28 1.600|ko52.500 28 1.600|te50 40 36 11|re50 43 35 7|xM22 36c8-5 18-6 26-6-10 2-16 5-22 9z|yo22 42 3|wo36 46 3|yo50 48 3.200|wo64 46 3|yo78 42 3',
  // The zoo.
  openDay:
    'sD|mM10 62c22-12 58-12 80 0v8c-8 13-22 22-40 22S18 83 10 70z|gr22 44 7 40 2|gr71 44 7 40 2|Br14 22 72 25 4|-r5M22 28h11L22 41h11|yo47 34.500 8.500|Bo47 34.500 4|wo68 34.500 8.500|Bo68 34.500 4|-w2M31 50q19 9 38 0|rM36 52h7l-3 7z|yM47 54h7l-3 7z|bM58 52h7l-3 7z|cM43 62h14l5 25H38z',
  headKeeper:
    'gC|oM50 92L33 50q17-9 34 0z|-Y3M40 61h10M46 71h9M45 81h6|GM48 48C38 40 32 30 33 18c8 6 13 13 15 20 0-10 1-18 5-26 4 9 5 17 3 26 4-7 9-12 16-15 0 12-6 20-17 25z|xM39 54q4-3 8-3l3 34z',
  answersToBiscuit:
    'yU|No50 51 31|no50 51 29|oo50 54 21|no33 34 7|no67 34 7|fo33 34 3.500|fo67 34 3.500|ko42 51 3|ko58 51 3|wo43 50 1|wo59 50 1|fe50 62 9 7|NM45 58h10l-5 6z|-N2M50 63v3M44 67q3 3 6 0q3 3 6 0|rr30 76 40 14 4|&star 50 83 .5',
  formAQueue:
    'wD|sM8 50a42 42 0 0184 0l-4 18H12z|aM10 66h80l-9 14-31 12-31-12z|ke74 58 9 14|we72 60 5.500 10|ko72 43 7|ke50 60 11 17|we48 63 7 12|ko48 41 9|ke23 62 14 21|we20 66 9 15|ko20 38 11|wo16 37 4|ko15 37 1.800|oM10 41l-8 3 9 3z|wo45 40 3.200|ko44 40 1.500|oM40 43l-6 2 6 3z|wo70 42 2.600|ko69 42 1.200|oM66 44l-5 2 5 2z|oe17 84 7 3|oe45 78 6 2.600|oe71 73 5 2.200',
  wholeArk:
    'yo72 26 11|bM8 70h84a42 42 0 01-84 0z|nM10 56h80c-3 18-12 26-24 26H34c-12 0-21-8-24-26z|NM10 56h80l-1 6H11z|rM32 38h36l6 8H26z|cr34 44 32 13|-y6M22 57V30|yo24 26 6|-N2M20 20l1-4M26 20l1-4|ko26 25 1.300|ao80 48 8|-a5M86 50q6 4 4 12|ko82 46 1.400|po50 40 0|ko44 51 3|ko56 51 3|wo50 53 5|ko48 52 1|ko52 52 1|-b5M6 86c7-6 12-6 18 0s11 6 18 0 11-6 17 0 11 6 18 0 10-6 17 0',
  // War.
  underTheDome:
    'sM10 78a40 40 0 0180 0z|br28 52 13 28|or44 40 13 40|rr60 54 13 26|-w4:4 4M35 56v22M51 44v34M67 58v20|gM6 78h88l-6 13H12z|-b5M10 78a40 40 0 0180 0|xM22 62c4-9 9-14 16-18l2 4c-7 4-11 9-14 16z|&bomb 78 18 .55 30|-y4M62 28l-6-7M68 36l-9 0M88 42l5 5',
  firstBomb: '&bomb 48 56 1.500|yo46 62 15|Yo46 62 12|-w5M42 57l5-4v18',
  fallIn:
    '-G8M66 34h28|Gr30 24 38 22 9|zr30 38 38 8 4|GM8 62l8-18h62l12 18z|gM12 60l6-13h58l9 13z|kr6 60 88 24 12|&wheel 19 72 1.100|&wheel 40 72 1.100|&wheel 61 72 1.100|&wheel 82 72 1.100|&star 49 36 .7|-k3M42 24V10|rM42 8l13 5-13 5z',
  notToday:
    'rO|-w4M35 14h30l21 21v30L65 86H35L14 65V35z|wr31 34 9 28 4.500|wr41 24 9 36 4.500|wr51 23 9 36 4.500|wr61 30 9 30 4.500|wM31 50h39v13c0 12-8 18-18 18-12 0-21-8-21-22z|wM66 58l9-10c5-4 10 2 6 7L67 75z',
  shakeOnIt:
    'bD|wM15 44c6-6 13-7 20-2 2-13 14-24 34-28 1 13-3 23-12 31 11 2 20 0 29-6 0 18-13 30-31 32l-9 14-7-15c-13-3-19-13-20-24z|zM35 42c4 9 12 14 22 15 11 1 21-5 29-18 0 18-13 30-31 32-10 0-19-12-20-29z|oM17 43l-10 4 11 4z|ko25 44 2.300|-G3M12 48c-2 8 0 15 5 21|gM12 56c-6-2-9 1-9 6 5 2 9 0 9-6zM15 63c5-3 9-1 11 4-4 3-9 2-11-4z',
  // Friends.
  twoHeads:
    'bM8 92c0-16 10-24 26-24s26 8 26 24z|oM42 92c0-16 10-24 25-24s25 8 25 24z|&face 33 50 1.500|NM12 46c0-16 10-23 22-23s21 8 20 22c-12-2-20-5-24-10-4 6-10 10-18 11z|uo68 52 20|ko61 52 2.600|ko75 52 2.600|-k3M61 60c4 5 10 5 14 0|gM47 46c0-14 9-20 21-20s21 6 21 20z|gr42 43 34 6 3',
  fullTable:
    'uo48 52 40|yo48 52 33|ro34 36 6|ro32 62 6|ro54 78 6|ro52 50 6|go42 74 3|go24 50 3|go44 26 3|cM48 52L58 8l32 22z|uM54 46L68 4c12 2 20 8 26 18z|yM54 46L67 11c8 2 14 6 19 13z|ro70 22 5|go66 34 2.500|-o3M48 52L36 88M48 52L12 40|zM8 52a40 40 0 0080 0c-8 30-72 30-80 0z',
  onYourMarks:
    '-n6M18 8v86|wM21 12c22-10 40 10 72 0v46c-32 10-50-10-72 0z|kM21 12c6-3 12-3 18-2v15c-6-2-12-1-18 2zM57 13c6 1 12 2 18 2v15c-6 0-12-1-18-2zM39 25c6 1 12 2 18 3v15c-6-1-12-3-18-3zM75 30c6 0 12-1 18-3v15c-6 2-12 3-18 3zM21 43c6-3 12-4 18-3v15c-6-1-12 0-18 3zM57 43c6 1 12 2 18 2v15c-6 0-12-1-18-2z|yo18 8 5',
  overTheFence:
    '&face 50 38 1.500|oM29 34c0-18 12-23 22-23s21 6 20 23c-6-8-16-12-26-12-6 2-12 6-16 12z|lr6 56 88 8|lr6 78 88 8|wM8 92V54l8-9 8 9v38zM29 92V54l8-9 8 9v38zM50 92V54l8-9 8 9v38zM71 92V54l8-9 8 9v38z|zM16 45l8 9v38h-8zM37 45l8 9v38h-8zM58 45l8 9v38h-8zM79 45l8 9v38h-8z|fr24 44 7 13 3|fr67 44 7 13 3',
  mayorOfTheWeek:
    '-Y7M28 20H13c0 17 7 23 18 25M72 20h15c0 17-7 23-18 25|yM26 10h48v26c0 17-11 26-24 26S26 53 26 36z|zM56 10h18v26c0 17-11 26-24 26 8-14 10-34 6-52z|xM32 16h6c-1 14 1 24 5 32-7-3-11-10-11-20z|Yr45 60 10 14|nr30 72 40 9 2|Nr25 80 50 11 3|&star 50 34 1.100',
  noseyNeighbour:
    'kM16 26h20l6 34H8zM64 26h20l8 34H58z|Ar18 16 16 12 3|Ar66 16 16 12 3|Ar38 34 24 14 4|ko25 66 21|ko75 66 21|so25 66 15|so75 66 15|wo30 66 7|ko32 66 4|wo80 66 7|ko82 66 4|xM14 60c2-5 5-8 10-8l-6 12zM64 60c2-5 5-8 10-8l-6 12z',
  // Making.
  sayCheese:
    'Tr26 16 26 14 4|tr8 26 84 60 11|cr8 40 84 28|yr66 31 16 9 3|ro20 33 4|ko46 56 25|Ao46 56 20|Bo46 56 16|bo46 56 11|so41 50 5|zM46 31a25 25 0 010 50c10-14 10-36 0-50z|-w3M72 78c4 3 9 3 13 0',
  rollFilm:
    'kr10 40 80 50 6|kM9 30L82 9l4 14L13 42z|wM24 26l13-4 1 12-12 4zM49 19l13-4 2 13-13 3zM73 12l9-3 4 14-11 3z|wM10 42h13l-7 11h-6zM36 42h14l-7 11H29zM63 42h14l-7 11H56z|yM42 60l22 11-22 12z|ao16 40 4',
  mapMaker:
    'cD|-n5o50 50 38|-n2o50 50 28|nM50 14l5 8H45zM50 86l5-8H45zM14 50l8-5v10zM86 50l-8-5v10z|rM68 26L57 57 43 43z|bM32 74l11-31 14 14z|zM68 26L57 57l-7-7z|zM32 74l25-17-7-7z|ko50 50 4',
  brightSpark:
    'yM22 64L62 24l14 14-40 40z|oM29 71l40-40 7 7-40 40z|aM62 24l6-6 14 14-6 6z|pM68 18l3-3a10 10 0 0114 14l-3 3z|fM22 64l14 14-22 8z|kM17 78l5 5-8 3z|&star 76 74 1.500|&star 26 26 .9|-y3M52 84h8M88 52v7',
  myOwnWork:
    'rr12 56 37 35 4|br51 56 37 35 4|yr31 19 37 35 4|zr12 81 37 10 4|zr51 81 37 10 4|zr31 44 37 10 4|&heart 49.500 38 .9|wo30 72 9|wM69 62l10 18H59z|xr15 59 31 4 2|xr54 59 31 4 2|xr34 22 31 4 2|&smile 30 72 .7',
  hotOffThePress:
    'lM16 14h60v68a9 9 0 0018 0V34H76v48c0 5 3 9 9 9H22c-6 0-10-4-10-10V18a4 4 0 014-4z|wM12 18a4 4 0 014-4h56a4 4 0 014 4v64c0 4 2 8 6 9H22c-6 0-10-4-10-10z|kr20 22 48 9 1|br20 38 24 22 1|gM20 60l9-11 6 6 4-3 5 8z|yo38 44 3|-a3M50 40h18M50 48h18M50 56h12M20 68h48M20 76h48M20 84h30',
  // Silly.
  nightOwl:
    'VD|co50 42 27|xo50 42 27|nM30 36c-2-5-3-10-4-15 8 0 12 4 14 6 6-2 14-2 20 0 2-2 6-6 14-6-1 5-2 10-4 15 3 6 4 12 4 20 0 16-10 24-24 24S26 72 26 56c0-8 1-14 4-20z|zM60 27c2-2 6-6 14-6-1 5-2 10-4 15 3 6 4 12 4 20 0 16-10 24-24 24 16-12 18-36 10-53z|uM36 58c0 18 28 18 28 0-4-6-24-6-28 0z|wo40 42 10|wo60 42 10|ko42 43 5.500|ko58 43 5.500|wo44 41 1.500|wo60 41 1.500|oM45 50h10l-5 9z|Nr14 78 72 7 3|oM40 76h7v5h-7zM53 76h7v5h-7z|&star 20 34 .4|&star 82 58 .4',
  areWeThereYet:
    '&car 48 90 2.200|nr28 32 36 14 3|br34 22 24 10 3|-N2.500M36 32v14M56 32v14|wM66 6h24a5 5 0 015 5v14a5 5 0 01-5 5H80l-7 8v-8h-7a5 5 0 01-5-5V11a5 5 0 015-5z|-k3.500M74 14c1-5 9-4 9 1 0 3-5 3-5 6|ko78 25 2',
  dizzy:
    'yo50 56 35|zM50 21a35 35 0 010 70c20-14 22-54 0-70z|-k3M36 50a3 3 0 016 0 6 6 0 01-12 0 9 9 0 0118 0M58 50a3 3 0 016 0 6 6 0 01-12 0|-k3M64 50a9 9 0 01-10 8|-k4M34 72c5-7 9 7 15 0s9 6 16-2|-v4M14 28c8-22 62-26 74-2 4 10-8 14-18 12|&star 14 32 .7|&star 60 10 .8|&star 88 30 .6',
  roomWithAView:
    'nr12 8 76 78 4|sr19 15 62 64|nM19 79c4-20 14-28 31-30 17 2 27 10 31 30z|Ar30 62 12 10 2|ro56 58 5|gr58 66 14 5 2|yr42 72 9 7 1|-G3M40 42c-5-6 5-8 0-15M52 40c-5-6 5-8 0-15M64 42c-5-6 5-8 0-15|pM19 15h16c0 22-5 34-16 40zM81 15H65c0 22 5 34 16 40z|zM35 15h-6c0 20-3 32-10 38v2c11-6 16-18 16-40z|ur6 84 88 8 3|ko72 48 2|ko30 50 2',
  noWayBack:
    'Rr62 8 30 84 2|-c2.500M62 22h30M62 36h30M62 50h30M62 64h30M62 78h30M77 8v14M70 22v14M84 22v14M77 36v14M70 50v14M84 50v14M77 64v14M70 78v14M84 78v14|br4 26 54 46 6|-w3r8 30 46 38 4|wM14 44h18v-9l18 14-18 14v-9H14z|yM62 32l3 10 9-3-5 9 9 5-10 3 2 10-8-6z',
  stormChaser:
    'Ae50 16 40 10|ae50 14 33 6|Ae49 32 31 8|ae49 30 25 5|Ae53 47 22 7|ae53 45 17 4|Ae48 61 15 6|ae48 59 11 3|Ae51 73 10 5|Ae48 84 6 4|ko48 91 3|&car 76 66 .9-28|&house 20 56 .5 24|&tree 86 38 .4 60|-w3M20 24c14 5 44 5 60 0',
};
Object.assign(PARTS, {
  cardA: 'wr-14-70 28 44 5|ur-11-67 22 38 3',
  cardB: 'wr-14-70 28 44 5|Ar-11-67 22 38 3',
  cardC: 'wr-14-70 28 44 5|br-11-67 22 38 3',
  cardD: 'wr-14-70 28 44 5|Vr-11-67 22 38 3',
  link: '-A10M9-13H-9a13 13 0 000 26H9|-a3.500M8-15H-9M-20-8a13 13 0 016-6',
  plane:
    'wM0-38c6 5 7 13 7 22l31 20v9L7 5v20l11 8v6L0 34l-18 5v-6l11-8V5l-31 8V4L-7-16c0-9 1-17 7-22z|zM0-38c6 5 7 13 7 22l31 20v9L7 5v20l11 8v6L0 34z|rM-18 39v-6l11-8v11zM18 39v-6L7 25v11z|BM-4-24c1-4 7-4 8 0l-1 5h-6z',
  bomb: 'ko0 4 22|xe-8-4 5 7|Ar-7-24 14 9 2|-u4M0-24c1-9 10-9 14-3|&star 17-30 .7|zM0-18a22 22 0 010 44c12-12 12-32 0-44z',
});

const NUM = /-?\d*\.?\d+/g;
const esc = (v: number) => Math.round(v * 100) / 100;

/** One shape as SVG. `edge`: drawn as part of the cut-out shape, that much wider and in the edge's paint. */
function shape(op: string, edge: number): string {
  if (op[0] === '&') {
    const [head, name, as] = /^&([a-zA-Z]+)(?:\*(\w))?/.exec(op)!;
    const [x = 0, y = 0, s = 1, turn = 0] = (op.slice(head.length).match(NUM) ?? []).map(Number);
    const part = PARTS[name!] ?? '';
    const inner = shapes(as ? part.replace(/(^|\|)r/g, `$1${as}`) : part, edge ? edge / s : 0);
    return `<g transform="translate(${x} ${y})${turn ? ` rotate(${turn})` : ''}${s === 1 ? '' : ` scale(${s})`}">${inner}</g>`;
  }
  const line = /^-([a-zA-Z])([\d.]+)(?::([\d.]+) ([\d.]+))?/.exec(op);
  const paint = PAINT[line ? line[1]! : op[0]!] ?? '#f0f';
  const body = op.slice(line ? line[0].length : 1);
  const back = BACKS[body];
  const n = (body.slice(1).match(NUM) ?? []).map(Number);
  let el: string;
  if (back) el = `<path d="${back}"`;
  else if (body[0] === 'o') el = `<circle cx="${n[0]}" cy="${n[1]}" r="${n[2]}"`;
  else if (body[0] === 'e') el = `<ellipse cx="${n[0]}" cy="${n[1]}" rx="${n[2]}" ry="${n[3]}"`;
  else if (body[0] === 'r')
    el = `<rect x="${n[0]}" y="${n[1]}" width="${n[2]}" height="${n[3]}"${n[4] ? ` rx="${n[4]}"` : ''}`;
  else el = `<path d="${body}"`;
  if (edge)
    return `${el}${line ? ' fill="none"' : ''} stroke-width="${esc(edge + (line ? Number(line[2]) : 0))}"/>`;
  if (!line) return `${el} fill="${paint}"/>`;
  const dash = line[3] ? ` stroke-dasharray="${line[3]} ${line[4]}" stroke-linecap="butt"` : '';
  return `${el} fill="none" stroke="${paint}" stroke-width="${line[2]}"${dash}/>`;
}
const shapes = (art: string, edge: number): string =>
  art
    .split('|')
    .map((op) => shape(op, edge))
    .join('');

const made = new Map<string, string>();
const once = (key: string, make: () => string): string => {
  let s = made.get(key);
  if (s === undefined) made.set(key, (s = make()));
  return s;
};
/** The picture, and the shape it is cut out as (in `currentColor`, `edge` wider all round). */
const picture = (id: string) => once(id, () => shapes(ART[id] ?? 'aD', 0));
const cutOut = (id: string, edge: number) => once(`${id}:${edge}`, () => shapes(ART[id] ?? 'aD', edge * 2));

export type StickerState = 'won' | 'todo' | 'secret';

/**
 * A sticker: won, it is the picture with its white edge (gold on the page's hard one) and a shine across
 * it; not yet won, the silver outline of what goes there; and a secret is only a question. Decoration: what
 * holds it says in words which it is.
 */
export function StickerArt(p: { id: string; state?: StickerState; shiny?: boolean; class?: string }) {
  const state = p.state ?? 'won';
  const cls = `sticker-art ${state}${p.shiny ? ' shiny' : ''}${p.class ? ` ${p.class}` : ''}`;
  const base = {
    class: cls,
    viewBox: '-4 -4 108 108',
    'aria-hidden': true,
    focusable: 'false',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  } as const;
  if (state === 'secret')
    return (
      <svg {...base}>
        <circle class="sticker-silver" cx="50" cy="50" r="38" />
        <path class="sticker-ask" d="M38 40a12 12 0 1118 10c-4 3-6 5-6 11" />
        <circle class="sticker-dot" cx="50" cy="72" r="4" />
      </svg>
    );
  if (state === 'todo')
    return (
      <svg {...base}>
        <g class="sticker-rim" dangerouslySetInnerHTML={{ __html: cutOut(p.id, 5) }} />
        <g class="sticker-hole" dangerouslySetInnerHTML={{ __html: cutOut(p.id, 2.8) }} />
        <g class="sticker-ghost" dangerouslySetInnerHTML={{ __html: picture(p.id) }} />
      </svg>
    );
  const mask = `sticker-${p.id}`;
  return (
    <svg {...base}>
      <g class="sticker-edge" dangerouslySetInnerHTML={{ __html: cutOut(p.id, 4.5) }} />
      {p.shiny && <g class="sticker-gold" dangerouslySetInnerHTML={{ __html: cutOut(p.id, 2) }} />}
      <g dangerouslySetInnerHTML={{ __html: picture(p.id) }} />
      <mask id={mask}>
        <g fill="#fff" stroke="#fff" dangerouslySetInnerHTML={{ __html: cutOut(p.id, 0.5) }} />
      </mask>
      <g mask={`url(#${mask})`}>
        <path class="sticker-shine" d="M8 60L60-6h22L-4 98z" />
      </g>
    </svg>
  );
}

const bench = (a: string, b = a, c = a) =>
  `-k5M26 84V28M74 84V28|${a}r14 26 72 9 3|${b}r14 39 72 9 3|${c}r14 56 72 11 3|zr14 63 72 4`;
const cars = (a: string, b: string, c: string) =>
  `&car*${a} 34 42 1.300|&car*${b} 64 66 1.300|&car*${c} 36 92 1.300`;
const bus = (side: string, top: string, hoops = '') =>
  `${side}r8 28 84 46 9|${top}r12 24 76 8 4|${hoops}sr16 36 13 14 2|sr33 36 13 14 2|sr50 36 13 14 2|kr68 36 16 34 2|sr70 39 12 14 1|zr8 62 84 12|&wheel 28 76 1.100|&wheel 74 76 1.100`;
const roof = (a: string) =>
  `cr20 48 60 38|zr62 48 18 38|${a}M9 51L28 22h44l19 29z|zM72 22l19 29H72L56 22z|nr43 62 14 24 1|br27 57 10 10 1|br64 57 10 10 1`;
/** What each look is like, for choosing it by (`own-<kind>`: the game's own). */
const LOOK_ART: Readonly<Record<string, string>> = {
  'own-lamp': '-A6M34 92V22h20|yr50 19 24 9 3',
  'lamp-lantern':
    '-G7M50 92V52|Gr36 46 28 7 2|yr38 24 24 22 1|-G4M38 24v22M62 24v22|GM30 26l9-11h22l9 11z|Gr46 8 8 8 2|Gr40 86 20 8 2',
  'lamp-globe': '-c7M50 92V36|-Y4M28 42h44|yo28 28 13|yo72 28 13|xo24 24 4|xo68 24 4|cr40 86 20 8 2',
  'lamp-candy': '-w9M36 92V34a18 18 0 0136 0v8|-r9:9 9M36 92V34a18 18 0 0136 0v8|yr62 42 20 13 3',
  'own-bench': bench('n'),
  'bench-green': bench('G'),
  'bench-red': bench('R'),
  'bench-rainbow': bench('r', 'y', 'b'),
  'own-car': cars('A', 'r', 'l'),
  'car-pastel': cars('p', 'm', 's'),
  'car-taxi': cars('y', 'y', 'y'),
  'car-bright': cars('b', 'g', 'o'),
  'own-bus': bus('y', 'y'),
  'bus-red': bus('r', 'c'),
  'bus-blue': bus('b', 's'),
  'bus-bee': bus('y', 'y', 'kr30 28 9 46|kr52 28 9 46|kr84 34 8 34 3|'),
  'own-roof': roof('A'),
  'roof-terracotta': roof('o'),
  'roof-slate': roof('B'),
  'roof-moss': roof('G'),
  'roof-candy': roof('p'),
};

export function LookArt(p: { id: string }) {
  const flag = flagPieces(p.id);
  const art = LOOK_ART[p.id] ?? '-l6M20 94V10|lr12 88 16 8 2';
  const cloth = (flag ?? []).map(
    (f) =>
      `<rect x="${esc(24 + f.x0 * 66)}" y="${esc(12 + f.y0 * 44)}" width="${esc((f.x1 - f.x0) * 66 + 0.3)}" height="${esc((f.y1 - f.y0) * 44 + 0.3)}" fill="#${f.colour.getHexString()}"/>`,
  );
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
      stroke-linecap="round"
      stroke-linejoin="round"
      dangerouslySetInnerHTML={{ __html: once(`look:${p.id}`, () => shapes(art, 0) + cloth.join('')) }}
    />
  );
}
