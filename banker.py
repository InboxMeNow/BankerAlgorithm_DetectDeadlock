"""
Thuật toán Banker (an toàn, cấp phát) và nhận diện bế tắc.
n = số tiến trình, m = số loại tài nguyên.
"""

from __future__ import annotations

from typing import List, Optional, Tuple


def _vec_le(a: List[int], b: List[int]) -> bool:
    """True nếu mọi phần tử a[i] <= b[i]."""
    return all(x <= y for x, y in zip(a, b))


def _vec_add(a: List[int], b: List[int]) -> List[int]:
    return [x + y for x, y in zip(a, b)]


def detect_deadlock(
    available: List[int],
    allocation: List[List[int]],
    request_matrix: List[List[int]],
) -> Tuple[bool, List[bool], List[int]]:
    """
    Thuật toán nhận diện bế tắc (Allocation + Request hiện tại).

    Khởi tạo:
      Work = Available
      Finish[i] = true nếu Allocation_i toàn 0, ngược lại false.

    Lặp: tìm i sao cho Finish[i]=false và Request_i ≤ Work;
         Work += Allocation_i, Finish[i]=true.
    Nếu còn Finish[i]=false thì hệ bế tắc và Pi là tiến trình bế tắc.

    Trả về:
      (có_bế_tắc, deadlocked[i] True nếu Pi bế tắc, danh_sách_chỉ_số_i_đã_giả_lập_hoàn_thành_theo_thứ_tự).
    """
    n = len(allocation)
    m = len(available)
    if len(request_matrix) != n:
        raise ValueError("Request: số hàng phải bằng n.")
    for i, row in enumerate(request_matrix):
        if len(row) != m:
            raise ValueError(f"Request hàng {i} phải có độ dài m = {m}.")

    work = available[:]
    finish = [all(allocation[i][j] == 0 for j in range(m)) for i in range(n)]
    simulated_order: List[int] = []

    while True:
        found = False
        for i in range(n):
            if finish[i]:
                continue
            if _vec_le(request_matrix[i], work):
                work = _vec_add(work, allocation[i])
                finish[i] = True
                simulated_order.append(i)
                found = True
                break
        if not found:
            break

    deadlocked = [not finish[i] for i in range(n)]
    return any(deadlocked), deadlocked, simulated_order


def compute_need(max_matrix: List[List[int]], allocation: List[List[int]]) -> List[List[int]]:
    """Need[i,j] = Max[i,j] - Allocation[i,j]."""
    n = len(max_matrix)
    return [[max_matrix[i][j] - allocation[i][j] for j in range(len(max_matrix[0]))] for i in range(n)]


def is_safe(
    available: List[int],
    allocation: List[List[int]],
    need: List[List[int]],
) -> Tuple[bool, Optional[List[int]]]:
    """
    Thuật toán an toàn.
    Work: độ dài m (mỗi loại tài nguyên).
    Finish: độ dài n (mỗi tiến trình).

    Trả về (True, safe_sequence) nếu an toàn, ngược lại (False, None).
    safe_sequence là thứ tự các tiến trình có thể chạy xong (một chuỗi an toàn).
    """
    n = len(allocation)
    work = available[:]
    finish = [False] * n
    safe_sequence: List[int] = []

    while len(safe_sequence) < n:
        found = False
        for i in range(n):
            if finish[i]:
                continue
            if _vec_le(need[i], work):
                work = _vec_add(work, allocation[i])
                finish[i] = True
                safe_sequence.append(i)
                found = True
                break
        if not found:
            return False, None

    return True, safe_sequence


def request_resources(
    process_index: int,
    request: List[int],
    available: List[int],
    allocation: List[List[int]],
    need: List[List[int]],
) -> Tuple[bool, str]:
    """
    Kiểm tra yêu cầu cấp phát tài nguyên cho P(process_index).

    Nếu cấp phát được: cập nhật available, allocation, need tại chỗ và trả (True, message).
    Nếu không: trạng thái không đổi, trả (False, message).
    """
    i = process_index
    n = len(allocation)
    if i < 0 or i >= n:
        return False, f"Lỗi: chỉ số tiến trình {i} không hợp lệ (0..{n - 1})."

    if len(request) != len(available):
        return False, "Lỗi: độ dài Request không khớp số loại tài nguyên."

    # 1. Request_i <= Need_i
    if not _vec_le(request, need[i]):
        return False, "Lỗi: yêu cầu vượt quá Need (vượt mức tối đa đã khai báo)."

    # 2. Request_i <= Available
    if not _vec_le(request, available):
        return False, "Pi phải chờ: tài nguyên chưa đủ (Request > Available)."

    # Lưu để rollback
    old_avail = available[:]
    old_alloc_row = allocation[i][:]
    old_need_row = need[i][:]

    # 3. Giả định cấp phát
    for j in range(len(available)):
        available[j] -= request[j]
        allocation[i][j] += request[j]
        need[i][j] -= request[j]

    safe, _ = is_safe(available, allocation, need)
    if safe:
        return True, "Cấp phát thành công: trạng thái an toàn."

    # Rollback
    available[:] = old_avail
    allocation[i][:] = old_alloc_row
    need[i][:] = old_need_row
    return False, "Pi phải chờ: sau khi cấp phát thử, hệ thống không an toàn (đã hồi phục trạng thái)."
