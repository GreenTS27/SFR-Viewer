(function () {
  "use strict";

  const DATA = window.DATA || {};
  const ORDER = window.OPTION_ORDER || [];
  const checked = {};

  const chartEl = document.getElementById("chart");
  const optionsEl = document.getElementById("options");
  const sliderEl = document.getElementById("time-slider");
  const timeLabelEl = document.getElementById("time-label");

  if (typeof Plotly === "undefined") {
    chartEl.innerHTML = '<p style="padding:20px;color:#c00">Failed to load Plotly.</p>';
    return;
  }

  // --- One checkbox per SFR function ---
  ORDER.forEach(key => {
    const d = DATA[key];
    if (!d) return;

    const label = document.createElement("label");
    label.className = "option";

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = true;

    const sw = document.createElement("div");
    sw.className = "swatch";
    sw.style.background = d.color;

    const txt = document.createElement("span");
    txt.textContent = d.label;

    label.appendChild(cb);
    label.appendChild(sw);
    label.appendChild(txt);
    optionsEl.appendChild(label);

    checked[key] = true;
    cb.addEventListener("change", e => {
      checked[key] = e.target.checked;
      render();
    });
  });

  // --- Master time grid (from the first loaded dataset) ---
  let masterTimes = [];
  for (const key of ORDER) {
    if (DATA[key] && DATA[key].times && DATA[key].times.length) {
      masterTimes = DATA[key].times;
      break;
    }
  }
  if (masterTimes.length === 0) {
    chartEl.innerHTML = '<p style="padding:20px;color:#c00">No time data available.</p>';
    return;
  }

  sliderEl.min = 0;
  sliderEl.max = masterTimes.length - 1;
  sliderEl.value = 0;
  sliderEl.step = 1;
  sliderEl.disabled = false;
  updateTimeLabel();

  function updateTimeLabel() {
    const idx = parseInt(sliderEl.value, 10);
    timeLabelEl.textContent = "t = " + masterTimes[idx] + " Myr";
  }

  sliderEl.addEventListener("input", () => {
    updateTimeLabel();
    render();
  });

  // --- Find the closest time index in a dataset ---
  function closestIndex(times, target) {
    let best = 0;
    let bestDiff = Infinity;
    for (let i = 0; i < times.length; i++) {
      const d = Math.abs(times[i] - target);
      if (d < bestDiff) {
        bestDiff = d;
        best = i;
      }
    }
    return best;
  }

  // --- Traces for the currently checked datasets at the current time ---
  function buildTraces() {
    const idx = parseInt(sliderEl.value, 10);
    const targetTime = masterTimes[idx];
    const traces = [];

    ORDER.forEach(key => {
      if (!checked[key]) return;
      const d = DATA[key];
      if (!d) return;

      const i = closestIndex(d.times, targetTime);

      // Guard: log y-axis cannot plot zero/negative values.
      const y = d.L_continuum[i].map(v => (v > 0 ? v : null));

      traces.push({
        x: d.wavelength,
        y: y,
        name: d.label,
        type: "scatter",
        mode: "lines",
        line: { color: d.color, width: 2 },
        hovertemplate:
          "<b>%{fullData.name}</b><br>" +
          "λ = %{x:.1f} Å<br>" +
          "L = %{y:.3e} erg s⁻¹ Å⁻¹<extra></extra>",
      });
    });

    return traces;
  }

  // --- Render (or re-render) the chart ---
  function render() {
    const traces = buildTraces();

    if (traces.length === 0) {
      Plotly.react(
        "chart",
        [],
        {
          annotations: [
            {
              text: "Select an SFR function on the left",
              xref: "paper", yref: "paper",
              x: 0.5, y: 0.5,
              showarrow: false,
              font: { size: 16, color: "#888" },
            },
          ],
          xaxis: { visible: false },
          yaxis: { visible: false },
        }
      );
      return;
    }

    const layout = {
      title: {
        text: "Continuum spectrum — t = " + masterTimes[parseInt(sliderEl.value, 10)] + " Myr",
        x: 0.5, xanchor: "center",
      },
      xaxis: { title: "Wavelength (Å)", type: "log" },
      yaxis: { title: "L_continuum [erg s⁻¹ Å⁻¹]", type: "log" },
      hovermode: "closest",
      margin: { l: 80, r: 30, t: 60, b: 60 },
      legend: { x: 1, y: 1, xanchor: "right", yanchor: "top" },
    };

    Plotly.react("chart", traces, layout, { responsive: true });
  }

  window.addEventListener("resize", () => Plotly.Plots.resize("chart"));
  render();
})();