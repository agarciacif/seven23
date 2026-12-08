import * as d3 from "d3";
import { useId, useState } from "react";
import { useD3 } from "../../hooks/useD3";
import { bucketChanges } from "../../utils/change";

const M = { top: 12, right: 10, bottom: 28, left: 10 };
const H = 170;

// One bar pair per bucket: amount given (solid) next to amount received (dimmer)
export default function ChangeBarsGraph({ items, from, to }) {
  const uid = "cb" + useId().replace(/:/g, "");
  const [active, setActive] = useState(null);
  const buckets = bucketChanges(items);
  const num = (v) =>
    v.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const ref = useD3(
    (svg) => {
      svg.selectAll("g,defs").remove();
      if (!buckets.length) {
        return;
      }
      const draw = () => {
        svg.selectAll("g,defs").remove();
        const w = svg.node().clientWidth - M.left - M.right;
        const h = H - M.top - M.bottom;
        svg.attr("viewBox", `0 0 ${w + M.left + M.right} ${H}`);
        const defs = svg.append("defs");
        [
          ["a", "var(--accent-color)"],
          ["b", "var(--number-green-color)"],
        ].forEach(([k, c]) => {
          const g = defs
            .append("linearGradient")
            .attr("id", `${uid}-${k}`)
            .attr("x1", 0)
            .attr("x2", 0)
            .attr("y1", 0)
            .attr("y2", 1);
          g.append("stop")
            .attr("offset", "0%")
            .style("stop-color", c)
            .style("stop-opacity", 0.75);
          g.append("stop")
            .attr("offset", "100%")
            .style("stop-color", c)
            .style("stop-opacity", 1);
        });
        const root = svg
          .append("g")
          .attr("transform", `translate(${M.left},${M.top})`);
        const max = d3.max(buckets, (b) => Math.max(b.gave, b.received)) || 1;
        const y = d3.scaleLinear().domain([0, max]).range([h, 0]);
        const x = d3
          .scaleBand()
          .domain(buckets.map((b) => +b.date))
          .range([0, w])
          .paddingInner(0.3)
          .paddingOuter(0.15);
        const bw = Math.min(x.bandwidth(), 56);
        const gap = 8;
        const barW = Math.max((bw - gap) / 2, 2);
        // top corners only (radius 6)
        const bar = (x0, hh, r) => {
          const rr = Math.min(r, barW / 2, hh);
          return `M${x0},${h}V${h - hh + rr}Q${x0},${h - hh} ${x0 + rr},${h - hh}H${x0 + barW - rr}Q${x0 + barW},${h - hh} ${x0 + barW},${h - hh + rr}V${h}Z`;
        };
        buckets.forEach((b) => {
          const cx = x(+b.date) + x.bandwidth() / 2;
          const g = root.append("g").style("cursor", "pointer");
          g.append("rect") // hit area
            .attr("x", x(+b.date))
            .attr("y", 0)
            .attr("width", x.bandwidth())
            .attr("height", h)
            .style("fill", "transparent");
          [
            ["a", b.gave, 1],
            ["b", b.received, 0.45],
          ].forEach(([k, v, o], i) =>
            g
              .append("path")
              .attr(
                "d",
                bar(cx - bw / 2 + i * (barW + gap), Math.max(h - y(v), 2), 6),
              )
              .attr("fill", `url(#${uid}-${k})`)
              .attr("opacity", o),
          );
          const on = () => setActive(b);
          g.on("pointerenter", on)
            .on("click", on)
            .on("pointerleave", () => setActive(null));
        });
        const tag = (label, yy) => {
          const tw = label.length * 7 + 16;
          const t = root
            .append("g")
            .attr("transform", `translate(${w - tw},${yy})`);
          t.append("rect")
            .attr("width", tw)
            .attr("height", 22)
            .attr("rx", 8)
            .style("fill", "var(--elevated-color)");
          t.append("text")
            .attr("x", tw / 2)
            .attr("y", 15)
            .attr("text-anchor", "middle")
            .style("fill", "var(--text-color)")
            .style("font-size", "12px")
            .style("font-weight", 500)
            .text(label);
        };
        tag(num(max), 0);
        tag("0", h - 22);
        const fmtD = d3.timeFormat("%-d %b");
        [
          [buckets[0].date, "start", 0],
          [buckets[buckets.length - 1].date, "end", w],
        ].forEach(([d, a, px]) =>
          root
            .append("text")
            .attr("x", px)
            .attr("y", h + 20)
            .attr("text-anchor", a)
            .style("fill", "var(--text-secondary-color)")
            .style("font-size", "12px")
            .text(fmtD(d)),
        );
      };
      if (svg.node().clientWidth === 0) {
        setTimeout(draw, 200);
      } else {
        draw();
      }
    },
    [items],
  );

  if (!buckets.length) {
    return null;
  }
  const sub = active
    ? `${d3.timeFormat("%-d %b %Y")(active.date)} · ${from.sign} ${num(active.gave)} → ${to.sign} ${num(active.received)}${active.gave ? ` · 1 ${from.sign} = ${(active.received / active.gave).toFixed(4)} ${to.sign}` : ""}`
    : `${from.sign} given · ${to.sign} received`;
  return (
    <div>
      <div
        style={{
          padding: "0 20px",
          minHeight: 20,
          fontSize: 13,
          color: "var(--text-secondary-color)",
        }}
      >
        {sub}
      </div>
      <svg ref={ref} style={{ width: "100%" }} />
    </div>
  );
}
