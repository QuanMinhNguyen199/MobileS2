# MobileS2 — GeoAgent

GeoAgent là trợ lý AI của Sở Khoa học và Công nghệ Hà Nội. Repository này chứa giao diện web/mobile dựng bằng React + Vite, theo bộ nhận diện Sở KH&CN (Xanh lam KH&CN, Vàng Thổ, Trắng Kim), có giao diện sáng và tối.

Yêu cầu Node.js 22.12+ và npm.

## Chạy trên máy

```sh
npm ci
npm run dev
```

## Cấu trúc chính

| Thư mục | Nội dung |
|---|---|
| `src/improved/` | Bản giao diện đang chạy (`src/Shell.jsx` chỉ nạp bản này). Mọi thay đổi giao diện đưa vào đây. |
| `src/original/` | Bản gốc cũ, giữ để tham chiếu, không chạy và không sửa. |
| `src/index.css` | CSS của bản chính, viết dưới `:root[data-variant="improved"]`. |
| `tokens/` | Design token (màu, kiểu chữ, bo góc, đổ bóng), khớp Figma. Xem `tokens/README.md`. |
| `public/app/` | Logo, icon cài đặt app (PWA). |
| `public/geoagent-icons/` | Thư viện icon và trang token, sinh bằng `npm run icons:export`. |
| `figma-plugin/` | Plugin Figma **Sở KH&CN DS Builder**: dựng và đồng bộ design system trong Figma. |

## Design token

Token nằm ở `tokens/geoagent.tokens.json`, chia ba tầng Global → Alias → Component. Alias có cả bản sáng và bản tối.

```sh
npm run tokens        # sinh src/tokens.css và cập nhật bảng token trong figma-plugin/code.js
npm run tokens:check  # kiểm tra src/tokens.css và plugin có khớp tokens JSON không
```

Không sửa tay `src/tokens.css`. Component dùng class theo token tầng Component (`bg-sidebar-bg`, `text-message`, `rounded-bubble`…), không dùng mã màu cứng hay `dark:`.

## Plugin Figma

Plugin **Sở KH&CN DS Builder** (`figma-plugin/`) dựng design system Sở KH&CN trong Figma, kể cả từ file trống. Trong Figma: **Plugins → Development → Import plugin from manifest…**, chọn `figma-plugin/manifest.json`. Plugin có các lệnh:

- **Dựng design system (tạo mới hoặc cập nhật)**: file trống thì tạo trang "GeoAgent Design System" với khung `GeoAgent DS` gồm:
  - 01 Màu, 02 Kiểu chữ, 03 Bo góc và đổ bóng, 04 Icon (82 icon của web), 05 Component;
  - bộ biến, 16 kiểu chữ, 5 đổ bóng;
  - toàn bộ component theo web (avatar, nút, sidebar, tin nhắn, bảng, ô soạn tin, menu, hộp thoại…);
  - khung bản tối `GeoAgent DS · Dark`.

  File đã dựng thì cập nhật theo token và code hiện tại. Cuối lệnh có báo cáo tự kiểm tra và nút tải `tokens.json`.
- **Dùng component của trang Design System**: instance trên trang đang mở mà component gốc nằm ở file/thư viện khác được đổi sang component cùng tên (cùng bộ, biến thể khớp nhiều thuộc tính nhất) trong khung `GeoAgent DS` của file. Component không có bản tương ứng được giữ nguyên và liệt kê trong báo cáo.
- **Cập nhật màu trang đang mở**: cho trang vẽ tay (vd. trang Mobile). Đồng bộ biến, rồi gắn mọi màu tô cứng vào biến màu đúng vai trò (chữ, viền hay nền). Plugin nhận ra cả màu của các bảng token cũ (bản thuế) và đổi màu gradient. Lệnh cũng sửa vai trò gắn sai từ file cũ: khối lớn (từ 200 × 200) gắn `brand/brand` chuyển sang `sidebar/frame`, chữ trên khối đó gắn `text/on-brand` chuyển sang `sidebar/on-frame`. Màu không nhận ra được giữ nguyên và liệt kê trong báo cáo. Gồm cả lớp bên trong instance (icon lồng trong component hay mang màu cũ đặt đè).
- **Chuyển sang giao diện sáng / tối**: đổi mọi màu đã gắn biến của vùng chọn (không chọn gì: cả trang) sang biến cùng tên ở bộ sáng hoặc bộ Dark, kể cả lớp trong instance và gradient nền. Muốn có cả hai bản của một trang: nhân bản trang rồi chuyển mỗi bản sang một giao diện.
- **Chỉ đồng bộ biến (Sáng + Tối)**: chỉ tạo hoặc cập nhật bộ biến theo `tokens/geoagent.tokens.json`:

  | Bộ biến | Mode | Nội dung |
  |---|---|---|
  | `GeoAgent / Global` | Value | Mã màu gốc (ẩn khỏi bộ chọn màu) |
  | `GeoAgent / Alias` | Light, Dark | Màu vai trò; mỗi mode trỏ về một màu gốc |
  | `GeoAgent / Component` | Value | Bộ phận component, trỏ về Alias nên đổi theo mode Light/Dark |
  | `GeoAgent / Size` | Value | Bo góc `radius/*` |

