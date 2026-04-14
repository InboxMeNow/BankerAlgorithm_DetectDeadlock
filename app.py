"""
Giao diện web cho thuật toán Banker.
Chạy: python app.py  → mở http://127.0.0.1:5000
"""

from __future__ import annotations

import copy
from typing import Any, Dict, List, Tuple

from flask import Flask, jsonify, render_template, request

from banker import compute_need, detect_deadlock, is_safe, request_resources

app = Flask(__name__)


def _parse_int_list(
    raw: Any,
    expected_len: int | None,
    name: str,
    *,
    non_negative: bool = True,
) -> Tuple[List[int] | None, str | None]:
    if not isinstance(raw, list):
        return None, f"{name} phải là mảng số."
    out: List[int] = []
    for i, x in enumerate(raw):
        try:
            out.append(int(x))
        except (TypeError, ValueError):
            return None, f"{name}[{i}] không phải số nguyên hợp lệ."
        if non_negative and out[-1] < 0:
            return None, f"{name}[{i}] phải là số nguyên không âm."
    if expected_len is not None and len(out) != expected_len:
        return None, f"{name} cần đúng {expected_len} phần tử."
    return out, None


def _parse_matrix(raw: Any, rows: int, cols: int, name: str) -> Tuple[List[List[int]] | None, str | None]:
    if not isinstance(raw, list):
        return None, f"{name} phải là ma trận (mảng các hàng)."
    if len(raw) != rows:
        return None, f"{name} cần đúng {rows} hàng."
    matrix: List[List[int]] = []
    for r, row in enumerate(raw):
        row_list, err = _parse_int_list(row, cols, f"{name}[{r}]")
        if err:
            return None, err
        matrix.append(row_list or [])
    return matrix, None


@app.route("/")
def home():
    return render_template("home.html")


@app.route("/banker")
def banker_page():
    return render_template("banker.html")


@app.route("/deadlock")
def deadlock_page():
    return render_template("deadlock.html")


@app.post("/api/safety")
def api_safety():
    data = request.get_json(silent=True) or {}
    m = data.get("m")
    n = data.get("n")
    try:
        m = int(m)
        n = int(n)
    except (TypeError, ValueError):
        return jsonify({"ok": False, "error": "n và m phải là số nguyên dương."}), 400
    if m < 1 or n < 1:
        return jsonify({"ok": False, "error": "n và m phải ≥ 1."}), 400

    avail, err = _parse_int_list(data.get("available"), m, "Available")
    if err:
        return jsonify({"ok": False, "error": err}), 400
    max_m, err = _parse_matrix(data.get("max"), n, m, "Max")
    if err:
        return jsonify({"ok": False, "error": err}), 400
    alloc, err = _parse_matrix(data.get("allocation"), n, m, "Allocation")
    if err:
        return jsonify({"ok": False, "error": err}), 400

    need = compute_need(max_m, alloc)
    safe, seq = is_safe(avail, alloc, need)
    return jsonify(
        {
            "ok": True,
            "need": need,
            "safe": safe,
            "safe_sequence": seq,
            "safe_sequence_labels": [f"P{i}" for i in (seq or [])],
        }
    )


@app.post("/api/request")
def api_request():
    data = request.get_json(silent=True) or {}
    m = data.get("m")
    n = data.get("n")
    try:
        m = int(m)
        n = int(n)
    except (TypeError, ValueError):
        return jsonify({"ok": False, "error": "n và m phải là số nguyên dương."}), 400
    if m < 1 or n < 1:
        return jsonify({"ok": False, "error": "n và m phải ≥ 1."}), 400

    avail, err = _parse_int_list(data.get("available"), m, "Available")
    if err:
        return jsonify({"ok": False, "error": err}), 400
    max_m, err = _parse_matrix(data.get("max"), n, m, "Max")
    if err:
        return jsonify({"ok": False, "error": err}), 400
    alloc, err = _parse_matrix(data.get("allocation"), n, m, "Allocation")
    if err:
        return jsonify({"ok": False, "error": err}), 400

    try:
        pi = int(data.get("process_index"))
    except (TypeError, ValueError):
        return jsonify({"ok": False, "error": "Chỉ số tiến trình Pi phải là số nguyên."}), 400

    req, err = _parse_int_list(data.get("request"), m, "Request")
    if err:
        return jsonify({"ok": False, "error": err}), 400

    avail_w = copy.deepcopy(avail)
    alloc_w = copy.deepcopy(alloc)
    need_w = compute_need(max_m, alloc_w)

    granted, message = request_resources(pi, req, avail_w, alloc_w, need_w)

    return jsonify(
        {
            "ok": True,
            "granted": granted,
            "message": message,
            "available": avail_w,
            "allocation": alloc_w,
            "need": need_w,
        }
    )


@app.post("/api/deadlock")
def api_deadlock():
    """Nhận diện bế tắc: Available, Allocation, ma trận Request (n×m)."""
    data = request.get_json(silent=True) or {}
    m = data.get("m")
    n = data.get("n")
    try:
        m = int(m)
        n = int(n)
    except (TypeError, ValueError):
        return jsonify({"ok": False, "error": "n và m phải là số nguyên dương."}), 400
    if m < 1 or n < 1:
        return jsonify({"ok": False, "error": "n và m phải ≥ 1."}), 400

    avail, err = _parse_int_list(data.get("available"), m, "Available")
    if err:
        return jsonify({"ok": False, "error": err}), 400
    alloc, err = _parse_matrix(data.get("allocation"), n, m, "Allocation")
    if err:
        return jsonify({"ok": False, "error": err}), 400
    req_m, err = _parse_matrix(data.get("request_matrix"), n, m, "Request")
    if err:
        return jsonify({"ok": False, "error": err}), 400

    try:
        has_deadlock, deadlocked, simulated_order = detect_deadlock(avail, alloc, req_m)
    except ValueError as e:
        return jsonify({"ok": False, "error": str(e)}), 400

    indices = [i for i, d in enumerate(deadlocked) if d]
    return jsonify(
        {
            "ok": True,
            "deadlock": has_deadlock,
            "deadlocked": deadlocked,
            "deadlocked_indices": indices,
            "deadlocked_labels": [f"P{i}" for i in indices],
            "simulated_finish_order": simulated_order,
            "simulated_finish_labels": [f"P{i}" for i in simulated_order],
        }
    )


if __name__ == "__main__":
    app.run(debug=True, host="127.0.0.1", port=5000)
