// GeoAgent Icons: bộ icon của GeoAgent dựng trên Lucide (lucide-react, giấy phép ISC).
// Mỗi icon chức năng trỏ tới một icon Lucide; tên, nhóm và nhãn tiếng Việt là của GeoAgent.
// Riêng "assistant" là dấu hiệu thương hiệu tự vẽ (Lucide không có): lưới 24 × 24, dạng khối như logo GeoAgent.
// Dùng chung cho component React (icons.jsx) và script xuất SVG (scripts/export-geoagent-icons.mjs).

// Độ dày nét hiển thị (px), giữ nguyên ở mọi cỡ icon. Đổi một chỗ này để chỉnh cả bộ.
export const STROKE = 1.75;

// platforms: bản riêng cho iPhone / Android khi thói quen hai nền tảng khác nhau; không có thì dùng bản chung
const item = (label, group, lucide, platforms) => ({ label, group, lucide, ...(platforms ? { platforms } : {}) });
const custom = (label, group, ...nodes) => ({ label, group, nodes });
// Phần hình vẽ theo tọa độ 512 của logo: thu nhỏ vào lưới 24 (cả hình cao 382 đơn vị → 22, căn giữa), mặc định tô đặc
const BRAND = "matrix(0.0576 0 0 0.0576 -2.75 -2.11)";
const brand = (tag, attrs) => [tag, { fill: "currentColor", stroke: "none", transform: BRAND, ...attrs }];

// Ba bộ icon: dùng chung (mặc định), iPhone, Android
export const PLATFORMS = [
  { id: "shared", label: "Dùng chung" },
  { id: "ios", label: "iPhone" },
  { id: "android", label: "Android" },
];

// Tên icon Lucide cho một nền tảng (bản riêng nếu có, không thì bản chung)
export const lucideFor = (def, platform = "shared") => (platform !== "shared" && def.platforms?.[platform]) || def.lucide;

export const ICON_GROUPS = [
  { id: "navigation", label: "Điều hướng" },
  { id: "conversation", label: "Hội thoại" },
  { id: "compose", label: "Soạn tin" },
  { id: "knowledge", label: "Tài liệu & nguồn" },
  { id: "feedback", label: "Phản hồi & trạng thái" },
  { id: "ai", label: "Trợ lý AI" },
  { id: "data", label: "Bản đồ & dữ liệu" },
];

