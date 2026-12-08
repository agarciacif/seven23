/**
 * In this file, we create a React component
 * which incorporates components provided by Material-UI.
 */
import * as d3 from "d3";
import moment from "moment";
import { useEffect, useId, useState } from "react";
import { useSelector } from "react-redux";
import { useD3 } from "../../hooks/useD3";

import { amountWithCurrencyToString } from "../../utils/currency";

const ANIMATION_DURATION = 4000;
const MARGIN = { top: 0, right: 6, bottom: 20, left: 6 };
// const MARGIN = { top: 0, right: 0, bottom: 0, left: 0 };

// On loading we generate random data for the skeleton animation
const generateLoadingValues = () => {
  let res = [];
  for (let i = 0; i < 10; i++) {
    res.push({
      date: moment().subtract(i, "month").toDate(),
      value: Math.random(),
    });
  }
  return res;
};

export default function MonthLineGraph({
  values,
  isLoading = false,
  variant = "bar",
}) {
  // Unique per instance so SVG filters/gradients do not collide
  const uid = "mlg" + useId().replace(/:/g, "");
  // Size width and height for SVG markup
  let width = null;
  let height = null;
  // Store access to the timeOut for removal
  const [animation, setAnimation] = useState(null);
  // Currency to deplay on y-axe the currency code
  const selectedCurrency = useSelector((state) =>
    state.currencies.find((c) => c.id == state.account.currency),
  );
  // Trigger animation
  const [animateLoading, setAnimateLoading] = useState(Boolean(isLoading));
  const [array, setArray] = useState(values || []);
  // Store SetTimeout to cancel if needed
  const [timer] = useState([]);

  // Axes from graph
  let x = null;
  let y = null;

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

  let myRef = useD3(
    (refCurrent) => {
      try {
        if (array) {
          refCurrent?.attr("preserveAspectRatio", "xMinYMin meet");

          if (refCurrent && refCurrent.offsetWidth === 0) {
            setTimeout(() => draw(refCurrent), 200);
          } else {
            draw(refCurrent);
          }
        }
      } catch (error) {
        console.error(error);
      }
      // Listen at parent size Change
      resizeObserver.observe(myRef?.current?.parentNode);
    },
    [array, animateLoading, variant],
  );

  useEffect(() => {
    if (values && array && array.length != values.length) {
      setArray(values);
    } else if (
      values &&
      array &&
      values[0]?.values.length != array[0]?.values.length
    ) {
      setArray(values);
    } else if (
      values &&
      array &&
      values[1]?.values.length != array[1]?.values.length
    ) {
      setArray(values);
    } else if (
      values &&
      array &&
      !values[0]?.values?.every(
        (element, index) => element.date == array[0]?.values[index]?.date,
      )
    ) {
      setArray(values);
    } else if (
      values &&
      array &&
      !values[1]?.values?.every(
        (element, index) => element.date == array[1]?.values[index]?.date,
      )
    ) {
      setArray(values);
    }
  }, [values]);

  useEffect(() => {
    setAnimateLoading(isLoading);
  }, [isLoading]);

  const draw = (_svg) => {
    // Remove content from svg to draw again
    _svg.selectAll("*").remove();
    _svg?.node()?.parentNode?.querySelector(".tooltip")?.remove();
    _svg?.node()?.parentNode?.querySelector(".tooltip_text")?.remove();

    // Remove points from previous graph
    if (values && values.length) {
      values.forEach((_line) => {
        if (_line.point) {
          _line.point.remove();
        }
      });
    }

    // If we display loading animation
    if (animateLoading) {
      values = [
        {
          color: "var(--elevated-color)",
          values: generateLoadingValues(),
        },
        {
          color: "var(--divider-color)",
          values: generateLoadingValues(),
        },
      ];
    }
    // Loading skeleton is always drawn as lines
    const isBar = variant === "bar" && !animateLoading;
    const reduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    )?.matches;
    const colorOf = (l) => l.color || "var(--accent-color)";

    // Define domain
    let array = [];
    values.forEach((_line) => {
      array = array.concat(_line.values);
    });

    // Define width and height based on parent DOM element
    width = +_svg._groups[0][0]?.parentNode.clientWidth;
    height = +_svg._groups[0][0]?.parentNode.clientHeight - 4; // WHY -4 px ????
    const innerW = width - MARGIN.right - MARGIN.left;
    const innerH = height - MARGIN.bottom - MARGIN.top;
    const count = values[0]?.values?.length || 0;
    const step = count ? innerW / count : innerW;

    // Define axes
    x = d3.scaleTime().rangeRound([0, innerW]); // width px
    y = d3.scaleLinear().rangeRound([innerH, 12]);

    x.domain(d3.extent(array, (d) => d.date));

    const min = d3.min(array, (d) => d.value) || 0;
    const max = d3.max(array, (d) => d.value) || 0;

    if (isBar) {
      y.domain([Math.min(0, min), max || 1]);
    } else {
      // Add 20% of max-min value before and after with min 0
      y.domain([d3.max([0, min - (max - min) / 5]), max + (max - min) / 2]);
    }
    // Horizontal position of a data index
    const xPos = (i, d) => (isBar ? step * (i + 0.5) : x(d.date));

    const localLine = d3
      .line()
      .curve(d3.curveMonotoneX)
      .x((d, i) => xPos(i, d))
      .y((d) => y(d.value));

    if (_svg && _svg.attr) {
      _svg.selectAll("*").remove();
      const defs = _svg
        .attr("viewBox", `0 0 ${width} ${height}`)
        .append("defs");
      // Glow, userSpaceOnUse so a flat line (empty bbox) is not clipped
      defs
        .append("filter")
        .attr("id", `${uid}-glow`)
        .attr("filterUnits", "userSpaceOnUse")
        .attr("x", -10)
        .attr("y", -10)
        .attr("width", width + 20)
        .attr("height", height + 20)
        .call((f) => {
          f.append("feGaussianBlur")
            .attr("stdDeviation", 3)
            .attr("result", "blur");
          const m = f.append("feMerge");
          m.append("feMergeNode").attr("in", "blur");
          m.append("feMergeNode").attr("in", "SourceGraphic");
        });
      values.forEach((_line, si) => {
        const grad = defs
          .append("linearGradient")
          .attr("id", `${uid}-g${si}`)
          .attr("x1", 0)
          .attr("x2", 0)
          .attr("y1", 0)
          .attr("y2", 1);
        // bars: lighter at the bottom; area: fades to 0
        grad
          .append("stop")
          .attr("offset", "0%")
          .style("stop-color", colorOf(_line))
          .style("stop-opacity", isBar ? 1 : 0.28);
        grad
          .append("stop")
          .attr("offset", "100%")
          .style("stop-color", colorOf(_line))
          .style("stop-opacity", isBar ? 0.45 : 0);
      });

      // Draw graph
      const localGraph = _svg
        .append("g")
        .attr("transform", `translate(${MARGIN.left}, ${MARGIN.top})`); // Translate graph to display labels

      // Dashed faint grid, no domain line
      const grid = localGraph.append("g");
      y.ticks(4).forEach((t) => {
        grid
          .append("line")
          .attr("x1", 0)
          .attr("x2", innerW)
          .attr("y1", y(t))
          .attr("y2", y(t))
          .attr("stroke", "var(--divider-color)")
          .attr("stroke-dasharray", "2,4");
      });

      // Value tags stuck to the right edge
      const tag = (value, yPos) => {
        const g = localGraph.append("g").style("pointer-events", "none");
        const t = g
          .append("text")
          .text(amountWithCurrencyToString(value, selectedCurrency, 0))
          .attr("font-size", 13)
          .attr("font-weight", 500)
          .attr("dominant-baseline", "central")
          .attr("fill", "var(--text-secondary-color)")
          .style("font-variant-numeric", "tabular-nums");
        const w = (t.node().getBBox?.().width || 40) + 16;
        const cy = Math.max(11, Math.min(innerH - 11, yPos));
        g.insert("rect", "text")
          .attr("x", innerW - w)
          .attr("y", cy - 11)
          .attr("width", w)
          .attr("height", 22)
          .attr("rx", 8)
          .attr("fill", "var(--elevated-color)");
        t.attr("x", innerW - w + 8).attr("y", cy);
        return cy;
      };

      // X axis: only first and last dates
      if (!animateLoading && count) {
        const first = values[0].values[0].date;
        const last = values[0].values[count - 1].date;
        [
          [first, 0, "start"],
          [last, innerW, "end"],
        ].forEach(([d, px, anchor]) =>
          localGraph
            .append("text")
            .text(moment(d).format("D MMM"))
            .attr("x", px)
            .attr("y", innerH + 15)
            .attr("text-anchor", anchor)
            .attr("font-size", 13)
            .attr("fill", "var(--text-secondary-color)"),
        );
      }

      const barW = Math.min(
        24,
        Math.max(2, (step * 0.7 - 8 * (values.length - 1)) / values.length),
      );
      const barX = (i, si) =>
        step * (i + 0.5) -
        (barW * values.length + 8 * (values.length - 1)) / 2 +
        si * (barW + 8);
      const barPath = (bx, top, w, h) => {
        const r = Math.min(6, w / 2, h);
        return `M${bx},${top + h}V${top + r}Q${bx},${top} ${bx + r},${top}H${
          bx + w - r
        }Q${bx + w},${top} ${bx + w},${top + r}V${top + h}Z`;
      };

      if (isBar) {
        const base = y(0);
        values.forEach((_line, si) => {
          _line.values.forEach((d, i) => {
            const top = Math.min(y(d.value), base);
            const h = Math.max(0, base - top);
            const p = localGraph
              .append("path")
              .attr("class", "bar")
              .attr("data-i", i)
              .attr("fill", `url(#${uid}-g${si})`);
            if (reduced) {
              p.attr("d", barPath(barX(i, si), top, barW, h));
            } else {
              p.attr("d", barPath(barX(i, si), base, barW, 0))
                .transition()
                .duration(400)
                .ease(d3.easeCubicOut)
                .attrTween(
                  "d",
                  () => (t) => barPath(barX(i, si), base - h * t, barW, h * t),
                );
            }
          });
        });
        if (!animateLoading) {
          tag(max, y(max));
          tag(0, base);
        }
      } else {
        // Draw lines with glow and gradient area
        values.forEach((_line, si) => {
          if (!animateLoading) {
            const area = localGraph
              .append("path")
              .datum(_line.values)
              .attr("fill", `url(#${uid}-g${si})`)
              .attr(
                "d",
                d3
                  .area()
                  .curve(d3.curveMonotoneX)
                  .x((d, i) => xPos(i, d))
                  .y0(innerH)
                  .y1((d) => y(d.value)),
              );
            if (!reduced) {
              area
                .attr("opacity", 0)
                .transition()
                .duration(600)
                .attr("opacity", 1);
            }
          }
          _line.line = localGraph
            .append("path")
            .datum(_line.values)
            .attr("class", "line")
            .attr("fill", "none")
            .attr("stroke", colorOf(_line))
            .attr("stroke-linejoin", "round")
            .attr("stroke-linecap", "round")
            .attr("stroke-width", 2)
            .attr("filter", `url(#${uid}-glow)`)
            .attr("d", localLine);
          if (!animateLoading && !reduced) {
            const len = _line.line.node().getTotalLength?.() || 0;
            _line.line
              .attr("stroke-dasharray", `${len} ${len}`)
              .attr("stroke-dashoffset", len)
              .transition()
              .duration(600)
              .attr("stroke-dashoffset", 0)
              .on("end", function () {
                d3.select(this).attr("stroke-dasharray", null);
              });
          }
        });
        if (!animateLoading) {
          const yMax = tag(max, y(max));
          const yMin = y(min);
          if (Math.abs(yMin - yMax) > 26) {
            tag(min, yMin);
          }
        }
      }

      // Handle mouse over effect

      if (!animateLoading) {
        // This allows to find the closest X index of the mouse:
        var bisect = d3.bisector(function (d) {
          return d.date;
        }).left;

        // Trace line on overlayed date
        const focus = _svg
          .append("line")
          .attr("y1", 0)
          .attr("y2", innerH)
          .style("opacity", 0)
          .style("transition", "opacity 200ms")
          .attr("stroke", "var(--text-secondary-color)")
          .attr("stroke-linecap", "round")
          .attr("stroke-dasharray", "2,4")
          .attr("stroke-width", 1);

        // Active points (6px) with halo, line variant only
        const points = isBar
          ? []
          : values.map((_line) => {
              const g = localGraph
                .append("g")
                .style("opacity", 0)
                .style("pointer-events", "none");
              g.append("circle")
                .attr("r", 9)
                .attr("fill", colorOf(_line))
                .attr("opacity", 0.25);
              g.append("circle").attr("r", 3).attr("fill", colorOf(_line));
              return g;
            });

        var tooltip = d3
          .select(myRef?.current?.parentNode)
          .append("div")
          .attr("class", "tooltip")
          .style("opacity", 0)
          .style("position", "absolute")
          .style("pointer-events", "none")
          .style("line-height", "1.3em")
          .style("transition", "opacity 200ms")
          .style("font-size", "13px")
          .style("white-space", "nowrap");

        // Overide default SVG behavior to display tooltip
        _svg
          .append("rect")
          .style("fill", "none")
          .style("pointer-events", "all")
          .attr("width", width)
          .attr("height", height)
          .on("mouseover", mouseover)
          .on("touchstart", mouseover)
          .on("touchmove", touchmove)
          .on("mousemove", mousemove)
          .on("mouseout", mouseout);

        // What happens when the mouse move -> show the annotations at the right positions.
        function mouseover() {
          focus.style("opacity", isBar ? 0 : 0.5);
          points.forEach((p) => p.style("opacity", 1));
          tooltip.style("opacity", 1);
        }

        function touchmove(event) {
          const touchEvent = event.touches[0];
          const screenX =
            touchEvent.target.ownerSVGElement.getBoundingClientRect().x;
          drawTooltip(touchEvent.clientX - screenX - MARGIN.left);
        }

        function mousemove(event) {
          var cursorX = d3.pointer(event)[0] - MARGIN.left;
          drawTooltip(cursorX);
        }

        function drawTooltip(cursorX) {
          if (values[0]) {
            var xValues = values[0].values;
            var position;

            if (isBar) {
              position = Math.max(
                0,
                Math.min(xValues.length - 1, Math.floor(cursorX / step)),
              );
            } else {
              var x0 = x.invert(cursorX);
              var i = bisect(xValues, x0, 1);
              var nextPosition =
                i < xValues.length ? xValues[i] : xValues[i - 1];
              var previousPosition = xValues[i - 1];
              position = i;
              if (
                !previousPosition ||
                cursorX - x(previousPosition.date) <
                  x(nextPosition.date) - cursorX ||
                position == xValues.length
              ) {
                position = i - 1;
              }
            }

            var selectedData = xValues[position];
            if (!selectedData) {
              return;
            }

            // We look for the max value for values[position]
            var maxValue = { value: 0 };

            values.forEach((_line) => {
              if (_line.values[position]?.value >= maxValue.value) {
                maxValue = _line.values[position];
              }
            });

            const cx = xPos(position, selectedData);

            // Display tooltip
            var showDay =
              values[0]?.values[values[0]?.values?.length - 1].date -
                values[0]?.values[0].date <=
              2678400000; // If month

            var html_raw = `
              <div style="
                background-color: var(--elevated-color);
                color: var(--text-color);
                border-radius: 12px;
                padding: 8px 12px;
              ">
                <div style="color: var(--text-secondary-color); margin-bottom: 4px;">
                  ${d3.timeFormat(showDay ? "%b %d" : "%b %Y")(
                    selectedData.date,
                  )}
                </div>
                <div style="display: grid; grid-template-columns: 12px auto auto; column-gap: 6px;">
            `;
            values.forEach((_line) => {
              html_raw += `
              <span style="width: 8px; height: 8px; display: block; background: ${colorOf(
                _line,
              )}; border-radius: 4px; align-self: center;"></span>
              <span style="color: var(--text-secondary-color)">${
                _line.label || ""
              }</span>
              <span style="text-align: right; font-variant-numeric: tabular-nums;">${amountWithCurrencyToString(
                _line?.values[position]?.value || 0,
                selectedCurrency,
              )}</span>
              `;
            });
            html_raw += "</div></div>";

            // Position line
            focus
              .attr("x1", cx + MARGIN.left)
              .attr("x2", cx + MARGIN.left)
              .attr("y1", y(maxValue.value) + MARGIN.top);

            points.forEach((p, si) =>
              p.attr(
                "transform",
                `translate(${cx}, ${y(values[si].values[position]?.value || 0)})`,
              ),
            );
            if (isBar) {
              localGraph.selectAll(".bar").attr("opacity", function () {
                return +this.dataset.i === position ? 1 : 0.5;
              });
            }

            // Position focus text
            tooltip
              .html(html_raw)
              .style("left", `${cx + MARGIN.left}px`)
              .style(
                "bottom",
                `${height - y(maxValue.value) - MARGIN.top + 12}px`,
              );

            if (cx < width * 0.3) {
              tooltip.style("transform", "translate(0%, 0)");
            } else if (cx > width * 0.7) {
              tooltip.style("transform", "translate(-100%, 0)");
            } else {
              tooltip.style("transform", "translate(-50%, 0)");
            }
          }
        }

        function mouseout() {
          focus.style("opacity", 0);
          points.forEach((p) => p.style("opacity", 0));
          localGraph.selectAll(".bar").attr("opacity", 1);
          tooltip.style("opacity", 0);
        }
      }

      // If loading, we start the animation
      if (animateLoading) {
        // Define sa const for recursive call
        const animate = () => {
          if (myRef && myRef.current) {
            values.forEach((_line) => {
              _line?.line?.datum(generateLoadingValues());
            });
            var t0 = localGraph.transition().duration(ANIMATION_DURATION);
            t0.selectAll(".line").attr("d", localLine);
            setAnimation(setTimeout(animate, ANIMATION_DURATION));
          }
        };
        animate();
      } else {
        if (animation) {
          clearTimeout(animation);
        }
      }
    }
  };

  return (
    <div style={{ width: "100%", height: "100%", position: "relative" }}>
      <svg ref={myRef} style={{ width: "100%", height: "100%" }}></svg>
    </div>
  );
}
