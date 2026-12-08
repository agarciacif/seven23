import * as d3 from "d3";
import { useId } from "react";
import { useD3 } from "../../hooks/useD3";

const MARGIN = { top: 12, right: 8, bottom: 8, left: 8 };

// values / previous: [{ date: Date, value: number }] already cumulative.
export default function CumulativeLineGraph({
  values,
  previous,
  compact = false,
  color = "var(--text-color)",
  height,
}) {
  const uid = "cl" + useId().replace(/:/g, "");
  const total = height || (compact ? 56 : 200);

  const myRef = useD3(
    (svg) => {
      if (myRef.current && myRef.current.clientWidth === 0) {
        setTimeout(() => draw(svg), 200);
      } else {
        draw(svg);
      }
    },
    [values, previous, compact, color, total],
  );

  const draw = (svg) => {
    svg.selectAll("g,defs").remove();
    const cur = values || [];
    const prev = previous || [];
    if (!cur.length || !svg.node()) {
      return;
    }

    const fullWidth = svg.node().clientWidth - 1;
    const bottom = compact ? MARGIN.bottom : 28;
    const width = fullWidth - MARGIN.left - MARGIN.right;
    const h = total - MARGIN.top - bottom;

    const x = d3.scaleTime().range([0, width]);
    x.domain(d3.extent(cur, (d) => d.date));
    const maxV = d3.max(cur.concat(prev), (d) => d.value) || 1;
    const y = d3
      .scaleLinear()
      .range([h, 0])
      .domain([0, maxV * 1.1]);

    svg.attr("viewBox", `0 0 ${fullWidth} ${total}`);
    const g = svg
      .append("g")
      .attr("transform", `translate(${MARGIN.left},${MARGIN.top})`);

    const defs = svg.append("defs");
    const f = defs
      .append("filter")
      .attr("id", `${uid}-glow`)
      .attr("filterUnits", "userSpaceOnUse")
      .attr("x", -10)
      .attr("y", -10)
      .attr("width", width + 20)
      .attr("height", h + 20);
    f.append("feGaussianBlur").attr("stdDeviation", 3).attr("result", "blur");
    const merge = f.append("feMerge");
    merge.append("feMergeNode").attr("in", "blur");
    merge.append("feMergeNode").attr("in", "SourceGraphic");
    const grad = defs
      .append("linearGradient")
      .attr("id", `${uid}-g`)
      .attr("x1", 0)
      .attr("x2", 0)
      .attr("y1", 0)
      .attr("y2", 1);
    [
      ["0%", 0.28],
      ["100%", 0],
    ].forEach(([o, op]) =>
      grad
        .append("stop")
        .attr("offset", o)
        .style("stop-color", color)
        .style("stop-opacity", op),
    );

    // Grid, roughly every 48px
    if (!compact) {
      g.selectAll("line.grid")
        .data(y.ticks(Math.max(1, Math.floor(h / 48))))
        .enter()
        .append("line")
        .attr("x1", 0)
        .attr("x2", width)
        .attr("y1", (d) => y(d))
        .attr("y2", (d) => y(d))
        .style("stroke", "var(--divider-color)")
        .attr("stroke-width", 1);
    }

    const line = d3
      .line()
      .x((d) => x(d.date))
      .y((d) => y(d.value))
      .curve(d3.curveMonotoneX);

    if (prev.length) {
      g.append("path")
        .datum(prev)
        .attr("fill", "none")
        .attr("stroke", "#fff")
        .attr("stroke-opacity", 0.25)
        .attr("stroke-width", 2)
        .attr("d", line);
    }

    g.append("path")
      .datum(cur)
      .attr("fill", `url(#${uid}-g)`)
      .attr(
        "d",
        d3
          .area()
          .curve(d3.curveMonotoneX)
          .x((d) => x(d.date))
          .y0(h)
          .y1((d) => y(d.value)),
      );
    g.append("path")
      .datum(cur)
      .attr("fill", "none")
      .attr("stroke", color)
      .attr("stroke-linejoin", "round")
      .attr("stroke-linecap", "round")
      .attr("stroke-width", 2)
      .attr("filter", `url(#${uid}-glow)`)
      .attr("d", line);

    if (compact) {
      return;
    }

    // Tag: rounded elevated pill at the given value
    const tag = (label, yPos, anchor) => {
      const w = label.length * 7 + 16;
      const tx = anchor === "end" ? width - w : 0;
      const ty = Math.min(Math.max(yPos - 11, 0), h - 22);
      const t = g.append("g").attr("transform", `translate(${tx},${ty})`);
      t.append("rect")
        .attr("width", w)
        .attr("height", 22)
        .attr("rx", 8)
        .style("fill", "var(--elevated-color)");
      t.append("text")
        .attr("x", w / 2)
        .attr("y", 15)
        .attr("text-anchor", "middle")
        .style("fill", "var(--text-color)")
        .style("font-size", "12px")
        .style("font-weight", 500)
        .text(label);
    };
    const last = cur[cur.length - 1];
    const peak = cur.reduce((a, b) => (b.value > a.value ? b : a));
    const fmt = (v) =>
      v.toLocaleString(undefined, {
        minimumFractionDigits: Math.abs(v) < 100 && v % 1 ? 2 : 0,
        maximumFractionDigits: Math.abs(v) < 100 ? 2 : 0,
      });
    if (peak !== last) {
      tag(fmt(peak.value), y(peak.value), "start");
    }
    tag(fmt(last.value), y(last.value) - 28, "end");

    // x axis: first / last date only
    const label = (d, anchor, px) =>
      g
        .append("text")
        .attr("x", px)
        .attr("y", h + 20)
        .attr("text-anchor", anchor)
        .style("fill", "var(--text-secondary-color)")
        .style("font-size", "12px")
        .text(d3.timeFormat("%-d %b")(d));
    label(cur[0].date, "start", 0);
    if (cur.length > 1) {
      label(last.date, "end", width);
    }
  };

  return <svg ref={myRef} style={{ width: "100%", height: total }}></svg>;
}
