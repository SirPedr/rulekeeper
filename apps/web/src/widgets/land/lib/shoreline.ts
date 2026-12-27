/** A shoreline that bends towards each `reach` without a kink (a uniform B-spline), in a 100 by 100 box. */
export function shoreline(reach: readonly number[], along: "x" | "y"): string {
  const step = 100 / (reach.length - 1);
  const at = (i: number) => reach[Math.max(0, Math.min(reach.length - 1, i))]!;
  const point = (position: number, distance: number) =>
    (along === "y" ? [distance, position] : [position, distance]).map((n) => n.toFixed(2)).join(" ");
  const bend = (i: number) => point(i * step, (at(i - 1) + 4 * at(i) + at(i + 1)) / 6);

  let path = `M${point(0, 0)}L${bend(0)}`;
  for (let i = 0; i < reach.length - 1; i++) {
    const start = point((i + 1 / 3) * step, (2 * at(i) + at(i + 1)) / 3);
    const end = point((i + 2 / 3) * step, (at(i) + 2 * at(i + 1)) / 3);
    path += `C${start} ${end} ${bend(i + 1)}`;
  }
  return `${path}L${point(100, 0)}Z`;
}
