# SocialSave — Facebook / Instagram / X video downloader

## Chạy trên máy tính
Yêu cầu: Node.js 20+, Python 3, yt-dlp và FFmpeg.

```bash
npm install
python -m pip install -U yt-dlp
npm start
```

Mở `http://localhost:3000`.

## Deploy lên Render
1. Tải project lên GitHub.
2. Vào Render, chọn **New > Blueprint** và kết nối repository có `render.yaml`.
3. Render sẽ build bằng Dockerfile, cài yt-dlp + FFmpeg và chạy web.
4. Mở URL Render cấp cho dịch vụ.

## Giới hạn
- Chỉ xử lý video công khai, không cần đăng nhập và bạn có quyền lưu.
- Không dùng cookie tài khoản, không truy cập nội dung riêng tư, không vượt DRM/paywall.
- Khả năng hỗ trợ thay đổi theo nền tảng; một số video có thể không tải được.
- Gói Render miễn phí có thể ngủ khi không hoạt động và có giới hạn tài nguyên/thời gian chạy.
- Dịch vụ giới hạn 8 yêu cầu/phút theo IP, thời gian xử lý tối đa 2 phút và kích thước tệp tối đa 500 MB.

## API
`POST /api/download`
```json
{ "url": "https://www.instagram.com/reel/..." }
```
Trả về tệp video hoặc JSON `{ "error": "..." }`.

`GET /api/health` trả về trạng thái máy chủ.
