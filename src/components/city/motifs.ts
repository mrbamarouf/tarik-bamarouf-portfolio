// One profile per commission. Each aperture follows a physical detail in its scene.
export const motifs = {
  grill: ["inset(0 0 100% 0)", "translateY(-18%)", 670],
  ribbon: ["inset(42% 0 42% 0 round 50%)", "rotate(-14deg)", 830],
  diamond: ["polygon(50% 27%,71% 50%,50% 73%,29% 50%)", "rotate(28deg)", 880],
  pleat: ["inset(0 50% 0 50%)", "scaleX(.28)", 980],
  paint: ["inset(0 85% 0 0)", "translateX(38%)", 650],
  fold: ["inset(0 0 0 82%)", "perspective(450px) rotateY(67deg)", 720],
  print: ["inset(25% 25% 25% 25%)", "rotate(-8deg) scale(.7)", 620],
  fizz: ["circle(5% at 24% 50%)", "rotate(-9deg)", 970],
  flight: ["ellipse(9% 15% at 68% 37%)", "translate(32%,-44%) rotate(-12deg)", 950],
  spring: ["ellipse(26% 7% at 50% 87%)", "translateY(38%) scale(1.18)", 840],
  petal: ["circle(0% at 77% 68%)", "rotate(12deg) scale(.55)", 1080],
  deck: ["inset(0 0 94% 0 round 15%)", "perspective(400px) rotateX(82deg)", 560],
  beam: ["polygon(47% 0%,53% 0%,59% 100%,41% 100%)", "scale(1.32)", 720],
  rise: ["polygon(0 95%,100% 62%,100% 100%,0 100%)", "translateY(-50%)", 860],
  connect: ["inset(48% 28% 48% 28%)", "translateX(-20%) scale(.55)", 625],
  column: ["inset(0 48% 0 48%)", "scaleY(1.22)", 920],
  portal: ["inset(18% 42% 0 42% round 40% 40% 0 0)", "translateZ(0) scale(1.6)", 820],
  signal: ["inset(50% 0 50% 0)", "translateX(19%)", 540],
  split: ["polygon(50% 0,55% 0,50% 100%,45% 100%)", "skew(-10deg)", 675],
  book: ["inset(0 100% 0 0)", "perspective(400px) rotateY(-52deg)", 910],
  pulse: ["circle(2% at 53% 46%)", "scale(1.44)", 600],
  network: ["ellipse(1% 1% at 30% 26%)", "translate(-24%,20%)", 735],
} as const;
export function expand(path: string) {
  if (path.startsWith("ellipse")) return "ellipse(152% 152% at 50% 50%)";
  if (path.startsWith("circle")) return "circle(155% at 50% 50%)";
  if (path.startsWith("polygon")) return "polygon(0 0,100% 0,100% 100%,0 100%)";
  return "inset(0 0 0 0 round 0%)";
}
