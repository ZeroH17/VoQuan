# DESIGN — Võ Quán (Võ Đường Cổ Truyền & Thực Chiến)

## Identity
- **The one feeling:** Uy lực trầm tĩnh (composed martial power)
- **Signature / peak:** Màn mở đầu ghép 3 mảnh biểu tượng hổ lửa → tiếng gầm + 2 vòng sóng âm → đẩy mở đôi cánh cửa gỗ 3D bước vào lớp học Home (bóng mờ trước, 2 võ sinh hiện rõ sau)
- **Register:** direct

## Tokens (verbatim from `src/styles/tokens.css`)
```css
:root {
  --bg-obsidian: oklch(0.11 0.012 45);
  --bg-obsidian-hex: #0a0807;
  --bg-charcoal: oklch(0.16 0.014 55);
  --bg-charcoal-elev: oklch(0.21 0.016 55);
  --bg-stone: oklch(0.92 0.008 75);
  --bg-stone-elev: oklch(0.97 0.005 75);

  --ink-light: oklch(0.95 0.008 75);
  --ink-muted: oklch(0.76 0.014 65);
  --ink-dark: oklch(0.15 0.012 45);
  --ink-dark-muted: oklch(0.36 0.012 50);

  --cinnabar: oklch(0.54 0.19 28);
  --cinnabar-hover: oklch(0.47 0.19 28);
  --gold: oklch(0.75 0.14 75);
  --gold-bright: oklch(0.86 0.15 80);
  --gold-soft: oklch(0.75 0.14 75 / 0.28);

  --font-display: 'Oswald', system-ui, sans-serif;
  --font-body: 'Be Vietnam Pro', system-ui, sans-serif;

  --ease-out-quart: cubic-bezier(0.23, 1, 0.32, 1);
  --ease-in-out-quart: cubic-bezier(0.77, 0, 0.175, 1);
  --ease-door: cubic-bezier(0.32, 0.72, 0, 1);
}
```

## Typography
- **Display:** `Oswald` (500, 600, 700), tight architectural tracking (`-0.015em` trên tiêu đề hero, `0.06em` trên tên võ đường).
- **Text:** `Be Vietnam Pro` (400, 500, 600, 700), hiển thị dấu tiếng Việt rõ nét, line-height 1.55–1.65.
- **Forbidden:** Không dùng `Inter`, `Space Grotesk`, hoặc gradient text.

## Color rules
- **Tier:** Committed (nền gỗ đen/đá sáng chiếm ~85%, điểm nhấn đỏ chu sa `#c43a1f` và vàng đồng `#d9a03b` chiếm ~15%).
- **Contrast:** Chữ sáng trên nền đen/than ≥ 4.5:1; chữ tối trên nền đá sáng `#e9e7e2` ≥ 4.5:1.
- **Forbidden:** Purple-blue gradients, warm-cream/beige body background, glassmorphism trên card/panel.

## Motion vocabulary (≤ 3 families)
1. **Threshold & Illumination (`introSequence.js`, `heroReveal.js`)**: 3 mảnh SVG clip-path ghép lại → rung chấn nhẹ & vòng sóng âm → hai cánh cửa `rotateY(±108deg)` đẩy mở → bóng đen (`hero-fighters-shadow.jpg`) xuất hiện trước (`0.78s`), rồi ảnh thật (`hero-fighters.jpg`) sáng dần lên (`1.15s`).
2. **Horizontal Pointer/Drag Coverflow (`videoCarousel.js`)**: Circular 3-up stage (`center` rõ nét `scale(1)`, `left`/`right` kề bên `±64% scale(0.79)`), kéo chuột/chạm throttled bằng `requestAnimationFrame`.
3. **Editorial ScrollTrigger Entrances (`main.js`)**: Fade-up nhẹ (`y: 22–26px`) cho tiêu đề `#training` và 2 cột `#contact` (không dùng raw `window` scroll listener).

## Drop-in Media Slots
- Âm thanh tiếng gầm hổ: `public/audio/tiger-roar.mp3` (tự động phát khi 3 mảnh ghép hổ khóa chặt; dự phòng Web Audio API synth).
- Video tập luyện: `public/videos/training-1.mp4` .. `training-4.mp4` (tự động phát `<video controls>` khi bấm Play; dự phòng chế độ xem trước chuyển động).

## Rejected decisions
| What was tried | Why it lost | What is there instead |
|---|---|---|
| Canny/Sobel wireframe contour silhouette (`SilhouetteGen`) | Trông hơi giống nét vẽ viền điện tử, mất chất bóng đổ điện ảnh | Soft blurred backlit silhouette (`SilhouetteGen2`) giữ đúng 100% đường nét pixel khớp với `hero-fighters.jpg` |
| Lặp lại 1 ảnh cho video thứ 4 khi `image-generator` báo lỗi HTTP 503 | Làm giảm chất lượng đồng bộ của carousel | Giữ đúng 4 ảnh điện ảnh 100% độc bản (`video-1.jpg`, `video-2.jpg`, `video-3.jpg`, `video-5.jpg`) |

## Editing protocol
1. Đọc file này trước khi chỉnh sửa giao diện.
2. Mọi section mới phải tái sử dụng token màu, font và 1 trong 3 motion families hiện có.
3. Sau mỗi lần chỉnh sửa, chạy `node scripts/slopscan.mjs src` và `npm run build`.
