/**
 * In this file, we create a React component
 * which incorporates components provided by Material-UI.
 */
import * as d3 from "d3";
import { useEffect, useId, useState } from "react";
import { useD3 } from "../../hooks/useD3";

const LOADING_VALUES = [
  { expenses: 30 },
  { expenses: 20 },
  { expenses: 10 },
  { expenses: 31 },
];
const CATEGORICAL = [1, 2, 3, 4, 5, 6].map((i) => `var(--cat-${i})`);

const MARGIN = { top: 0, right: 0, bottom: 0, left: 0 };

export default function PieGraph({
  values,
  isLoading = false,
  ratio = "100%",
  centerLabel,
  centerValue,
}) {
  const uid = "pie" + useId().replace(/:/g, "");
  // SVG markup
  let width = null;
  let height = null;

  const [animateLoading, setAnimateLoading] = useState(Boolean(isLoading));
  const [array, setArray] = useState(values || []);
  const [timer] = useState([]);

  const resizeObserver = new ResizeObserver((entries) => {
    // eslint-disable-next-line no-empty-pattern
    for (const {} of entries) {
      for (let i = 0; i < timer.length; i++) {
        clearTimeout(timer.pop());
      }
      timer.push(
        setTimeout(() => {
          if (myRef.current) {
            draw(d3.select(myRef.current));
          }
        }, 50),
      );
    }
  });

  // Points to display on hover effect
  let myRef = useD3(
    (refCurrent) => {
      try {
        if (array && array.length) {
          // Initialize graph
          refCurrent
            .attr("preserveAspectRatio", "xMinYMin meet") //.attr("viewBox", "0 0 600 400")
            .classed("svg-content-responsive", true);
          // If values are passed as parameter, we draw.
          if (refCurrent && refCurrent.offsetWidth === 0) {
            setTimeout(() => draw(refCurrent), 200);
          } else {
            draw(refCurrent);
          }
        } else {
          refCurrent.selectAll("g").remove();
        }

        // Listen at parent size Change
        resizeObserver.observe(myRef?.current?.parentNode);
      } catch (error) {
        console.error(error);
      }
    },
    [array, animateLoading, centerLabel, centerValue],
  );

  useEffect(() => {
    if (array.length != values.length) {
      setArray(values);
    } else if (
      !array.every((element, index) => element.id == values[index].id)
    ) {
      setArray(values);
    }
  }, [values]);

  useEffect(() => {
    setAnimateLoading(isLoading);
  }, [isLoading]);

  const draw = (_svg) => {
    if (!_svg) {
      return;
    }

    _svg.selectAll("g,defs").remove();

    width = +_svg._groups[0][0].clientWidth - MARGIN.left - MARGIN.right;
    height = +_svg._groups[0][0].clientHeight - MARGIN.top - MARGIN.bottom;

    const radius = Math.min(width, height) / 2;

    if (height > width) {
      // to keep ratio 1/1
      width = height;
    }

    let localGraph = _svg
      .attr("viewBox", `0 0 ${width} ${height + MARGIN.top + MARGIN.bottom}`)
      .append("g")
      .attr("transform", "translate(" + width / 2 + "," + height / 2 + ")");

    const pie = d3
      .pie()
      .sort(null)
      .padAngle((3 * Math.PI) / 180)
      .value(function (d) {
        return d.expenses > 0 ? d.expenses : d.expenses * -1;
      });

    const outer = radius - 10;
    const path = d3
      .arc()
      .outerRadius(outer)
      .innerRadius(outer - 10)
      .cornerRadius(5);

    const slices = pie(animateLoading ? LOADING_VALUES : array);
    const colorOf = (d, i) =>
      animateLoading
        ? "var(--elevated-color)"
        : d.data.color || CATEGORICAL[i % CATEGORICAL.length];

    // Radial halo behind, from the dominant slice color
    if (slices.length) {
      const dominant = slices.reduce((m, s) => (s.value > m.value ? s : m));
      const halo = _svg
        .append("defs")
        .append("radialGradient")
        .attr("id", `${uid}-halo`);
      const hc = colorOf(dominant, slices.indexOf(dominant));
      halo
        .append("stop")
        .attr("offset", "0%")
        .style("stop-color", hc)
        .style("stop-opacity", animateLoading ? 0 : 0.15);
      halo
        .append("stop")
        .attr("offset", "100%")
        .style("stop-color", hc)
        .style("stop-opacity", 0);
      localGraph
        .append("circle")
        .attr("r", radius)
        .attr("fill", `url(#${uid}-halo)`);
    }

    localGraph
      .selectAll(".arc")
      .data(slices)
      .enter()
      .append("path")
      .attr("class", "arc")
      .attr("d", path)
      .style("fill", colorOf);

    if (!animateLoading && (centerLabel || centerValue)) {
      const g = localGraph.append("g").attr("text-anchor", "middle");
      if (centerLabel) {
        g.append("text")
          .text(centerLabel)
          .attr("y", centerValue ? -14 : 0)
          .attr("font-size", 15)
          .attr("fill", "var(--text-secondary-color)");
      }
      if (centerValue) {
        g.append("text")
          .text(centerValue)
          .attr("y", centerLabel ? 20 : 8)
          .attr("font-size", Math.max(16, Math.min(32, outer / 3)))
          .attr("font-weight", 700)
          .attr("fill", "var(--text-color)")
          .style("font-variant-numeric", "tabular-nums");
      }
    }
  };

  return <svg ref={myRef} style={{ width: "100%", height: "100%" }}></svg>;
}
