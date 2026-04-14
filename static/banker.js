(function () {
  const { $, postJSON, setButtonLoading, scrollToEl } = window.OsLab;

  function getNM() {
    const n = parseInt($("n").value, 10);
    const m = parseInt($("m").value, 10);
    return { n, m };
  }

  function showFeedback(text, isError) {
    const el = $("userFeedback");
    if (!el) return;
    el.textContent = text || "";
    el.classList.remove("is-error", "is-success");
    if (!text) return;
    el.classList.add(isError ? "is-error" : "is-success");
  }

  function clearFeedback() {
    showFeedback("", false);
  }

  function buildGrids() {
    const { n, m } = getNM();
    if (n < 1 || m < 1 || Number.isNaN(n) || Number.isNaN(m)) {
      showFeedback("Nhập n và m là số nguyên dương (tối đa 32).", true);
      return;
    }
    if (n > 32 || m > 32) {
      showFeedback("Giới hạn n, m ≤ 32 để giao diện dễ dùng.", true);
      return;
    }

    clearFeedback();

    const availRow = $("availableRow");
    availRow.innerHTML = "";
    for (let j = 0; j < m; j++) {
      const wrap = document.createElement("label");
      wrap.className = "cell-label";
      const tag = document.createElement("span");
      tag.className = "resource-tag";
      tag.textContent = "R" + j;
      wrap.appendChild(tag);
      const inp = document.createElement("input");
      inp.type = "number";
      inp.min = "0";
      inp.step = "1";
      inp.dataset.avail = "1";
      inp.setAttribute("aria-label", "Available cho R" + j);
      inp.value = "0";
      wrap.appendChild(inp);
      availRow.appendChild(wrap);
    }

    const matrixAria = {
      max: "Max",
      allocation: "Allocation",
    };

    function buildMatrix(containerId, prefix) {
      const el = $(containerId);
      el.innerHTML = "";
      const table = document.createElement("table");
      table.setAttribute("role", "grid");
      const thead = document.createElement("thead");
      const hr = document.createElement("tr");
      hr.appendChild(document.createElement("th"));
      for (let j = 0; j < m; j++) {
        const th = document.createElement("th");
        th.scope = "col";
        th.textContent = "R" + j;
        hr.appendChild(th);
      }
      thead.appendChild(hr);
      table.appendChild(thead);
      const tbody = document.createElement("tbody");
      const ariaPrefix = matrixAria[prefix] || prefix;
      for (let i = 0; i < n; i++) {
        const tr = document.createElement("tr");
        const th = document.createElement("th");
        th.scope = "row";
        th.textContent = "P" + i;
        tr.appendChild(th);
        for (let j = 0; j < m; j++) {
          const td = document.createElement("td");
          const inp = document.createElement("input");
          inp.type = "number";
          inp.min = "0";
          inp.step = "1";
          inp.dataset.row = String(i);
          inp.dataset.col = String(j);
          inp.dataset.matrix = prefix;
          inp.setAttribute("aria-label", ariaPrefix + " P" + i + " R" + j);
          inp.value = "0";
          td.appendChild(inp);
          tr.appendChild(td);
        }
        tbody.appendChild(tr);
      }
      table.appendChild(tbody);
      el.appendChild(table);
    }

    buildMatrix("maxMatrix", "max");
    buildMatrix("allocMatrix", "allocation");

    const reqRow = $("requestRow");
    reqRow.innerHTML = "";
    for (let j = 0; j < m; j++) {
      const lab = document.createElement("label");
      lab.className = "cell-label";
      const tag = document.createElement("span");
      tag.className = "resource-tag";
      tag.textContent = "R" + j;
      lab.appendChild(tag);
      const inp = document.createElement("input");
      inp.type = "number";
      inp.min = "0";
      inp.step = "1";
      inp.dataset.req = "1";
      inp.setAttribute("aria-label", "Request cho R" + j);
      inp.value = "0";
      lab.appendChild(inp);
      reqRow.appendChild(lab);
    }

    $("reqPi").max = String(n - 1);
    const cur = parseInt($("reqPi").value, 10);
    $("reqPi").value = String(Number.isNaN(cur) ? 0 : Math.min(Math.max(0, cur), n - 1));

    $("sectionInputs").hidden = false;
    $("sectionResult").hidden = true;
    $("sectionRequest").hidden = false;

    $("needBlock").innerHTML = "";
    $("safetyMsg").textContent = "";
    $("safetyMsg").className = "result-msg";
    $("sequenceBlock").textContent = "";
    $("requestMsg").textContent = "";
    $("requestMsg").className = "result-msg";
  }

  function readAvailable(m) {
    const inputs = document.querySelectorAll("[data-avail]");
    const arr = [];
    for (let j = 0; j < m; j++) arr.push(parseInt(inputs[j].value, 10) || 0);
    return arr;
  }

  function readMatrix(prefix, n, m) {
    const inputs = document.querySelectorAll(`input[data-matrix="${prefix}"]`);
    const grid = [];
    for (let i = 0; i < n; i++) {
      grid[i] = [];
      for (let j = 0; j < m; j++) grid[i][j] = 0;
    }
    inputs.forEach((inp) => {
      const r = parseInt(inp.dataset.row, 10);
      const c = parseInt(inp.dataset.col, 10);
      grid[r][c] = parseInt(inp.value, 10) || 0;
    });
    return grid;
  }

  function fillFromState(available, allocation) {
    const m = available.length;
    const inputs = document.querySelectorAll("[data-avail]");
    for (let j = 0; j < m; j++) inputs[j].value = String(available[j]);

    const aInp = document.querySelectorAll('input[data-matrix="allocation"]');
    aInp.forEach((inp) => {
      const r = parseInt(inp.dataset.row, 10);
      const c = parseInt(inp.dataset.col, 10);
      inp.value = String(allocation[r][c]);
    });
  }

  $("btnBuild").addEventListener("click", buildGrids);

  $("btnDemo").addEventListener("click", () => {
    $("n").value = "5";
    $("m").value = "3";
    buildGrids();
    const avail = [3, 3, 2];
    const max = [
      [7, 5, 3],
      [3, 2, 2],
      [9, 0, 2],
      [2, 2, 2],
      [4, 3, 3],
    ];
    const alloc = [
      [0, 1, 0],
      [2, 0, 0],
      [3, 0, 2],
      [2, 1, 1],
      [0, 0, 2],
    ];
    document.querySelectorAll("[data-avail]").forEach((inp, j) => {
      inp.value = String(avail[j]);
    });
    document.querySelectorAll('input[data-matrix="max"]').forEach((inp) => {
      const r = parseInt(inp.dataset.row, 10);
      const c = parseInt(inp.dataset.col, 10);
      inp.value = String(max[r][c]);
    });
    document.querySelectorAll('input[data-matrix="allocation"]').forEach((inp) => {
      const r = parseInt(inp.dataset.row, 10);
      const c = parseInt(inp.dataset.col, 10);
      inp.value = String(alloc[r][c]);
    });
    document.querySelectorAll("[data-req]").forEach((inp, j) => {
      inp.value = j === 0 ? "1" : j === 2 ? "2" : "0";
    });
    $("reqPi").value = "1";
    clearFeedback();
    showFeedback("Đã điền ví dụ kinh điển (5 tiến trình, 3 tài nguyên). Bạn có thể bấm « Kiểm tra an toàn ».", false);
  });

  $("btnSafety").addEventListener("click", async () => {
    const { n, m } = getNM();
    if (Number.isNaN(n) || Number.isNaN(m) || n < 1 || m < 1 || n > 32 || m > 32) {
      showFeedback("n và m phải là số nguyên trong khoảng 1..32.", true);
      return;
    }
    if ($("sectionInputs").hidden) {
      showFeedback('Hãy bấm « Tạo / làm mới bảng » trước khi nhập số liệu.', true);
      return;
    }
    clearFeedback();

    const available = readAvailable(m);
    const max = readMatrix("max", n, m);
    const allocation = readMatrix("allocation", n, m);

    $("sectionResult").hidden = false;
    const needBlock = $("needBlock");
    const safetyMsg = $("safetyMsg");
    const seqBlock = $("sequenceBlock");
    safetyMsg.textContent = "";
    safetyMsg.className = "result-msg";
    needBlock.innerHTML = "";
    seqBlock.innerHTML = "";

    const btn = $("btnSafety");
    setButtonLoading(btn, true);
    safetyMsg.textContent = "Đang tính toán…";
    safetyMsg.className = "result-msg";

    try {
      const data = await postJSON("/api/safety", { n, m, available, max, allocation });
      const need = data.need;
      let html = '<div class="need-table"><strong>Need = Max − Allocation</strong><table><thead><tr><th></th>';
      for (let j = 0; j < m; j++) html += `<th scope="col">R${j}</th>`;
      html += "</tr></thead><tbody>";
      for (let i = 0; i < n; i++) {
        html += `<tr><th scope="row">P${i}</th>`;
        for (let j = 0; j < m; j++) html += `<td>${need[i][j]}</td>`;
        html += "</tr>";
      }
      html += "</tbody></table></div>";
      needBlock.innerHTML = html;

      if (data.safe) {
        safetyMsg.textContent = "Kết luận: trạng thái hiện tại là an toàn.";
        safetyMsg.className = "result-msg ok";
        const labels = data.safe_sequence_labels || [];
        seqBlock.innerHTML =
          "<strong>Một chuỗi an toàn có thể là:</strong> " +
          labels.map((s) => `<span class="seq-chip">${s}</span>`).join(" → ");
      } else {
        safetyMsg.textContent = "Kết luận: trạng thái không an toàn (không tồn tại chuỗi an toàn).";
        safetyMsg.className = "result-msg err";
      }
      scrollToEl("sectionResult");
    } catch (e) {
      safetyMsg.textContent = e.message || String(e);
      safetyMsg.className = "result-msg err";
      scrollToEl("sectionResult");
    } finally {
      setButtonLoading(btn, false);
    }
  });

  $("btnRequest").addEventListener("click", async () => {
    const { n, m } = getNM();
    if (Number.isNaN(n) || Number.isNaN(m) || n < 1 || m < 1 || n > 32 || m > 32) {
      showFeedback("n và m phải là số nguyên trong khoảng 1..32.", true);
      return;
    }
    if ($("sectionInputs").hidden) {
      showFeedback('Hãy bấm « Tạo / làm mới bảng » trước.', true);
      return;
    }
    clearFeedback();

    const available = readAvailable(m);
    const max = readMatrix("max", n, m);
    const allocation = readMatrix("allocation", n, m);
    const process_index = parseInt($("reqPi").value, 10);
    if (Number.isNaN(process_index) || process_index < 0 || process_index >= n) {
      showFeedback(`Chỉ số tiến trình phải nằm trong khoảng 0..${n - 1}.`, true);
      return;
    }
    const reqInputs = document.querySelectorAll("[data-req]");
    const request = [];
    for (let j = 0; j < m; j++) request.push(parseInt(reqInputs[j].value, 10) || 0);

    const el = $("requestMsg");
    el.textContent = "";
    el.className = "result-msg";

    const btn = $("btnRequest");
    setButtonLoading(btn, true);
    el.textContent = "Đang kiểm tra…";
    el.className = "result-msg";

    try {
      const data = await postJSON("/api/request", {
        n,
        m,
        available,
        max,
        allocation,
        process_index,
        request,
      });
      el.textContent = data.message;
      el.className = "result-msg " + (data.granted ? "ok" : "err");
      if (data.granted) {
        fillFromState(data.available, data.allocation);
        $("sectionResult").hidden = true;
        $("needBlock").innerHTML = "";
        $("safetyMsg").textContent = "";
        $("safetyMsg").className = "result-msg";
        $("sequenceBlock").innerHTML = "";
        showFeedback("Đã cập nhật Available và Allocation. Nên bấm « Kiểm tra an toàn » lại để xem Need và chuỗi mới.", false);
        scrollToEl("sectionInputs");
      }
    } catch (e) {
      el.textContent = e.message || String(e);
      el.className = "result-msg err";
    } finally {
      setButtonLoading(btn, false);
    }
  });

  document.addEventListener("DOMContentLoaded", () => {
    buildGrids();
  });
})();
