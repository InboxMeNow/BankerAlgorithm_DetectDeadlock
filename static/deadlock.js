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

    function buildMatrix(containerId, prefix, ariaName) {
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
          inp.setAttribute("aria-label", ariaName + " P" + i + " R" + j);
          inp.value = "0";
          td.appendChild(inp);
          tr.appendChild(td);
        }
        tbody.appendChild(tr);
      }
      table.appendChild(tbody);
      el.appendChild(table);
    }

    buildMatrix("allocMatrix", "allocation", "Allocation");
    buildMatrix("deadlockMatrix", "deadlock_request", "Request");

    $("sectionInputs").hidden = false;

    $("deadlockMsg").textContent = "";
    $("deadlockMsg").className = "result-msg";
    $("deadlockExtra").innerHTML = "";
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

  $("btnBuild").addEventListener("click", buildGrids);

  $("btnDeadlockDemo").addEventListener("click", () => {
    $("n").value = "2";
    $("m").value = "2";
    buildGrids();
    document.querySelectorAll("[data-avail]").forEach((inp, j) => {
      inp.value = String([0, 0][j]);
    });
    document.querySelectorAll('input[data-matrix="allocation"]').forEach((inp) => {
      const r = parseInt(inp.dataset.row, 10);
      const c = parseInt(inp.dataset.col, 10);
      const a = [
        [1, 0],
        [0, 1],
      ];
      inp.value = String(a[r][c]);
    });
    document.querySelectorAll('input[data-matrix="deadlock_request"]').forEach((inp) => {
      const r = parseInt(inp.dataset.row, 10);
      const c = parseInt(inp.dataset.col, 10);
      const q = [
        [0, 1],
        [1, 0],
      ];
      inp.value = String(q[r][c]);
    });
    clearFeedback();
    showFeedback("Đã nạp ví dụ bế tắc. Bấm « Kiểm tra bế tắc ».", false);
  });

  $("btnDeadlock").addEventListener("click", async () => {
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
    const allocation = readMatrix("allocation", n, m);
    const request_matrix = readMatrix("deadlock_request", n, m);

    const msgEl = $("deadlockMsg");
    const extraEl = $("deadlockExtra");
    msgEl.textContent = "";
    msgEl.className = "result-msg";
    extraEl.innerHTML = "";

    const btn = $("btnDeadlock");
    setButtonLoading(btn, true);
    msgEl.textContent = "Đang phân tích…";
    msgEl.className = "result-msg";

    try {
      const data = await postJSON("/api/deadlock", {
        n,
        m,
        available,
        allocation,
        request_matrix,
      });

      if (data.deadlock) {
        msgEl.textContent = "Kết luận: hệ thống đang ở trạng thái bế tắc.";
        msgEl.className = "result-msg err";
        const labels = data.deadlocked_labels || [];
        extraEl.innerHTML =
          "<p class=\"deadlock-detail\"><strong>Tiến trình bị bế tắc:</strong> " +
          labels.map((s) => `<span class="seq-chip seq-chip-warn">${s}</span>`).join(" ") +
          "</p>";
      } else {
        msgEl.textContent = "Kết luận: không phát hiện bế tắc (tồn tại chuỗi hoàn thành giả lập).";
        msgEl.className = "result-msg ok";
        const sim = data.simulated_finish_labels || [];
        if (sim.length > 0) {
          extraEl.innerHTML =
            "<p class=\"deadlock-detail\"><strong>Thứ tự giả lập hoàn thành (một khả năng):</strong> " +
            sim.map((s) => `<span class="seq-chip">${s}</span>`).join(" → ") +
            "</p>";
        }
      }
      scrollToEl("deadlockMsg");
    } catch (e) {
      msgEl.textContent = e.message || String(e);
      msgEl.className = "result-msg err";
      scrollToEl("deadlockMsg");
    } finally {
      setButtonLoading(btn, false);
    }
  });

  document.addEventListener("DOMContentLoaded", () => {
    buildGrids();
  });
})();
