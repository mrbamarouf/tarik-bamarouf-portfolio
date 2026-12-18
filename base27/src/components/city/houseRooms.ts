import { entries, houseRooms, landing, type HouseRoom, roomLabels } from "./houseRoute";
import type { Kit } from "./houseKit";
import type { Craft } from "./houseCraft";
const pi = Math.PI;
export function furnish(k: Kit, f: Craft) {
  const { box, local, beam, orb, rnd, cylinder, tile, disc, shade, pad, canvas } = k,
    { lamp, sconce, plant, bay } = f;
  // Woven border and eightfold medallions at the scale of the actual rug.
  canvas("rug", 1024, 768, (c) => {
    c.fillStyle = "#832f20";
    c.fillRect(0, 0, 1024, 768);
    for (let j = 1; j < 13; j++) {
      c.lineWidth = j === 6 ? 32 : 3;
      c.strokeStyle = ["#e3b879", "#4c231c", "#342e30", "#a37642"][j % 4];
      c.strokeRect(j * 7, j * 7, 1024 - j * 14, 768 - j * 14);
    }
    function flower(x: number, y: number, r: number) {
      c.save();
      c.translate(x, y);
      for (let j = 0; j < 4; j++) {
        c.beginPath();
        for (let i = 0; i < 32; i++) {
          const d = r * (1 - 0.24 * j) * (i % 2 ? 0.67 : 1);
          c.lineTo(d * Math.cos((i * pi) / 16), d * Math.sin((i * pi) / 16));
        }
        c.closePath();
        c.fillStyle = ["#e3b879", "#68412a", "#282833", "#a04d34"][j];
        c.fill();
      }
      c.restore();
    }
    for (let i = 0; i < 21; i++)
      for (let j = 0; j < 15; j++)
        flower(44 + i * 46.8, 44 + j * 48.57, i * j === 0 || i === 20 || j === 14 ? 18 : 12);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 3; j++) flower(180 + i * 166, 192 + 192 * j, 69);
    flower(512, 384, 225);
    for (let i = 0; i < 32; i++)
      for (let j = 0; j < 22; j++) {
        c.save();
        c.translate(86 + 27.5 * i, 87 + 28.2 * j);
        c.rotate(Math.PI / 4);
        c.strokeStyle = (i + j) % 2 ? "#e5c29675" : "#1b192299";
        c.lineWidth = 1.4;
        c.strokeRect(-8, -8, 16, 16);
        c.strokeRect(-5, -5, 10, 10);
        c.restore();
      }
    for (let i = 0; i < 768; i += 2) {
      c.fillStyle = "#30150d30";
      c.fillRect(0, i, 1024, 1);
    }
    for (let i = 0; i < 19000; i++) {
      c.fillStyle = i % 2 ? "#ffdaa526" : "#2f110c22";
      c.fillRect(rnd() * 1024, rnd() * 768, 1 + rnd() * 4, 1.5);
    }
  });
  canvas("plan", 768, 512, (c) => {
    c.fillStyle = "#ffe9bc";
    c.fillRect(0, 0, 768, 512);
    for (let i = 0; i < 26; i++) {
      c.strokeStyle = i % 3 ? "#5c5447" : "#986e35";
      c.strokeRect(
        50 + Math.round(rnd() * 10) * 44,
        36 + Math.round(rnd() * 7) * 38,
        44 * (1 + Math.floor(rnd() * 5)),
        38 * (1 + Math.floor(rnd() * 4)),
      );
    }
    c.strokeRect(20, 20, 728, 472);
  });
  canvas(
    "monitor",
    512,
    320,
    (c) => {
      c.fillStyle = "#1c1c21";
      c.fillRect(0, 0, 512, 320);
      for (let i = 0; i < 24; i++) {
        c.fillStyle = i % 4 ? "#696974" : "#ded7cb";
        c.fillRect(11, i * 12 + 15, 25 + (i % 5) * 8, 4);
      }
      c.fillStyle = "#e4dfcd";
      c.fillRect(92, 34, 330, 251);
      c.fillStyle = "#926146";
      c.fillRect(222, 65, 172, 181);
      c.fillStyle = "#302c29";
      c.font = "32px Georgia";
      c.fillText("Portfolio", 110, 111);
      c.fillText("26", 110, 147);
      for (let i = 0; i < 4; i++) {
        c.fillStyle = ["#ffdf92", "#a4743b", "#937464", "#4b6459"][i];
        c.fillRect(454, 42 + i * 48, 32, 32);
      }
    },
    0.54,
  );
  function sofa(x: number, z: number, width: number, a: number, leather = false) {
    const mat = leather ? "leather" : "velvet",
      col = leather ? 0xdab6a5 : 0xe3bd8b;
    local(x, 0, z, a, () => {
      shade(0, 0.032, 0, width * 1.42, 1.83);
      for (const sign of [-1, 1]) shade(sign * width * 0.33, 0.026, 0.21, width * 0.951, 1.44);
      box(0, 0.352, 0.458, width - 0.16, 0.012, 0.025, "gold");
      for (const u of [-1, 1])
        for (const v of [-1, 1])
          cylinder(u * (width / 2 - 0.175), 0.115, v * 0.342, 0.067, 0.197, "wood", 0.78);
      tile(0, 0.221, 0.483, width - 0.183, 0.132, "relief");
      for (const d of [-1, 1]) box(d * width * 0.39, 0.147, 0, 0.149, 0.22, 0.78, "wood");
      box(0, 0.215, 0, width, 0.176, 0.95, "wood");
      box(0, 0.27, 0.478, width, 0.027, 0.036, "gold");
      pad(0, 0.663, -0.354, width, 0.899, 0.29, mat, col);
      const n = Math.max(1, Math.round(width / 0.862));
      for (let j = 0; j < n; j++) {
        const dx = ((j - (n - 1) / 2) * (width - 0.32)) / n;
        pad(dx, 0.412, 0.075, (width - 0.34) / n, 0.237, 0.822, mat, col);
        if (!leather)
          local(
            dx,
            0.802,
            -0.108,
            0,
            () => {
              pad(0, 0, 0, 0.593, 0.551, 0.19, "velvet", 0x78251a);
              tile(0, 0, 0.098, 0.521, 0.477, "rug");
            },
            -0.21,
            j % 2 ? 0.089 : -0.065,
          );
        else
          for (const xx of [-0.19, 0, 0.19])
            for (const yy of [0.69, 0.89]) orb(dx + xx, yy, -0.203, 0.025, 0.025, 0.019, "bronze");
      }
      for (const d of [-1, 1]) {
        pad(d * (width / 2 - 0.09), 0.555, 0.028, 0.245, 0.56, 0.918, mat, col);
        cylinder(d * (width / 2 - 0.09), 0.529, 0.48, 0.041, 0.428, "wood");
      }
    });
  }
  function lampTable(x: number, z: number) {
    shade(x, 0, z, 1.1, 1.03);
    cylinder(x, 0.354, z, 0.157, 0.62, "wood", 0.73);
    cylinder(x, 0.038, z, 0.274, 0.076, "wood", 0.81);
    cylinder(x, 0.096, z, 0.188, 0.044, "gold");
    cylinder(x, 0.676, z, 0.42, 0.084, "wood");
    orb(x, 0.863, z, 0.122, 0.173, 0.121, "bronze");
    orb(x, 0.906, z, 0.131, 0.147, 0.131, "gold");
    cylinder(x, 1.078, z, 0.023, 0.49, "gold");
    cylinder(x, 1.308, z, 0.31, 0.37, "bulb", 0.54);
    cylinder(x, 1.123, z, 0.317, 0.021, "bronze");
    cylinder(x, 1.493, z, 0.173, 0.019, "bronze");
    for (let j = 0; j < 14; j++) {
      const a = (pi * j) / 7;
      beam(
        [x + 0.31 * Math.cos(a), 1.12, z + 0.31 * Math.sin(a)],
        [x + 0.17 * Math.cos(a), 1.49, z + 0.17 * Math.sin(a)],
        0.004,
        "gold",
      );
    }
    tile(x, 1.308, z + 0.314, 1.42, 1.42, "halo");
  }
  function casework(x: number, z: number, a: number, books: boolean) {
    local(x, 0, z, a, () => {
      box(0, 1.902, -0.086, 2.02, 3.8, 0.159, "wood", 0x654e45);
      for (const dx of [-1, 0, 1]) box(dx, 1.889, 0.143, 0.085, 3.78, 0.425, "wood");
      for (let j = 0; j <= 7; j++) {
        const y = 0.653 + j * 0.428;
        box(0, y, 0.142, 2.073, 0.054, 0.45, "wood");
        if (j === 7) break;
        if (books || j % 3 === 0) {
          for (let n = 0; n < 2; n++)
            for (let i = 0; i < 12; i++) {
              const u = n - 0.914 + i * 0.074,
                h = 0.192 + rnd() * 0.175;
              box(
                u,
                y + h / 2 + 0.027,
                0.162,
                0.067,
                h,
                0.245,
                [0x372322, 0x753323, 0x143332, 0x977448, 0x551d13][Math.floor(rnd() * 5)],
              );
              box(u, y + h - 0.044, 0.286, 0.064, 0.012, 0.008, "gold");
            }
        } else
          for (const d of [-0.5, 0.5]) {
            orb(d, y + 0.161, 0.133, 0.118, 0.143, 0.12, j % 2 ? "bronze" : 0xe7cea8);
            cylinder(d, y + 0.283, 0.133, 0.056, 0.102, "gold");
          }
      }
      for (const u of [-0.52, 0.52]) tile(u, 0.337, 0.361, 0.98, 0.646, "door");
      box(0, 3.786, 0.08, 2.19, 0.184, 0.69, "wood");
    });
  }
  function desk(z: number) {
    shade(0, 0.033, z, 4.26, 2.29);
    for (const x of [-1.404, 1.404])
      for (const v of [-0.52, 0.52]) {
        cylinder(x, 0.425, z + v, 0.077, 0.809, "wood", 1.28);
        cylinder(x, 0.172, z + v, 0.086, 0.034, "gold");
      }
    box(0, 0.766, z, 3.19, 0.145, 1.21, "wood");
    box(0, 0.863, z, 3.38, 0.079, 1.414, "wood");
    box(0, 0.817, z, 3.23, 0.019, 1.264, "gold");
  }
  function coffee(z: number) {
    box(0, 0.382, z + 0.491, 1.83, 0.18, 0.089, "wood");
    tile(0, 0.382, z + 0.537, 1.81, 0.172, "relief");
    shade(0, 0.034, z, 3.41, 1.74);
    for (const u of [-1, 1])
      for (const v of [-1, 1]) {
        const x = u * 0.859,
          p = z + v * 0.391;
        cylinder(x, 0.226, p, 0.072, 0.408, "wood", 1.3);
        for (const y of [0.068, 0.191, 0.317]) cylinder(x, y, p, 0.093, 0.022, "gold");
        shade(x, 0.023, p, 0.49, 0.46);
      }
    pad(0, 0.444, z, 2.108, 0.173, 1.091, "wood");
    box(0, 0.543, z, 1.96, 0.033, 0.955, "marble");
    cylinder(0.19, 0.581, z, 0.37, 0.049, "gold", 1, 40);
    shade(0.19, 0.561, z, 0.996, 0.905);
    cylinder(0.204, 0.838, z, 0.1, 0.419, "bronze", 0.5);
    orb(0.204, 0.765, z, 0.124, 0.163, 0.124, "gold");
    beam([0.212, 0.786, z], [0.399, 1.061, z], 0.047, "gold", 0.22);
    for (const u of [-0.1, 0.062, 0.239])
      cylinder(u, 0.681, z + 0.19, 0.051, 0.132, 0xffead1, 1.23);
  }
  function room(id: HouseRoom) {
    const about = id === "about",
      office = id === "services",
      process = id === "process",
      study = office || process;
    const back = -7.76;
    box(0, -0.107, -3.87, 5.94, 0.219, 7.92, study ? "wood" : "marble");
    box(0, 2.39, back, 6.04, 4.86, 0.25, about ? "wood" : "cream");
    for (let i = -4; i <= 4; i++) box(i * 0.616, 4.617, -3.87, 0.14, 0.221, 7.81, "wood");
    for (const y of [4.23, 4.43]) {
      box(0, y, back + 0.261, 5.81, 0.163, 0.33, "wood");
      box(0, y - 0.09, back + 0.396, 5.81, 0.022, 0.061, "bronze");
    }
    box(0, 4.83, -3.87, 6.22, 0.21, 8, "plaster");
    for (const s of [-1, 1]) {
      box(s * 2.952, 2.389, -3.87, 0.162, 4.84, 7.84, about ? "wood" : "cream");
      for (const y of [0.153, 1.014, 3.98, 4.41])
        box(s * 2.816, y, -3.87, 0.165, 0.182, 7.83, "wood");
      for (const z of [-1.11, -3.61, -6.34])
        local(s * 2.87, 0, z, (-s * pi) / 2, () => {
          if (z === -1.11) {
            sconce(0, 2.32, 0.01);
            tile(0, 0.52, 0.126, 1.88, 0.843, "door");
          } else if (!about) bay(0, 1.16, 0, 1.803, 2.55);
        });
      if (about || office) casework(s * 2.84, -4.24, (-s * pi) / 2, about);
      if (about) casework(s * 2.84, -6.48, (-s * pi) / 2, true);
      if (process)
        for (const j of [-2.152, -4.929]) {
          local(s * 2.797, 0, j, (-s * pi) / 2, () => {
            box(0, 2.35, 0.193, 1.35, 1.641, 0.283, "wood");
            tile(0, 2.35, 0.337, 1.26, 1.55, "plan");
          });
        }
      if (!study) lampTable(s * 2.114, -6.39);
      else casework(s * 1.769, -7.576, 0, false);
      plant(s * 2.22, 0, -2.76, 1.58, true);
      sconce(s * 1.316, 2.44, -7.55);
    }
    for (let i = 0; i < 6; i++) box(0, 4.643, -0.45 - 1.26 * i, 5.92, 0.221, 0.185, "wood");
    for (const z of [-1.9, -4.73, -7.29]) {
      box(0, 4.596, z, 5.32, 0.037, 0.039, "bulb");
      tile(0, 4.55, z, 3.7, 0.476, "halo");
    }
    bay(0, 0.64, -7.59, 1.91, 3.31);
    cylinder(0, 3.995, -4.92, 0.021, 1.23, "gold");
    if (study) {
      cylinder(0, 3.26, -4.92, 0.524, 0.325, "bronze", 0.26);
      cylinder(0, 3.084, -4.92, 0.483, 0.036, "bulb");
      tile(0, 3.1, -4.392, 1.52, 0.822, "halo");
      sofa(0, -5.85, 1.24, 0, true);
      desk(-4.75);
      disc(0, 0.021, -4.327, 4.216, 3.437, "rug", office ? 0xa5cfc5 : 0xe6b999);
      if (office) {
        box(0, 0.44, -4.259, 2.67, 0.798, 0.119, "wood");
        for (let i = -1; i <= 1; i++) tile(i * 0.855, 0.44, -4.192, 0.802, 0.679, "relief");
        box(0, 0.866, -4.75, 3.44, 0.085, 1.45, "marble");
      } else {
        for (const d of [-1, 1])
          for (let i = 0; i < 3; i++) {
            box(1.067 * d, 0.169 + i * 0.224, -4.774, 0.621, 0.206, 1.25, "wood");
            box(1.067 * d, 0.169 + i * 0.224, -4.137, 0.152, 0.024, 0.051, "gold");
          }
      }
      if (office) {
        for (const [x, w] of [
          [-0.398, 1.36],
          [0.785, 0.818],
        ]) {
          box(x, 0.918, -4.97, 0.395, 0.032, 0.274, "bronze");
          box(x, 1.134, -4.969, 0.072, 0.45, 0.067, "bronze");
          box(x, 1.59, -4.951, w, 0.836, 0.079, 0x19191a);
          tile(x, 1.591, -4.906, w - 0.056, 0.753, "monitor");
        }
        box(-0.4, 0.937, -4.34, 0.799, 0.045, 0.268, 0x342922);
        for (let n = 0; n < 6; n++)
          box(
            0.471 + 0.123 * n,
            0.926,
            -4.31,
            0.113,
            0.036,
            0.293,
            [0x187575, 0x992321, 0xc98546, 0x4d6967, 0xe3ca8f, 0x8e6654][n],
          );
        plant(-1.38, 0.902, -4.75, 0.524, true);
      } else {
        local(
          -0.71,
          1.086,
          -4.7,
          0,
          () => {
            box(0, 0, 0, 1.44, 0.056, 1.08, "wood");
            disc(0, 0.036, 0, 1.358, 0.902, "plan");
          },
          0.342,
        );
        box(0.805, 0.934, -4.681, 1.366, 0.054, 1.122, "marble");
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 2; j++) {
            const x = 0.462 + i * 0.36,
              z = -4.829 + j * 0.38,
              h = i === 1 ? 0.66 : 0.461;
            box(x, 0.952 + h / 2, z, 0.307, h, 0.33, 0xe2cea5);
            box(x, 0.964 + h, z, 0.343, 0.028, 0.36, 0xffeac5);
            for (const d of [-1, 1]) {
              box(x + 0.074 * d, 0.826 + h, z + 0.168, 0.063, 0.123, 0.009, 0x664734);
              box(x + 0.074 * d, 0.997 + h, z + 0.168, 0.075, 0.086, 0.039, "wood");
            }
            box(x, 1.051, z + 0.171, 0.082, 0.185, 0.021, "wood");
          }
        for (const x of [-1.67, 1.67]) {
          box(x, 2.39, -7.105, 1.51, 1.19, 0.203, "wood");
          tile(x, 2.39, -6.996, 1.41, 1.09, "plan");
        }
      }
    } else {
      disc(0, 0.022, -4.849, 4.76, 3.973, "rug");
      sofa(0, -6.294, 3.44, 0, about);
      coffee(-4.81);
      if (about) {
        cylinder(0.664, 0.622, -4.77, 0.174, 0.12, "wood");
        cylinder(0.664, 0.72, -4.77, 0.034, 0.31, "gold");
        orb(0.664, 1.026, -4.77, 0.255, 0.255, 0.255, "bronze");
        for (const s of [-1, 1])
          local(
            -0.447 + 0.154 * s,
            0.609,
            -4.715,
            0,
            () => {
              box(0, 0, 0, 0.329, 0.073, 0.428, 0xe6cda5);
              disc(0, 0.041, 0, 0.312, 0.409, "plan");
            },
            0,
            0.144 * s,
          );
      } else {
        plant(-0.366, 0.577, -4.77, 0.656, true, 0xd7243a);
      }
      for (const s of [-1, 1]) sofa(s * 1.774, -4.53, about ? 1.12 : 2.49, -s * 1.316, about);
      lamp(0, 2.94, -4.92, 0.532);
      if (!about)
        for (const d of [-1, 1]) {
          lampTable(d * 2.184, -3.047);
          bay(d * 1.95, 0.667, -7.59, 1.113, 3.064);
        }
    }
  }
  for (const id of houseRooms) {
    const { x, z, yaw } = entries[id];
    local(x, landing, z, -yaw, () => room(id));
  }
}
export function atrium(k: Kit, f: Craft) {
  const { box, local, arch, beam, orb, cylinder, disc, tile, shade, caption } = k;
  const { sconce, bay, lamp, plant } = f;
  local(0, landing, 0, 0, () => {
    box(0, -0.139, -28.44, 12.2, 0.278, 13.82, "marble");
    for (const s of [-1, 1])
      for (const d of [0, 0.14]) {
        box(s * (4.65 - d), 0.004, -28.9, d ? 0.024 : 0.085, 0.006, 10.92, "bronze");
        box(0, 0.004, -28.9 + s * (5.46 - d), 9.34, 0.006, d ? 0.024 : 0.085, "bronze");
      }
    for (const s of [-1, 1]) {
      local(s * 5.9, 0, -28.45, (-s * pi) / 2, () => {
        const x = -s * 1.9;
        arch(x, 0, -0.18, 3.6, 2.446, 1.388, 0.36, "cream", 2.94, "wall");
        box(s * 4.78, 2.157, 0, 3.84, 4.314, 0.34, "cream");
        box(0, 6.587, 0, 13.89, 4.547, 0.34, "cream");
        for (let j = -2; j <= 2; j++) bay(2.517 * j, 4.883, 0.2, 1.891, 3.256);
        for (let j = -1; j <= 1; j++) sconce(j * 3.23, 4.547, 0.19);
      });
      const x = s * 2.95;
      arch(x, 0, -35.38, 3.6, 2.446, 1.388, 0.36, "cream", 1.15, "wall");
      box(x, 6.578, -35.2, 5.9, 4.528, 0.36, "cream");
      for (const d of [-1, 1]) bay(x + d * 1.363, 4.842, -35, 2.011, 3.334);
      plant(s * 4.85, 0, -33.92, 1.749, true);
      plant(s * 0.713, 0, -34.14, 1.259, true);
      beam([0, 6.826, -29.99], [s * 1.225, 8.626, -29.99], 0.024, "bronze");
    }
    for (const id of houseRooms) {
      const e = entries[id];
      local(e.x, 0, e.z, -e.yaw, () => {
        for (let j = 0; j < 3; j++)
          arch(
            0,
            0,
            0.195 + j * 0.043,
            3.603 + j * 0.178,
            2.446,
            1.388 + j * 0.089,
            0.051,
            j === 1 ? "stone" : "cream",
            0.089,
          );
        for (const d of [-1, 1]) sconce(d * 2.265, 2.665, 0.203);
        const d = e.x < 0 ? 1 : -1;
        caption(id, d * 2.351, 1.862, 0.321, 0.881, 0.577, ...roomLabels[id]);
      });
    }
    for (let j = -5; j <= 5; j++) tile(j * 1.006, 4.453, -34.783, 1.012, 0.301, "relief");
    for (let j = -22; j <= 22; j++) {
      const x = j * 0.25;
      local(x, 4.467, -34.81, 0, () => box(0, 0, 0, 0.151, 0.151, 0.025, "bronze"), 0, pi / 4);
      box(x, 8.332, -34.81, 0.104, 0.175, 0.235, "wood");
    }
    for (const y of [4.36, 8.535]) {
      box(0, y, -34.96, 11.89, 0.19, 0.278, "stone");
      for (const s of [-1, 1]) box(s * 5.68, y, -28.44, 0.278, 0.19, 13.66, "stone");
    }
    // Flush roof frame, crossbeams and the coloured glass all meet at the same soffit.
    box(0, 8.858, -28.352, 12.16, 0.116, 14.15, "glass");
    for (let i = -3; i <= 3; i++) {
      box(1.909 * i, 8.676, -28.378, 0.129, 0.262, 13.929, "wood");
      box(0, 8.71, -28.422 + i * 2.164, 11.85, 0.178, 0.14, "wood");
    }
    for (const s of [-1, 1])
      beam([s * 5.79, 8.471, -35.1], [-s * 5.79, 8.471, -21.917], 0.105, "wood");
    cylinder(0, 7.404, -29.99, 0.046, 2.647, "bronze");
    lamp(0, 5.271, -29.99, 1.128);
    // A tiered lantern cupola, pierced brass pendants and a turned finial.
    for (const [y, r] of [
      [4.29, 0.167],
      [4.42, 0.312],
      [4.55, 0.482],
      [5.94, 0.55],
      [6.085, 0.413],
      [6.246, 0.277],
      [6.42, 0.135],
    ]) {
      cylinder(0, y, -29.99, r, 0.079, "bronze", 1, 24);
      cylinder(0, y - 0.04, -29.99, r + 0.009, 0.018, "gold", 1, 24);
    }
    for (let i = 0; i < 24; i++) {
      const a = (pi * i) / 12,
        dx = Math.cos(a),
        dz = Math.sin(a);
      for (const s of [-1, 1])
        beam(
          [dx * 0.535, 5.28 + s * 0.717, -29.99 + dz * 0.535],
          [dx * 0.112, 5.28 + s * 1.15, -29.99 + dz * 0.112],
          0.018,
          "bronze",
        );
      const l = i % 2 ? 0.13 : 0.243;
      beam(
        [dx * 0.49, 4.55, -29.99 + dz * 0.49],
        [dx * 0.49, 4.54 - l, -29.99 + dz * 0.49],
        0.007,
        "gold",
      );
      orb(dx * 0.49, 4.54 - l, -29.99 + dz * 0.49, 0.026, 0.051, 0.026, "gold");
    }
    orb(0, 4.116, -29.99, 0.084, 0.118, 0.084, "bronze");
    cylinder(0, 6.715, -29.99, 0.028, 0.863, "gold");
    for (const y of [4.61, 5.49, 5.99]) cylinder(0, y, -29.99, 0.519, 0.085, "bronze", 1, 12);
    for (let j = 0; j < 12; j++) {
      const a = (j * pi) / 6,
        dx = Math.cos(a),
        dz = Math.sin(a);
      beam(
        [dx * 0.52, 4.61, -29.99 + dz * 0.52],
        [dx * 0.52, 5.99, -29.99 + dz * 0.52],
        0.019,
        "bronze",
      );
      for (const i of [-1, 1]) {
        const m = a + (i * pi) / 12;
        for (const y of [4.75, 5.61])
          beam(
            [dx * 0.52, y, -29.99 + dz * 0.52],
            [Math.cos(m) * 0.52, y + 0.238, -29.99 + Math.sin(m) * 0.52],
            0.014,
            "gold",
          );
      }
    }
    for (let j = 0; j < 10; j++) {
      const a = (j * pi) / 5,
        x = 0.619 * Math.cos(a),
        z = -29.99 + 0.619 * Math.sin(a);
      beam([0, 6.665, -29.99], [x, 5.233, z], 0.023, "gold");
      beam([x, 4.945, z], [x * 0.71, 4.612, -29.99 + 0.71 * (z + 29.99)], 0.017, "bronze");
      lamp(x, 5.265, z, 0.263);
    }
    for (let j = 0; j < 24; j++) {
      const a = (pi * j) / 12;
      local(0, 0.012, -29.41, a, () => {
        box(0, 0, 1.072, 0.021, 0.006, 0.93, "bronze");
        local(0, 0, 1.423, pi / 4, () => box(0, 0, 0, 0.174, 0.008, 0.174, "rose"));
      });
    }
    for (let i = 0; i < 96; i++) {
      const a = i * 2.4;
      disc(
        Math.sin(a) * 4.6,
        0.015,
        -29.11 + Math.cos(i * 2.13) * 4.65,
        1.088,
        0.78,
        "halo",
        [0x5d80ff, 0xff829c, 0x29e9dd, 0xef8821][i % 4],
      );
    }
  });
}