Gói Figma Free (Starter) chỉ cho 1 mode mỗi bộ biến. Khi đó plugin tạo thêm `GeoAgent / Alias Dark` và `GeoAgent / Component Dark` (cùng tên biến, chỉ chứa bản tối). Gói Professional trở lên có mode Dark trong `GeoAgent / Alias`: chọn khung → **Appearance** để đổi giao diện.

Dữ liệu trong `figma-plugin/code.js` sinh tự động, không sửa tay. `npm run tokens` cập nhật màu, kiểu chữ, đổ bóng và bo góc. `npm run icons:export` cập nhật bộ icon. Sau đó chạy lại plugin.

## Deploy GitHub Pages bằng GitHub Actions

Workflow: `.github/workflows/deploy-pages.yml`.

1. Đưa mã nguồn lên nhánh `main` của repository `QuanMinhNguyen199/MobileS2`.
2. Trong repository, mở **Settings → Pages → Build and deployment → Source**, chọn **GitHub Actions**.
3. Trong tab **Actions**, chọn **Deploy GeoAgent to GitHub Pages → Run workflow** nếu lần push đầu diễn ra trước khi bật Pages.
4. Mở URL trong kết quả deployment sau khi workflow thành công.

Địa chỉ dự kiến: https://quanminhnguyen199.github.io/MobileS2/

Trang icon: https://quanminhnguyen199.github.io/MobileS2/geoagent-icons/index.html

Trang token: https://quanminhnguyen199.github.io/MobileS2/geoagent-icons/tokens.html

Mỗi lần push lên `main`, workflow cài dependency từ lockfile, xuất icon, build rồi deploy thư mục `dist`. Không cần commit `node_modules` hoặc `dist`, không cần thêm token cá nhân.

Vite dùng `base: "./"`; ảnh runtime dùng `import.meta.env.BASE_URL`, liên kết trong trang icon dùng đường dẫn tương đối. Vì vậy bản build chạy được ở cả đường dẫn gốc và dưới thư mục repository.

## Build và xem trước

```sh
npm run icons:export
npm run build
npm run preview
```

`dist/` là bộ file tĩnh để deploy. Xem qua HTTP bằng lệnh preview; không mở `index.html` bằng `file://`.

## Deploy thủ công từ file ZIP

Nếu không dùng GitHub Actions: build như trên rồi nén **nội dung bên trong** `dist/` thành ZIP (thư mục `release/` dùng để chứa file này và không được đưa lên repository).

Giải nén lên thư mục gốc của một nhánh `gh-pages` hoặc repository chỉ chứa site tĩnh. `index.html` phải nằm ngay ở gốc nhánh, cùng `assets/`, `login/` và `geoagent-icons/`. Chọn **Settings → Pages → Source: Deploy from a branch**, chọn nhánh đó và thư mục **/(root)**. Chỉ chọn một trong hai cách deploy.

File ZIP là bản chụp tại thời điểm build; sau khi sửa mã nguồn cần build và đóng gói lại.

## Phạm vi bản demo

Đăng nhập và phản hồi AI hiện là mô phỏng trong frontend; số liệu trong hội thoại mẫu chỉ để minh họa. GitHub Pages phục vụ giao diện tĩnh, không cung cấp API hay máy chủ xác thực cho ứng dụng này.

Tài liệu: [Vite — static deploy](https://vite.dev/guide/static-deploy), [GitHub — deploy bằng Actions](https://docs.github.com/en/get-started/start-your-journey/deploying-your-website-automatically).
