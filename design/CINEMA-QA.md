# CINEMA-QA — Võ Quán

| # | Check | Status | Evidence |
|---|-------|--------|----------|
| 1 | slopscan exit 0, all suppressions carry real reasons | PASS | `Summary: 0 fails, 0 warns, 0 suppressed` (`src/` và `index.html`) |
| 2 | Production Vite build | PASS | `npm run build` hoàn tất 0 lỗi (`dist/index.html`, `dist/assets/*.css`, `dist/assets/*.js`) |
| 3 | All image asset references resolve in `dist/` | PASS | Kiểm tra tự động toàn bộ `/assets/*.jpg` trong `dist/` (xem output terminal) |
| 4 | Tiger emblem & dojo door visual inspection (`read_file`) | PASS | `tiger-emblem.jpg` đối xứng, không chữ; `dojo-door.jpg` thẳng góc, không méo phối cảnh |
| 5 | Hero fighters & pixel-aligned shadow visual inspection (`read_file`) | PASS | `hero-fighters.jpg` 2 võ sinh nằm bên phải; `hero-fighters-shadow.jpg` tạo bằng C# khớp pixel 100% (`1344×756`) |
| 6 | Training stills visual inspection (`read_file`) | PASS | 4 ảnh điện ảnh độc bản đồng nhất trang phục và ánh sáng võ đường (`video-1`, `video-2`, `video-3`, `video-5`) |
| 7 | Motion budget ≤ 3 families, zero raw scroll listeners | PASS | Kiểm chứng qua `slopscan` (0 `RAW_SCROLL_LISTENER`, 0 `TRANSITION_ALL`, 0 `POINTER_NO_RAF`) |
| 8 | Reduced-motion & no-JS fallback | PASS | `#intro-stage` mặc định `display: none`; hero mặc định `opacity: 1`; media query `prefers-reduced-motion` đầy đủ |
| 9 | Sound policy (gesture-safe, mute toggle, drop-in mp3) | PASS | Tự động dò `/audio/tiger-roar.mp3`, có synth dự phòng, mặc định âm lượng `0.55`, nút tắt/bật ở header & nút gợi ý nếu autoplay bị chặn |
| 10 | Live browser screenshot QA (1440×900 & 390×844) | PENDING | Browser subagent báo chưa bật Chrome remote debugging (`chrome://inspect/#remote-debugging`); cần bật remote debugging hoặc mở xem trực tiếp tại `http://localhost:4173/` |

**Verdict:** Build & static QA PASS. Chờ kiểm tra trực quan trực tiếp trên Chrome (`http://localhost:4173/`).
