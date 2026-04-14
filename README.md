# Bài tập 10 - Thuật toán Banker và nhận diện bế tắc

Dự án mô phỏng:
- Thuật toán an toàn (Safety Algorithm) trong Banker.
- Kiểm tra yêu cầu cấp phát tài nguyên của tiến trình.
- Thuật toán nhận diện bế tắc (Deadlock Detection).

Ứng dụng có giao diện web bằng Flask để nhập dữ liệu và xem kết quả trực quan.

## Công nghệ

- Python 3
- Flask

## Cài đặt

1. Tạo môi trường ảo (khuyến nghị):

```bash
python -m venv .venv
```

2. Kích hoạt môi trường ảo:

- Windows (PowerShell):

```powershell
.venv\Scripts\Activate.ps1
```

3. Cài thư viện:

```bash
pip install -r requirements.txt
```

## Chạy ứng dụng

```bash
python app.py
```

Sau đó mở trình duyệt tại:

`http://127.0.0.1:5000`

## Cấu trúc chính

- `app.py`: Flask app, các route giao diện và API.
- `banker.py`: triển khai thuật toán Banker + nhận diện bế tắc.
- `templates/`: các trang HTML (`home`, `banker`, `deadlock`).
- `static/`: file CSS/JS tĩnh cho giao diện.
- `demo/`: ảnh minh họa kết quả chạy thử.

## API chính

- `POST /api/safety`
  - Kiểm tra trạng thái an toàn và trả về chuỗi an toàn (nếu có).
- `POST /api/request`
  - Kiểm tra/cấp phát yêu cầu tài nguyên cho một tiến trình theo Banker.
- `POST /api/deadlock`
  - Nhận diện tiến trình bị bế tắc dựa trên `Available`, `Allocation`, `Request`.

## Ghi chú

- Dự án đang chạy ở chế độ debug trong `app.py`.
- Có thể đổi `host`/`port` trong đoạn `app.run(...)` nếu cần.
