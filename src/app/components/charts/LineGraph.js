import * as d3 from "d3";
import { useId } from "react";
import { useD3 } from "../../hooks/useD3";

let MARGIN = { top: 5, right: 5, bottom: 5, left: 5 };

// detailed: fit y to data, dot per point, min/max tags and first/last dates
export default function LineGraph({ values, detailed = false }) {
  const uid = "lg" + useId().replace(/:/g, "");
  let myRef = useD3(
    (refCurrent) => {
      refCurrent.classed("svg-content-responsive", true);

      if (values && values.length && values[0].values) {
        if (myRef.current && myRef.current.offsetWidth === 0) {
          setTimeout(() => draw(refCurrent), 200);
        } else {
          draw(refCurrent);
        }
      }
    },
    [values],
  );

  const draw = (_svg) => {
    _svg.selectAll("g,defs").remove();

    // Define width and height based on parent DOM element
    const m = detailed ? { top: 12, right: 10, bottom: 28, left: 10 } : MARGIN;
    const width = +_svg._groups[0][0].clientWidth - 1 - m.left - m.right;
    const height = (detailed ? 150 : 50) - m.top - m.bottom;

    // Define axes
    const x = d3.scaleTime().rangeRound([0, width]);
    const y = d3.scaleLinear().rangeRound([height, 0]);

    const line = d3
      .line()
      .x(function (d) {
        return x(d.date);
      })
      .y(function (d) {
        return y(d.value);
      })
      .curve(d3.curveMonotoneX);

    // Define domain
    let array = [];
    values.forEach((line) => {
      array = array.concat(line.values);
    });
    x.domain(
      d3.extent(array, function (d) {
        return d.date;
      }),
    );

    const range = d3.extent(array, function (d) {
      return d.value;
    });
    if (detailed) {
      // Root cause of the flat line: 0.9*min..1.1*max is wider than the data itself.
      const pad =
        (range[1] - range[0]) * 0.25 || Math.abs(range[0]) * 0.05 || 1;
      y.domain([range[0] - pad, range[1] + pad]);
    } else {
      y.domain([range[0] * 0.9, range[1] * 1.1]);
    }

    // Draw graph
    const localGraph = _svg
      .attr(
        "viewBox",
        `0 0 ${width + (detailed ? m.left + m.right : 0)} ${height + m.top + m.bottom}`,
      )
      .append("g")
      .attr("transform", "translate(" + m.left + "," + m.top + ")");

    // Glow filter (userSpaceOnUse so a flat line is not clipped)
    const defs = _svg.append("defs");
    const f = defs
      .append("filter")
      .attr("id", `${uid}-glow`)
      .attr("filterUnits", "userSpaceOnUse")
      .attr("x", -10)
      .attr("y", -10)
      .attr("width", width + 20)
      .attr("height", height + 20);
    f.append("feGaussianBlur").attr("stdDeviation", 3).attr("result", "blur");
    const merge = f.append("feMerge");
    merge.append("feMergeNode").attr("in", "blur");
    merge.append("feMergeNode").attr("in", "SourceGraphic");

    // Draw lines with gradient area below
    values.forEach((l, i) => {
      const c = l.color ? l.color : "var(--accent-color)";
      const grad = defs
        .append("linearGradient")
        .attr("id", `${uid}-g${i}`)
        .attr("x1", 0)
        .attr("x2", 0)
        .attr("y1", 0)
        .attr("y2", 1);
      grad
        .append("stop")
        .attr("offset", "0%")
        .style("stop-color", c)
        .style("stop-opacity", 0.28);
      grad
        .append("stop")
        .attr("offset", "100%")
        .style("stop-color", c)
        .style("stop-opacity", 0);

      localGraph
        .append("path")
        .datum(l.values)
        .attr("fill", `url(#${uid}-g${i})`)
        .attr(
          "d",
          d3
            .area()
            .curve(d3.curveMonotoneX)
            .x((d) => x(d.date))
            .y0(height)
            .y1((d) => y(d.value)),
        );

      localGraph
        .append("path")
        .datum(l.values)
        .attr("fill", "none")
        .attr("stroke", c)
        .attr("stroke-linejoin", "round")
        .attr("stroke-linecap", "round")
        .attr("stroke-width", 2)
        .attr("filter", `url(#${uid}-glow)`)
        .attr("d", line);

      if (!detailed) {
        return;
      }
      localGraph
        .selectAll(`circle.p${i}`)
        .data(l.values)
        .enter()
        .append("circle")
        .attr("cx", (d) => x(d.date))
        .attr("cy", (d) => y(d.value))
        .attr("r", 4)
        .style("fill", c)
        .style("stroke", "var(--paper-color)")
        .style("stroke-width", 2);
    });

    if (!detailed) {
      return;
    }
    const tag = (label, yPos, left) => {
      const w = label.length * 7 + 16;
      const ty = Math.min(Math.max(yPos - 11, 0), height - 22);
      // Keep clear of the last point's dot (radius 4 + 6px gap) when the tag is pinned right
      const tx = left ? 0 : width - w - 10;
      const t = localGraph
        .append("g")
        .attr("transform", `translate(${tx},${ty})`);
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
    const fmtV = (v) =>
      v.toLocaleString(undefined, { maximumFractionDigits: 4 });
    const hi = array.reduce((a, b) => (b.value > a.value ? b : a));
    const lo = array.reduce((a, b) => (b.value < a.value ? b : a));
    tag(fmtV(hi.value), y(hi.value) - 20, false);
    if (lo.value !== hi.value) {
      tag(fmtV(lo.value), y(lo.value) + 20, false);
    }

    const fmtD = d3.timeFormat("%-d %b");
    const [d0, d1] = x.domain();
    [
      [d0, "start", 0],
      [d1, "end", width],
    ].forEach(([d, anchor, px]) =>
      localGraph
        .append("text")
        .attr("x", px)
        .attr("y", height + 20)
        .attr("text-anchor", anchor)
        .style("fill", "var(--text-secondary-color)")
        .style("font-size", "12px")
        .text(fmtD(d)),
    );
  };

  return <svg ref={myRef} style={{ width: "100%" }}></svg>;
}
