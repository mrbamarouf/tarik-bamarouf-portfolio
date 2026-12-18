// Survey in camera space. X and Y locate the foot of each block on the
// ground plane, Z is measured from grade. Profiles share the photo horizon.
type Point = [number, number];
type Block = [number, number, number, number, number, number]; // x, base, span, depth, rise, floors
const smooth = (v: number) => {
  const x = Math.max(0, Math.min(1, v));
  return x * x * (3 - 2 * x);
};
const ramp = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function survey(tall: boolean) {
  // Distant terraces, the curved seafront and the old town share a vanishing point.
  const horizon = tall ? 0.274 : 0.227;
  const bank: Point[] = tall
    ? [
        [0.06, 0.277],
        [0.45, 0.306],
        [0.22, 0.336],
        [0.12, 0.346],
        [0.24, 0.361],
        [0.055, 0.385],
        [0.18, 0.409],
        [0.027, 0.464],
        [0.27, 0.534],
        [0.265, 0.58],
        [0.45, 0.67],
        [0.54, 0.785],
        [1.06, 1.04],
      ]
    : [
        [0.145, 0.23],
        [0.35, 0.284],
        [0.26, 0.32],
        [0.105, 0.36],
        [0.22, 0.39],
        [0.016, 0.46],
        [0.101, 0.505],
        [-0.04, 0.62],
        [-0.16, 0.94],
        [-0.09, 1.12],
      ];
  const road: Point[] = tall
    ? [
        [0.43, 0.29],
        [0.47, 0.315],
        [0.32, 0.377],
        [0.12, 0.46],
        [0.34, 0.527],
        [0.35, 0.595],
        [0.55, 0.67],
        [0.635, 0.8],
        [1.08, 1],
      ]
    : [
        [0.36, 0.268],
        [0.42, 0.29],
        [0.56, 0.433],
        [0.55, 0.51],
        [0.42, 0.695],
        [0.395, 0.755],
        [0.568, 1.05],
      ];
  function at(path: Point[], y: number) {
    const i = path.findIndex((p) => p[1] >= y);
    if (i < 1) return path[i === 0 ? 0 : path.length - 1][0];
    const [x0, y0] = path[i - 1],
      [x1, y1] = path[i];
    return lerp(x0, x1, (y - y0) / (y1 - y0));
  }
  let seed = 39271;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const skyline = tall
    ? [
        [0.201, 0.257, 0.012],
        [0.25, 0.258, 0.014],
        [0.37, 0.245, 0.03],
        [0.482, 0.228, 0.028],
        [0.56, 0.243, 0.031],
        [0.655, 0.256, 0.035],
        [0.736, 0.232, 0.044],
        [0.841, 0.215, 0.056],
        [0.942, 0.258, 0.036],
      ]
    : [
        [0.218, 0.192, 0.007],
        [0.24, 0.197, 0.008],
        [0.257, 0.187, 0.008],
        [0.322, 0.167, 0.018],
        [0.385, 0.13, 0.017],
        [0.434, 0.16, 0.02],
        [0.504, 0.185, 0.02],
        [0.551, 0.13, 0.023],
        [0.618, 0.083, 0.036],
        [0.698, 0.19, 0.026],
      ];
  const blocks: Block[] = skyline.map(([x, top, w]) => {
    const y = horizon + x * 0.078 * (tall ? 0.5 : 1);
    return [x, y, w, w * 0.66, y - top, Math.round((y - top) * (tall ? 216 : 119))];
  });
  for (let row = 0, y = horizon + 0.018; y < 1.18; row++) {
    const size = (y - horizon) * (tall ? 0.55 : 0.174);
    const street = at(road, y);
    for (let x = at(bank, y) + size * 0.46; x < 1.11; x += size * (0.92 + random() * 0.65)) {
      if (
        x < -0.1 ||
        Math.abs(street - x) < size * 0.7 ||
        (row < 4 && skyline.some(([c, , w]) => Math.abs(c - x) < w))
      )
        continue;
      const w = size * (0.61 + random() * 0.31);
      const z = size * (0.7 + random() * 0.97) * (tall ? 0.53 : 1.18);
      blocks.push([x, y + random() * size * 0.09, w, w * 0.67, z, 3 + Math.floor(random() * 4)]);
    }
    y += size * (tall ? 0.29 : 0.99);
  }
  // Individually surveyed buildings at the bend.
  if (tall)
    blocks.push(
      [0.32, 0.48, 0.115, 0.09, 0.066, 4],
      [0.2, 0.471, 0.086, 0.04, 0.05, 4],
      [0.605, 0.557, 0.13, 0.09, 0.093, 5],
      [0.843, 0.747, 0.205, 0.12, 0.144, 5],
    );
  else
    blocks.push(
      [0.11, 0.895, 0.107, 0.081, 0.173, 5],
      [0.209, 0.842, 0.084, 0.05, 0.147, 5],
      [0.307, 0.762, 0.064, 0.05, 0.143, 5],
      [0.66, 0.85, 0.097, 0.068, 0.193, 5],
      [0.76, 0.824, 0.089, 0.067, 0.18, 5],
      [0.943, 0.969, 0.085, 0.069, 0.217, 5],
    );
  return { blocks: blocks.sort((a, b) => a[1] - b[1]), bank, road, horizon };
}

