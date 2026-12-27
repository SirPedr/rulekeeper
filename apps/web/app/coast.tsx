import { useEffect, useRef } from "react";

/** A shoreline that bends towards each `reach` without a kink (a uniform B-spline), in a 100 by 100 box. */
function shoreline(reach: readonly number[], along: "x" | "y"): string {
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

/** The active game's land. The coast redraws when the game changes and moves like a tide while `searching`. */
export function Coast({ reach, searching }: { reach: readonly number[]; searching: boolean }) {
  const side = useRef<SVGPathElement>(null);
  const top = useRef<SVGPathElement>(null);
  const current = useRef([...reach]);
  const tide = useRef(0);

  useEffect(() => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const elapsed = Math.min(now - last, 50);
      last = now;
      const ease = still ? 1 : 1 - Math.exp(-elapsed / 110);
      const swell = searching && !still ? 1 : 0;
      tide.current += (swell - tide.current) * (still ? 1 : 1 - Math.exp(-elapsed / 260));

      let moving = swell > 0 || tide.current > 0.01;
      current.current = current.current.map((value, i) => {
        const distance = reach[i]! - value;
        if (Math.abs(distance) < 0.05) return reach[i]!;
        moving = true;
        return value + distance * ease;
      });
      const shown = current.current.map((value, i) => value + Math.sin(now / 420 + i * 1.3) * 3 * tide.current);
      side.current?.setAttribute("d", shoreline(shown, "y"));
      top.current?.setAttribute("d", shoreline(shown, "x"));
      if (moving) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [reach, searching]);

  return (
    <>
      <svg className="coast coast-side" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path ref={side} d={shoreline(reach, "y")} />
      </svg>
      <svg className="coast coast-top" viewBox="0 60 100 40" preserveAspectRatio="none" aria-hidden="true">
        <path ref={top} d={shoreline(reach, "x")} />
      </svg>
    </>
  );
}