export const ICONS = {
  menu: item("Mở danh sách", "navigation", "Menu"),
  close: item("Đóng", "navigation", "X"),
  back: item("Quay lại", "navigation", "ArrowLeft", { ios: "ChevronLeft", android: "ArrowLeft" }),
  "chevron-down": item("Mở rộng", "navigation", "ChevronDown"),
  "chevron-up": item("Thu gọn", "navigation", "ChevronUp"),
  more: item("Tùy chọn", "navigation", "Ellipsis", { ios: "Ellipsis", android: "EllipsisVertical" }),
  filter: item("Lọc", "navigation", "ListFilter"),
  settings: item("Cài đặt", "navigation", "SlidersHorizontal"),
  cog: item("Thiết lập", "navigation", "Settings"),
  notification: item("Thông báo", "navigation", "Bell"),
  "sign-in": item("Đăng nhập", "navigation", "LogIn"),
  "sign-out": item("Đăng xuất", "navigation", "LogOut"),
  search: item("Tìm kiếm", "conversation", "Search"),
  chat: item("Hội thoại", "conversation", "MessageSquareText"),
  "new-chat": item("Hội thoại mới", "conversation", "MessageSquarePlus"),
  edit: item("Soạn mới", "conversation", "SquarePen"),
  group: item("Phòng hội thoại", "conversation", "Users"),
  "group-add": item("Thêm thành viên", "conversation", "UserPlus"),
  unread: item("Chưa đọc", "conversation", "MessageSquareDot"),
  "temporary-chat": item("Trò chuyện tạm thời", "conversation", "MessageSquareDashed"),
  rename: item("Đổi tên", "conversation", "Pencil"),
  delete: item("Xóa", "conversation", "Trash2"),
  reply: item("Trả lời", "conversation", "Reply"),
  pin: item("Ghim", "conversation", "Pin"),
  unpin: item("Bỏ ghim", "conversation", "PinOff"),
  forward: item("Chuyển tiếp", "conversation", "Forward"),
  select: item("Chọn nhiều", "conversation", "SquareCheck"),
  quote: item("Trích dẫn", "conversation", "Quote"),
  bookmark: item("Lưu", "conversation", "Bookmark"),
  mute: item("Tắt thông báo", "conversation", "BellOff"),
  archive: item("Lưu trữ", "conversation", "Archive"),
  mention: item("Nhắc tên", "conversation", "AtSign"),
  translate: item("Dịch", "conversation", "Languages"),
  embed: item("Mã nhúng", "knowledge", "SquareCode"),
  report: item("Báo cáo", "feedback", "CircleAlert"),
  flag: item("Gắn cờ", "feedback", "Flag"),
  pending: item("Đang gửi", "feedback", "Clock"),
  read: item("Đã đọc", "feedback", "CheckCheck"),
  favorite: item("Yêu thích", "conversation", "Star"),
  // Dấu hiệu thương hiệu, lấy từ public/app/logo.svg (bỏ nền ô vuông xanh): chữ G khối đặc ôm bong bóng hội thoại,
  // hai mắt và ăng-ten. Giữ dạng khối như logo (không chuyển sang nét) để nhận ra ngay; đơn sắc, màu theo currentColor.
  // Hình vẽ ở hệ tọa độ 512 của logo rồi thu về lưới 24 bằng BRAND (cùng một ma trận cho mọi phần).
  assistant: custom(
    "Trợ lý GeoAgent",
    "conversation",
    brand("path", { d: "M298.3 118.7A160 160 0 1 0 414 248H352V293A55 55 0 0 1 297 348H240L177 382 185 339.1A55 55 0 0 1 160 293V253A55 55 0 0 1 215 198H306.3Z" }),
    brand("circle", { cx: 227, cy: 273, r: 17 }),
    brand("circle", { cx: 285, cy: 273, r: 17 }),
    brand("path", { d: "M294 113 336 67", fill: "none", stroke: "currentColor", strokeWidth: 15, strokeLinecap: "round" }),
    brand("circle", { cx: 336, cy: 67, r: 18 })
  ),
  plus: item("Thêm", "compose", "Plus"),
  attach: item("Đính kèm tệp", "compose", "Paperclip"),
  camera: item("Chụp ảnh", "compose", "Camera"),
  image: item("Chọn ảnh", "compose", "Image"),
  "text-format": item("Định dạng chữ", "compose", "Baseline"),
  send: item("Gửi tin nhắn", "compose", "ArrowUp", { ios: "ArrowUp", android: "SendHorizontal" }),
  stop: item("Dừng trả lời", "compose", "Square"),
  smile: item("Biểu cảm", "compose", "Smile"),
  microphone: item("Nhập bằng giọng nói", "compose", "Mic"),
  document: item("Tài liệu", "knowledge", "FileText"),
  sources: item("Nguồn tham khảo", "knowledge", "BookOpenText"),
  link: item("Liên kết", "knowledge", "Link"),
  "external-link": item("Mở liên kết ngoài", "knowledge", "ExternalLink"),
  download: item("Tải xuống", "knowledge", "Download"),
  copy: item("Sao chép", "knowledge", "Copy"),
  share: item("Chia sẻ", "knowledge", "Share", { ios: "Share", android: "Share2" }),
  shield: item("Bảo mật", "knowledge", "ShieldCheck"),
  key: item("Mã hóa", "knowledge", "KeyRound"),
  retry: item("Thử lại", "feedback", "RotateCw"),
  "thumbs-up": item("Hữu ích", "feedback", "ThumbsUp"),
  "thumbs-down": item("Chưa hữu ích", "feedback", "ThumbsDown"),
  info: item("Thông tin", "feedback", "Info"),
  success: item("Thành công", "feedback", "CircleCheck"),
  warning: item("Cảnh báo", "feedback", "TriangleAlert"),
  error: item("Có lỗi", "feedback", "CircleX"),
  check: item("Đã chọn", "feedback", "Check"),
  speak: item("Đọc to", "ai", "Volume2"),
  branch: item("Tách nhánh hội thoại", "ai", "GitBranch"),
  reasoning: item("Suy luận", "ai", "Lightbulb"),
  tool: item("Công cụ", "ai", "Wrench"),
  "web-search": item("Tìm trên web", "ai", "Globe"),
  "voice-mode": item("Hội thoại giọng nói", "ai", "AudioLines"),
  map: item("Bản đồ", "data", "Map"),
  location: item("Vị trí", "data", "MapPin"),
  layers: item("Lớp dữ liệu", "data", "Layers"),
  table: item("Bảng", "data", "Table"),
  chart: item("Biểu đồ", "data", "ChartColumn"),
  panel: item("Mở bảng bên", "navigation", "PanelRight"),
  "sidebar-collapse": item("Thu gọn danh sách", "navigation", "PanelLeftClose"),
  "sidebar-expand": item("Mở danh sách", "navigation", "PanelLeftOpen"),
  expand: item("Phóng to", "navigation", "Maximize2"),
  history: item("Lịch sử", "navigation", "History"),
};