export function construction(
  ctx: CanvasRenderingContext2D,
  photo: HTMLImageElement,
  tall: boolean,
  night: boolean,
) {
  const { blocks, bank, road, horizon } = survey(tall);
  const w = ctx.canvas.width,
    h = ctx.canvas.height;
  // Build a line register once from the aligned waterfront, to keep its
  // secondary contours in the clay model as well as in the finished shot.
  const drawing = document.createElement("canvas");
  drawing.width = w;
  drawing.height = h;
  const pen = drawing.getContext("2d")!;
  pen.drawImage(photo, 0, 0, w, h);
  const limestone = document.createElement("canvas");
  limestone.width = w;
  limestone.height = h;
  const study = limestone.getContext("2d")!;
  study.drawImage(photo, 0, 0, w, h);
  const values = study.getImageData(0, 0, w, h),
    gray = values.data;
  for (let i = 0; i < gray.length; i += 4) {
    const light = (gray[i] * 0.26 + gray[i + 1] * 0.66 + gray[i + 2] * 0.08) / 255;
    const tone = (night ? Math.sqrt(light) : light) * 152;
    gray[i] = tone + 93;
    gray[i + 1] = tone + 99;
    gray[i + 2] = tone + 104;
  }
  study.putImageData(values, 0, 0);
  const film = pen.getImageData(0, 0, w, h),
    pixels = film.data;
  for (let i = 0; i < pixels.length; i += 4) {
    const edge =
      Math.abs(pixels[i + 1] - pixels[i + 5]) + Math.abs(pixels[i + 1] - pixels[i + 1 + w * 4]);
    pixels[i] = 206;
    pixels[i + 1] = 230;
    pixels[i + 2] = 245;
    pixels[i + 3] = Math.min(180, Math.max(0, edge - 23) * 1.7);
  }
  pen.putImageData(film, 0, 0);

  function path(points: Point[], fill?: string, close = true) {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x * w, y * h);
    if (close) ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.stroke();
  }
  function line(x: number, y: number, u: number, v: number) {
    ctx.beginPath();
    ctx.moveTo(x * w, y * h);
    ctx.lineTo(u * w, v * h);
    ctx.stroke();
  }
  const tone = (t: number, a: number[], b: number[]) =>
    "rgb(" + a.map((x, i) => Math.round(lerp(x, b[i], t))).join(",") + ")";
  const coast = new Path2D();
  bank.forEach(([x, y]) => coast.lineTo(x * w, y * h));
  coast.lineTo(1.1 * w, 1.16 * h);
  coast.lineTo(1.1 * w, horizon * h);
  coast.closePath();
  const wire = new Path2D();
  for (let n = -40; n < 60; n++) {
    wire.moveTo((0.37 + n * 0.016) * w, horizon * h);
    wire.lineTo((0.37 + n * 0.109) * w, h * 1.1);
    const v = horizon + (n / 50) ** 2;
    wire.moveTo(0, v * h);
    wire.lineTo(w, v * h);
  }
  function draw(t: number) {
    const clay = ramp(t, 1.22, 2.9),
      detail = ramp(t, 2.74, 4.2);
    const glide = 1 - (1 - Math.min(1, t / 8.5)) ** 2;
    const scale = 1 + 0.076 * glide + 0.04 * ramp(t, 7.7, 9.3);
    ctx.save();
    // Coast on the right, continuing towards the portfolio promenade.
    ctx.translate(w * (0.5 + scale * 0.5), h * (1 - scale) * 0.48);
    ctx.scale(-scale, scale);
    if (t < 4.48) {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, tone(clay, [6, 18, 35], [116, 153, 190]));
      sky.addColorStop(horizon, tone(clay, [38, 63, 86], [219, 231, 240]));
      sky.addColorStop(0.24 + (tall ? 0.05 : 0), tone(clay, [12, 34, 53], [113, 147, 170]));
      sky.addColorStop(1, tone(clay, [4, 17, 33], [68, 96, 130]));
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = tone(clay, [20, 41, 60], [187, 192, 197]);
      ctx.fill(coast);
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = "rgba(208,229,242,.23)";
      ctx.stroke(wire);
      ctx.lineWidth = 1;
      ctx.strokeStyle = "#e5f3ffae";
      ctx.stroke(coast);
      for (const offset of [-1, 0, 1]) {
        ctx.lineWidth = offset ? 0.8 : Math.max(2, w * 0.003);
        ctx.strokeStyle = offset ? "#d5e5f0af" : tone(clay, [32, 56, 73], [148, 156, 160]);
        path(
          road.map(([x, y]) => [x + offset * 0.034 * y, y]),
          undefined,
          false,
        );
      }
      const fountain = tall ? 0.08 : 0.145;
      for (let n = -5; n <= 5; n++) {
        ctx.beginPath();
        ctx.moveTo((fountain + 0.0015 * n) * w, h * (horizon + 0.017));
        ctx.quadraticCurveTo(
          fountain * w,
          h * (horizon - (tall ? 0.042 : 0.084)),
          (fountain + n * 0.002) * w,
          (horizon + 0.013) * h,
        );
        ctx.stroke();
      }
      if (t < 4.18) {
        ctx.globalAlpha = 0.68 * (1 - detail);
        ctx.drawImage(drawing, 0, 0);
        ctx.globalAlpha = 1;
      }
      const left = tone(clay, [14, 34, 54], [164, 171, 178]);
      const right = tone(clay, [23, 43, 64], [222, 222, 216]);
      const roof = tone(clay, [32, 54, 75], [250, 248, 241]);
      const edge = tone(clay, [189, 214, 231], [107, 120, 135]);
      const glass = tone(clay, [139, 174, 205], [92, 111, 126]);
      const phase = ramp(t, 1.01, 1.63);
      ctx.lineJoin = "round";
      for (const [x, y, width, depth, height, floors] of blocks) {
        const delay = (y - horizon) * 0.48 + 0.17 * (1 + Math.sin(x * 23));
        const up = ramp(t, 1.05 + delay, 2.53 + delay);
        const f = ramp(t, 2.3 + delay, 3.6 + delay);
        const z = height * (0.045 + 0.955 * up);
        const u = width * 0.63,
          v = depth * 0.71,
          pitch = (y - horizon) * (tall ? 0.25 : 0.63);
        const ax = x - u,
          ay = y - u * pitch * 0.54,
          bx = x + v,
          by = y - v * pitch;
        ctx.lineWidth = Math.max(0.38, Math.min(0.97, w * width * 0.025));
        ctx.strokeStyle = edge;
        // Vertical extrusion, both side planes and an inset roof parapet.
        function mass(rise: number, solid: boolean) {
          path(
            [
              [ax, ay],
              [x, y],
              [x, y - rise],
              [ax, ay - rise],
            ],
            solid ? left : undefined,
          );
          path(
            [
              [x, y],
              [bx, by],
              [bx, by - rise],
              [x, y - rise],
            ],
            solid ? right : undefined,
          );
          path(
            [
              [x, y - rise],
              [bx, by - rise],
              [bx - u, by + ay - y - rise],
              [ax, ay - rise],
            ],
            solid ? roof : undefined,
          );
        }
        if (phase < 1) {
          ctx.globalAlpha = (1 - phase) * 0.72;
          mass(height, false);
        }
        if (phase > 0) {
          ctx.globalAlpha = phase;
          mass(z, true);
        }
        if (width * w < 8) continue;
        const wireStrength = 1 - ramp(t, 1.02 + delay, 1.65 + delay);
        ctx.globalAlpha = Math.max(wireStrength * 0.6, f * 0.7);
        const dz = lerp(z, height, wireStrength) / floors;
        ctx.strokeStyle = glass;
        // Affine coordinates on the two facades keep floors, projecting
        // wooden bays and louvres attached as the block rises.
        for (const [dx, dy] of [
          [-u, ay - y],
          [v, by - y],
        ]) {
          ctx.save();
          ctx.transform(dx * w, dy * h, 0, 1, x * w, y * h);
          ctx.lineWidth = 0.55;
          ctx.fillStyle = glass;
          for (let j = 0; j < floors; j++) {
            const reveal = smooth(f * 2 - j / floors);
            const bottom = -j * dz * h;
            ctx.fillRect(0, bottom, 0.995, 0.68);
            if (!reveal || width * w < 16) continue;
            const cols = Math.min(7, Math.ceil((Math.abs(dx) * w) / 10));
            for (let k = 0; k < cols; k++) {
              const lattice = (k + j * 2) % 3 === 0 && floors <= 6;
              const l = (k + 0.14) / cols,
                span = (lattice ? 0.86 : 0.63) / cols;
              const hh = dz * h * reveal;
              ctx.fillStyle = lattice ? left : glass;
              ctx.fillRect(l, bottom - hh * 0.87, span, hh * 0.65);
              if (lattice && hh > 6) {
                ctx.fillStyle = glass;
                ctx.fillRect(l - 0.04, bottom - hh * 0.92, span + 0.08, 1.7);
                ctx.fillRect(l, bottom - hh * 0.31, span, 1);
                ctx.fillRect(l + span * 0.48, bottom - hh * 0.84, span * 0.09, hh * 0.6);
              }
            }
          }
          ctx.restore();
        }
        ctx.globalAlpha = 1;
        if (f > 0 && width * w > 29) {
          ctx.globalAlpha = f;
          line(ax, ay - z - 0.003, x, y - z - 0.003);
          line(x, y - z - 0.003, bx, by - z - 0.003);
          ctx.globalAlpha = 1;
        }
      }
      ctx.globalAlpha = 1;
    }
    if (t > 3.35 && t < 6.25) {
      ctx.globalAlpha = ramp(t, 3.35, 4.48);
      ctx.drawImage(limestone, 0, 0);
      ctx.globalAlpha = 1;
    }
    // A raking light reveals the photographic material pass along the same
    // survey. The model remains live up to the moving edge of the reveal.
    if (t >= 4.05) {
      const end = ramp(t, 4.05, 6.25);
      if (end < 1) {
        const cut = (end * 1.65 - 0.32) * h;
        const mask = ctx.createLinearGradient(0, cut, 0.035 * w, cut + h * 0.22);
        mask.addColorStop(0, "#000");
        mask.addColorStop(1, "transparent");
        // Reuse the line register's canvas when construction is complete.
        if (t > 4.18) {
          pen.globalCompositeOperation = "copy";
          pen.drawImage(photo, 0, 0, w, h);
          pen.globalCompositeOperation = "destination-in";
          pen.fillStyle = mask;
          pen.fillRect(0, 0, w, h);
          ctx.drawImage(drawing, 0, 0);
        }
      } else ctx.drawImage(photo, 0, 0, w, h);
      if (end > 0.82) {
        ctx.globalAlpha = (end - 0.82) * 0.9;
        ctx.strokeStyle = night ? "#ffdaa9" : "#fff";
        ctx.lineWidth = 1;
        for (let n = 0; n < 65; n++) {
          const y = (tall ? 0.67 : 0.303) + (n % 11) * 0.0045;
          const x = 0.02 + 0.015 * (n % 7) + 0.004 * Math.sin(2 * t + n * 8);
          line(x, y, x + 0.002 + Math.sin(t + n) * 0.002, y);
        }
      }
    }
    ctx.restore();
  }
  return draw;
}
