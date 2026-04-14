/**
 * Dùng chung: theme, fetch JSON, nút loading.
 * Load trước banker.js / deadlock.js
 */
(function () {
  function $(id) {
    return document.getElementById(id);
  }

  function initThemeToggle() {
    const btn = $("btnTheme");
    if (!btn) return;
    const apply = () => {
      const t = document.documentElement.getAttribute("data-theme") || "dark";
      btn.setAttribute("aria-pressed", t === "light" ? "true" : "false");
    };
    apply();
    btn.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme") || "dark";
      const next = cur === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("banker-theme", next);
      apply();
    });
  }

  async function postJSON(url, body) {
    let res;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } catch (e) {
      throw new Error("Không thể kết nối máy chủ. Hãy kiểm tra app Flask đang chạy.");
    }
    let data = null;
    try {
      data = await res.json();
    } catch (e) {
      if (!res.ok) {
        throw new Error("Máy chủ trả về lỗi không hợp lệ. Vui lòng thử lại.");
      }
      throw new Error("Dữ liệu phản hồi từ máy chủ không hợp lệ.");
    }
    if (!res.ok) throw new Error(data.error || "Yêu cầu thất bại.");
    return data;
  }

  function setButtonLoading(btn, loading) {
    if (!btn) return;
    btn.disabled = loading;
    btn.classList.toggle("loading", loading);
    btn.setAttribute("aria-busy", loading ? "true" : "false");
  }

  function scrollToEl(id) {
    const el = $(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  document.addEventListener("DOMContentLoaded", () => {
    if ($("btnTheme")) initThemeToggle();
  });

  window.OsLab = { $, initThemeToggle, postJSON, setButtonLoading, scrollToEl };
})();
