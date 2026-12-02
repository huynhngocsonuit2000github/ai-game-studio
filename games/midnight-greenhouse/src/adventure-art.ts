import type { AdventureEnemy } from './content.js';
import type { Pose } from './motion.js';

const limit = (n: number) => Math.max(0, Math.min(1, n));
const ink = '#2c2627';

export function drawAdventureEnemy(ctx: CanvasRenderingContext2D, id: AdventureEnemy, pose: Pose,
  size: number, reduced: boolean, shell: boolean) {
  const { clip, age } = pose;
  const ceramic = id === 'ceramic';
  const walking = clip === 'walk' || clip === 'limp';
  const stride = walking ? (reduced ? Math.floor(age / 6) * 6 : age) * (ceramic ? .24 : .41) : 0;
  const tell = clip === 'biteWindup' ? limit(age / (ceramic ? 14 : 11)) : 0;
  const snap = clip === 'bite' ? (1 - limit(age / 9)) ** 2 : 0;
  const recover = clip === 'biteRecovery' ? Math.sin(Math.PI * limit(age / 10)) : 0;
  const hurt = clip === 'hurt' || clip === 'hitHeavy' ? (1 - limit(age / 12)) : 0;
  const drill = clip === 'drill' ? limit(age / 36) : 0;
  const surface = clip === 'surface' ? (1 - limit(age / 14)) ** 2 : 0;
  const fall = clip === 'fall' ? limit(age / 42) : 0;
  const bounce = walking && !reduced ? Math.abs(Math.sin(stride)) * 4 : 0;
  const lift = bounce + snap * 8 - drill * 17 - surface * 23;

  const patch = (fill: string, points: readonly (readonly [number, number])[]) => {
    ctx.beginPath();
    points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.strokeStyle = ink;
    ctx.fillStyle = fill;
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
  };
  const oval = (fill: string, x: number, y: number, rx: number, ry: number, angle = 0) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
  };

  ctx.save();
  ctx.scale(size / 100, size / 100);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  oval('#1c211451', 0, 0, 38, 8);
  ctx.globalAlpha *= 1 - fall;
  ctx.translate(13 * tell - 14 * snap + 12 * hurt, 25 * fall);
  ctx.rotate(.08 * tell - .15 * snap + .08 * recover + .45 * fall);
  for (const side of [1, -1]) {
    for (let i = 0; i < 3; i++) {
      const step = stride + i * Math.PI + (side > 0 ? Math.PI : 0);
      const reach = walking ? Math.sin(step) * 10 : 0;
      const raised = walking ? Math.max(0, Math.cos(step)) * 11 : 0;
      const joint = (i - 1) * 18 + side * 6;
      const toe = joint + (i - 1) * 8 + reach;
      ctx.beginPath();
      ctx.moveTo(joint, -25 - lift);
      ctx.lineTo(joint + reach / 2, -14 - raised * .55);
      ctx.lineTo(toe, -raised - (side > 0 ? 4 : 0));
      ctx.lineTo(toe - 6, -raised - (side > 0 ? 4 : 0));
      ctx.strokeStyle = ink;
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.strokeStyle = side > 0 ? (ceramic ? '#7b4d3f' : '#40516e') : (ceramic ? '#d99762' : '#84939d');
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  }
  ctx.translate(0, -lift);
  if (ceramic) {
    oval(ink, 2, -29, 35, 24, -.16);
    oval('#655c46', 1, -29, 32, 21, -.16);
    for (let i = 0; i < 3; i++) oval('#93876a', 3 + i * 8, -31, 3, 12, -.27);
    if (shell) {
      ctx.beginPath();
      ctx.moveTo(-35, -28);
      ctx.bezierCurveTo(-41, -70, -12, -87, 14, -78);
      ctx.bezierCurveTo(40, -70, 49, -49, 35, -25);
      ctx.quadraticCurveTo(8, -43, -35, -28);
      const glaze = ctx.createLinearGradient(0, -79, 5, -25);
      glaze.addColorStop(0, '#edb679');
      glaze.addColorStop(.49, '#bc6547');
      glaze.addColorStop(1, '#653d3f');
      ctx.fillStyle = glaze;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = ink;
      ctx.stroke();
      patch('#8e5c47', [[-25, -48], [-9, -59], [-12, -49], [3, -45], [-15, -43]]);
      oval('#ffd38d', -12, -69, 17, 4, -.26);
      oval('#f7a96b', 15, -61, 12, 3, .64);
    } else {
      patch('#d69f71', [[-20, -44], [-12, -58], [2, -50], [8, -45], [27, -44], [31, -36]]);
    }
    oval(ink, -24 - 4 * snap, -22, 17, 13);
    oval('#e0b784', -26 - 5 * snap, -23, 13, 9);
    oval(hurt > 0 ? '#fff4d1' : '#ffe88a', -32 - 5 * snap, -25, 3.5, 3.5);
    patch('#b77a59', [[-42 - 8 * snap, -16], [-28, -16], [-31, -8], [-37 - 4 * snap, -8]]);
  } else {
    patch('#394760', [[-31, -28], [-22, -53], [4, -62], [34, -48], [38, -29], [21, -17], [-19, -18]]);
    patch('#819fab', [[-20, -47], [-6, -62], [5, -60], [14, -45], [4, -33], [-11, -34]]);
    patch('#5c7296', [[10, -57], [32, -49], [38, -33], [24, -27], [12, -38]]);
    oval(hurt > 0 ? '#fff8da' : '#aef3d6', -20, -35, 7, 4.5, -.16);
    const thrust = 6 * snap + 11 * drill;
    const tooth = reduced ? 0 : Math.sin(age * (drill ? 1.8 : .75)) * (drill || snap ? 4 : 1);
    const tip = -57 - thrust;
    patch('#cad3bb', [[-25, -24], [-31, -42], [tip + 12, -38 + tooth], [tip, -30], [tip + 12, -22 - tooth], [-31, -19]]);
    ctx.strokeStyle = '#607c80';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(tip + 11 + 7 * i, -35 + tooth);
      ctx.lineTo(tip + 15 + 7 * i, -25 - tooth);
      ctx.stroke();
    }
  }
  ctx.restore();
}
