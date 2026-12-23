# Bé Khám Phá 3 Tuổi — Tráo Thẻ, Nhận Biết & Âm Thanh Quanh Bé

Ứng dụng học tập hoàn toàn tiếng Việt, hoạt động **offline 100%**, thiết kế riêng cho trẻ 2–4 tuổi trong hệ sinh thái **Siêu App Bé Học** (`APP chung`).

## Nội dung chính

- **🃏 25 chủ đề Tráo Thẻ (663 thẻ tiếng Việt):** Động vật nuôi, Động vật hoang dã, Động vật dưới nước, Động vật có cánh, Côn trùng, Trái cây, Rau củ, Đồ ăn, Màu sắc, Hình khối 2D, Số đếm 0–10, Thẻ chấm 1–10, Cơ thể bé, Gia đình, Cảm xúc, Thời tiết, Phương tiện giao thông, Xe công trình, Tàu thuyền, Đồ chơi, Quần áo, Đồ phòng khách / bếp / tắm / ngủ. Hỗ trợ chạm nghe lại và chế độ **Tự tráo**.
- **🎮 5 Trò Chơi Nhận Biết (không cần biết chữ):** Nghe & Chạm Hình, Đập Bóng Bay, Tìm Bóng Sự Vật, Lật Thẻ Trí Nhớ (4 hoặc 6 ô), Đếm 1–5 Cùng Bé.
- **🐾 4 Nhóm Âm Thanh Quanh Bé (88 mục):** Tiếng kêu động vật, Âm thanh con người, Âm thanh thiên nhiên, Tiếng nhạc cụ — gồm 2 chế độ *Nghe khám phá* và *Nghe đoán hình*.

## Tài nguyên nguyên bản 100%

- Toàn bộ **751 hình ảnh minh họa SVG** được tạo nguyên bản.
- Toàn bộ **751 file âm thanh MP3 tiếng Việt** được tổng hợp mới bằng **VieNeu-TTS v3 Turbo** (giọng `ngoc_huyen`, 24 kHz mono).

## Ảnh thẻ AI chân thực (FLUX-1-schnell)

- **634/663 thẻ** đang hiển thị ảnh nhiếp ảnh chân thực tạo bằng `black-forest-labs/FLUX-1-schnell` qua DeepInfra: JPEG **1024×1024**, 4 bước suy luận, phong cách đời thật (không hoạt hình).
- Ảnh lưu riêng tại `assets/cards-photo/<chủ đề>/<mã thẻ>.jpg`; **toàn bộ SVG gốc trong `assets/cards/` được giữ nguyên**. Danh sách thẻ dùng ảnh được sinh tự động vào `src/generated-photo-cards.js`; thẻ không có trong danh sách tiếp tục dùng SVG, và thẻ tự quay về SVG gốc nếu ảnh JPG không tải được.
- **29 thẻ vẫn dùng SVG gốc có chủ ý:** 18 thẻ hình khối và 10 thẻ chấm (FLUX-1-schnell vẽ sai hình/đếm sai số chấm nên không dùng ảnh AI để tránh dạy sai), cùng thẻ cảm xúc “Lả lơi” (nhãn chưa phù hợp với trẻ 2–4 tuổi, cần chủ máy quyết định đổi hoặc bỏ).
- Prompt: `scripts/photo-card-prompts.json`. Trạng thái/chi phí/seed từng ảnh: `scripts/photo-card-state.json`.

Cài lại/thêm ảnh còn thiếu (khóa chỉ đặt trong biến môi trường, không ghi vào mã nguồn):

```powershell
$env:DEEPINFRA_API_KEY = '...'
node scripts/generate-photo-cards.mjs                    # chỉ tạo ảnh còn thiếu, tự ghi manifest
node scripts/generate-photo-cards.mjs --dry-run          # chỉ sinh prompt, không gọi API
node scripts/generate-photo-cards.mjs --topics do-an --force --variant 2
```
