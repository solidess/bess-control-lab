(function () {
  /* 1. Cursor Spotlight on Dark Hero */
  const hero = document.getElementById("hero-lab");
  if (hero && window.matchMedia && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    hero.addEventListener("pointermove", function (e) {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty("--mx", (e.clientX - r.left) + "px");
      hero.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  }

  /* 2. Exploded 5000INTL Assemble / Explode Controller */
  document.querySelectorAll("[data-explode-target]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      const targetId = btn.getAttribute("data-explode-target");
      const mode = btn.getAttribute("data-explode-mode");
      const svg = document.getElementById(targetId);
      if (!svg) return;
      svg.classList.toggle("is-assembled", mode === "assembled");
      document.querySelectorAll('[data-explode-target="' + targetId + '"]').forEach(function (b) {
        b.classList.toggle("is-active", b === btn);
      });
    });
  });

  /* 3. Live HTML5 Canvas 80 kW Load-Drop Zero-Export Oscilloscope Simulator */
  const canvas = document.getElementById("zero-export-scope");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    const pollEl = document.getElementById("s-poll");
    const rampEl = document.getElementById("s-ramp");
    const dropEl = document.getElementById("s-drop");
    const tripBtn = document.getElementById("s-trigger");

    let tripProgress = 1.0; // 0..1 animation progress; starts at 1.0 (full trace visible immediately!)
    let animId = null;

    function computeSeries() {
      const pollMs = parseFloat(pollEl.value) || 100;
      const rampKwS = parseFloat(rampEl.value) || 500;
      const dropKw = parseFloat(dropEl.value) || 80;
      const initLoad = 120;
      const initPcs = 100;
      const tripT = 300; // ms
      const totalT = 1600; // ms
      const stepMs = 10;
      const emsLatency = 35; // ms
      const reactT = tripT + pollMs + emsLatency;

      const pts = [];
      let peakExport = 0;
      let recoveredMs = 0;
      let inExport = false;

      for (let t = 0; t <= totalT; t += stepMs) {
        const load = t < tripT ? initLoad : Math.max(20, initLoad - dropKw);
        const targetPcs = Math.max(0, load - 10); // maintain 10 kW import cushion
        let pcs = initPcs;
        if (t >= reactT) {
          const dtSec = (t - reactT) / 1000;
          pcs = Math.max(targetPcs, initPcs - rampKwS * dtSec);
        }
        const gridPcc = load - pcs; // positive = import, negative = backfeed export!
        if (gridPcc < 0) {
          inExport = true;
          if (-gridPcc > peakExport) peakExport = -gridPcc;
        } else if (inExport && recoveredMs === 0) {
          recoveredMs = t - tripT;
        }
        pts.push({ t, load, pcs, gridPcc });
      }
      if (inExport && recoveredMs === 0) recoveredMs = totalT - tripT;
      return { pts, totalT, tripT, reactT, peakExport, recoveredMs };
    }

    function drawScope() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 900;
      const h = canvas.clientHeight || 310;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const { pts, totalT, tripT, peakExport, recoveredMs } = computeSeries();
      const padL = 56, padR = 24, padT = 26, padB = 34;
      const gw = w - padL - padR;
      const gh = h - padT - padB;
      const yMin = -80, yMax = 140;

      const xOf = (t) => padL + (t / totalT) * gw;
      const yOf = (kw) => padT + ((yMax - kw) / (yMax - yMin)) * gh;

      // Grid lines
      ctx.strokeStyle = "#1C2330";
      ctx.lineWidth = 1;
      for (let kw = -60; kw <= 120; kw += 30) {
        const y = Math.round(yOf(kw)) + 0.5;
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
        ctx.fillStyle = kw === 0 ? "#F2F5F9" : "#7E8A9C";
        ctx.font = "11px 'IBM Plex Mono', monospace";
        ctx.textAlign = "right";
        ctx.fillText(kw + " kW", padL - 8, y + 4);
      }
      // Zero export line (0 kW PCC boundary)
      const yZero = Math.round(yOf(0)) + 0.5;
      ctx.strokeStyle = "rgba(230, 162, 60, 0.55)";
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(padL, yZero); ctx.lineTo(w - padR, yZero); ctx.stroke();
      ctx.setLineDash([]);

      // Trip marker line
      const xTrip = xOf(tripT);
      ctx.strokeStyle = "rgba(152, 164, 181, 0.35)";
      ctx.beginPath(); ctx.moveTo(xTrip, padT); ctx.lineTo(xTrip, h - padB); ctx.stroke();
      ctx.fillStyle = "#98A4B5";
      ctx.textAlign = "left";
      ctx.fillText("t=300ms: Line Trip", xTrip + 6, padT + 12);

      // X ticks
      ctx.textAlign = "center";
      for (let t = 0; t <= totalT; t += 400) {
        ctx.fillStyle = "#7E8A9C";
        ctx.fillText(t + " ms", xOf(t), h - 10);
      }

      const maxIdx = Math.max(2, Math.floor(pts.length * tripProgress));

      // Shade backfeed export area below 0 kW
      ctx.fillStyle = "rgba(230, 162, 60, 0.18)";
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < maxIdx; i++) {
        const p = pts[i];
        if (p.gridPcc < 0) {
          const x = xOf(p.t), y = yOf(p.gridPcc);
          if (!started) { ctx.moveTo(x, yZero); started = true; }
          ctx.lineTo(x, y);
        } else if (started) {
          ctx.lineTo(xOf(p.t), yZero);
          started = false;
        }
      }
      if (started) ctx.lineTo(xOf(pts[maxIdx - 1].t), yZero);
      ctx.closePath();
      ctx.fill();

      function plotLine(key, color, width) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        for (let i = 0; i < maxIdx; i++) {
          const x = xOf(pts[i].t), y = yOf(pts[i][key]);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      plotLine("load", "#98A4B5", 1.8);
      plotLine("pcs", "#4EA1F3", 2.4);
      plotLine("gridPcc", "#E6A23C", 2.2);

      // Legend top-right
      const leg = [
        { label: "Plant Load (kW)", col: "#98A4B5" },
        { label: "PCS Discharge (kW)", col: "#4EA1F3" },
        { label: "Grid PCC Net (kW)", col: "#E6A23C" }
      ];
      let lx = w - padR - 420;
      ctx.font = "11.5px 'IBM Plex Mono', monospace";
      ctx.textAlign = "left";
      leg.forEach(function (item) {
        ctx.fillStyle = item.col;
        ctx.fillRect(lx, 8, 12, 3);
        ctx.fillStyle = "#D5DCE6";
        ctx.fillText(item.label, lx + 17, 13);
        lx += 144;
      });

      // Update KPI strip
      const expEl = document.getElementById("sk-export");
      const recEl = document.getElementById("sk-recover");
      const latEl = document.getElementById("sk-latency");
      const verEl = document.getElementById("sk-verdict");
      if (expEl) expEl.textContent = peakExport > 0 ? ("-" + peakExport.toFixed(0) + " kW") : "0 kW";
      if (recEl) recEl.textContent = recoveredMs + " ms";
      if (latEl) latEl.textContent = (parseInt(pollEl.value, 10) + 35) + " ms";
      if (verEl) {
        const pass = recoveredMs <= 600;
        verEl.textContent = pass ? "PASS (<= 0.6s SAT)" : "REVIEW (> 0.6s)";
        verEl.className = "skpi-v " + (pass ? "is-ok" : "is-warn");
      }
    }

    function replayTrip() {
      if (animId) cancelAnimationFrame(animId);
      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        tripProgress = 1.0;
        drawScope();
        return;
      }
      tripProgress = 0.08;
      function tick() {
        tripProgress = Math.min(1.0, tripProgress + 0.032);
        drawScope();
        if (tripProgress < 1.0) animId = requestAnimationFrame(tick);
      }
      animId = requestAnimationFrame(tick);
    }

    [pollEl, rampEl, dropEl].forEach(function (el) {
      if (el) el.addEventListener("change", function () { tripProgress = 1.0; drawScope(); });
    });
    if (tripBtn) tripBtn.addEventListener("click", replayTrip);
    window.addEventListener("resize", drawScope);
    drawScope();
  }

  /* 4. SCADA Protocol Register Filter & Fault Injection (scada-protocol-lab.html) */
  const scadaBody = document.getElementById("scada-body");
  if (scadaBody) {
    const POINTS = [
      { reg: "40001", group: "bms", proto: "Modbus TCP", name: "System_SOC_Pct", normal: "78.4 %", fault: "78.2 %", note: "Rack-weighted state of charge" },
      { reg: "40003", group: "bms", proto: "Modbus TCP", name: "Max_Cell_Temp_C", normal: "29.4 C", fault: "58.7 C [HIGH]", note: "Triggers thermal ramp & chiller boost" },
      { reg: "40012", group: "bms", proto: "Modbus TCP", name: "DC_Bus_Voltage_V", normal: "834.2 V", fault: "0.0 V [OPEN]", note: "1P260S 261kWh / 1331V on 5000INTL" },
      { reg: "40101", group: "pcs", proto: "Modbus TCP", name: "PCS_Active_Power_kW", normal: "+112.5 kW", fault: "0.0 kW [HALT]", note: "Bidirectional setpoint (+/-125 kVA)" },
      { reg: "40105", group: "pcs", proto: "IEC 61850", name: "PCS_Reactive_kVAr", normal: "+24.0 kVAr", fault: "0.0 kVAr", note: "PF adjustable -1.0 to +1.0" },
      { reg: "40201", group: "pcc", proto: "RS485 / TCP", name: "PCC_Import_Power_kW", normal: "+14.2 kW", fault: "+40.0 kW", note: "Revenue CT upstream of all plant loads" },
      { reg: "40205", group: "pcc", proto: "Modbus TCP", name: "Zero_Export_Failover", normal: "0 (Healthy)", fault: "1 (Safe Ramp 0)", note: "Watchdog throttles PCS on meter timeout" },
      { reg: "10008", group: "fire", proto: "IEC 61850", name: "Gas_Smoke_PreAlarm", normal: "0 (Normal)", fault: "1 [TRIPPED]", note: "Hardwired shunt trip + SCADA alarm" },
      { reg: "10012", group: "fire", proto: "Hardwired DI", name: "EStop_Breaker_Status", normal: "1 (Closed)", fault: "0 [ISOLATED]", note: "Opens DC contactor & AC MCCB immediately" }
    ];
    let curGroup = "all";
    let faultMode = false;

    function renderScada() {
      const rows = POINTS.filter(function (p) { return curGroup === "all" || p.group === curGroup; });
      scadaBody.innerHTML = rows.map(function (p) {
        const val = faultMode ? p.fault : p.normal;
        const cls = (faultMode && (val.indexOf("[") !== -1 || val.indexOf("Safe") !== -1)) ? "state-warn" : "state-ok";
        return '<tr><td class="num">' + p.reg + '</td><td class="num">' + p.proto + '</td><td><strong>' + p.name + '</strong></td><td class="' + cls + '">' + val + '</td><td>' + p.note + '</td></tr>';
      }).join("");
    }

    document.querySelectorAll("[data-scada-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        curGroup = btn.getAttribute("data-scada-filter");
        document.querySelectorAll("[data-scada-filter]").forEach(function (b) { b.classList.toggle("is-active", b === btn); });
        renderScada();
      });
    });

    const faultBtn = document.getElementById("scada-fault-toggle");
    if (faultBtn) {
      faultBtn.addEventListener("click", function () {
        faultMode = !faultMode;
        faultBtn.classList.toggle("is-active", faultMode);
        faultBtn.textContent = faultMode ? "Reset to Normal Dispatch" : "Inject Fault & E-Stop State";
        renderScada();
      });
    }
    renderScada();
  }

  /* 5. 400V vs 690V Utility Container Bus Comparator (utility-5mwh-benchmark.html) */
  const uPow = document.getElementById("u-power");
  const uLen = document.getElementById("u-len");
  if (uPow && uLen) {
    function updateBusCompare() {
      const kw = Math.max(500, parseFloat(uPow.value) || 2700);
      const len = Math.max(10, parseFloat(uLen.value) || 50);
      const i400 = (kw * 1000) / (Math.sqrt(3) * 400 * 0.95);
      const i690 = (kw * 1000) / (Math.sqrt(3) * 690 * 0.95);
      const currentCut = ((i400 - i690) / i400) * 100;
      const lossRatio = (i690 * i690) / (i400 * i400);
      const lossCut = (1 - lossRatio) * 100;

      document.getElementById("u-i400").textContent = Math.round(i400).toLocaleString("en-US") + " A";
      document.getElementById("u-i690").textContent = Math.round(i690).toLocaleString("en-US") + " A";
      document.getElementById("u-cut").textContent = "-" + currentCut.toFixed(1) + "%";
      document.getElementById("u-loss").textContent = "-" + lossCut.toFixed(1) + "% I2R";
      document.getElementById("u-note").textContent = "At " + kw + " kW over a " + len + " m feeder run, 690V AC on SolidESS-5000INTL reduces conductor current by " + currentCut.toFixed(1) + "% and copper I2R heat loss by " + lossCut.toFixed(1) + "% for equal cross-section.";
    }
    uPow.addEventListener("input", updateBusCompare);
    uLen.addEventListener("input", updateBusCompare);
    updateBusCompare();
  }
})();
