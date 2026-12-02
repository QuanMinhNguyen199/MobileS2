// Dữ liệu mẫu để dựng giao diện (Sở KH&CN Hà Nội). Số liệu chỉ để minh họa, không phải dữ liệu thật.
// Tin trả lời dùng khối có cấu trúc; **chữ đậm** được hỗ trợ trong p/li.
// topic: chủ đề tóm tắt của phiên chat (hiện trong danh sách, kiểu ChatGPT/Gemini). Khi nối API, lấy từ tóm tắt tin đầu tiên.
// Người đang đăng nhập (mẫu). Khi nối API, lấy từ phiên đăng nhập.
export const CURRENT_USER = { name: "Nguyễn Minh Quân", firstName: "Quân" };

export const CONVERSATIONS = [
  {
    id: "tet-multi",
    name: "Tét Multi",
    topic: "Tổng hợp nhiệm vụ KH&CN 2025 so với 2024",
    bot: true,
    tags: ["room", "favorite"],
    unread: false,
    preview: "Trợ lý GeoAgent: | Chỉ tiêu | 2024 | 2025 | Biến động",
    messages: [
      { id: 1, from: "user", time: "09:12", text: "Tổng hợp tình hình nhiệm vụ KH&CN cấp thành phố năm 2025 và so sánh với 2024." },
      {
        id: 2,
        from: "bot",
        time: "09:12",
        blocks: [
          { type: "h", text: "1. Nhiệm vụ KH&CN cấp thành phố" },
          {
            type: "table",
            head: ["Chỉ tiêu", "Số lượng"],
            rows: [
              ["Nhiệm vụ đang thực hiện", "128"],
              ["Nhiệm vụ mở mới", "46"],
              ["Nhiệm vụ đã nghiệm thu", "39"],
            ],
          },
          { type: "p", text: "Xem thêm: [Khoa học](https://vi.wikipedia.org/wiki/Khoa_h%E1%BB%8Dc) trên Wikipedia tiếng Việt." },
          { type: "hr" },
          { type: "h", text: "2. Kinh phí sự nghiệp KH&CN" },
          {
            type: "table",
            head: ["Chỉ tiêu", "Giá trị"],
            rows: [
              ["Dự toán được giao", "412 tỷ VNĐ"],
              ["Đã giải ngân", "297 tỷ"],
              ["Tỷ lệ giải ngân", "72%"],
            ],
          },
          { type: "p", text: "**Diễn giải**: Tỷ lệ giải ngân 72% tương ứng 297 tỷ đã giải ngân trên dự toán 412 tỷ." },
          { type: "hr" },
          { type: "h", text: "3. Sở hữu trí tuệ" },
          {
            type: "table",
            head: ["Loại", "Số đơn"],
            rows: [["Sáng chế", "58"], ["Giải pháp hữu ích", "31"], ["TỔNG CỘNG", "89"]],
          },
          { type: "hr" },
          { type: "h", text: "4. So sánh với 2024" },
          {
            type: "table",
            head: ["Chỉ tiêu", "2024", "2025", "Biến động"],
            rows: [
              ["Nhiệm vụ mở mới", "38", "46", "+21%"],
              ["Kinh phí giải ngân", "254 tỷ", "297 tỷ", "+17%"],
              ["Đơn sáng chế, GPHI", "71", "89", "+25%"],
            ],
          },
          { type: "p", text: "**Nhận xét**: Số nhiệm vụ mở mới **tăng 21%** so với năm trước, trong khi:" },
          { type: "ul", items: ["Kinh phí giải ngân tăng **17%**", "Đơn sáng chế và giải pháp hữu ích tăng **25%**"] },
          { type: "p", text: "→ Điều này cho thấy hoạt động KH&CN của thành phố đang **mở rộng cả về quy mô và kết quả** đầu ra." },
          { type: "p", text: "**Căn cứ pháp lý**: [Luật Khoa học, công nghệ và đổi mới sáng tạo 2025](https://thuvienphapluat.vn/page/tim-van-ban.aspx?keyword=93%2F2025%2FQH15) quy định về quản lý nhiệm vụ KH&CN sử dụng ngân sách nhà nước." },
        ],
      },
    ],
  },
  {
    id: "phong-quan-ly-khcn",
    name: "Phòng Quản lý KH&CN",
    topic: "Kiểm tra tiến độ đề tài cấp thành phố",
    tags: ["room"],
    unread: true,
    preview: "Báo cáo tiến độ đề tài quý III đã sẵn sàng",
    messages: [
      { id: 1, from: "user", time: "08:40", text: "Kiểm tra tiến độ các đề tài cấp thành phố giúp tôi." },
      { id: 2, from: "bot", time: "08:41", blocks: [{ type: "p", text: "Đã nhận yêu cầu. Báo cáo tiến độ đề tài quý III đang được tổng hợp." }] },
    ],
  },
  {
    id: "ho-tro",
    name: "Hỗ trợ kỹ thuật",
    topic: "Kiểm thử bản cập nhật mới",
    tags: ["contact", "favorite"],
    unread: false,
    preview: "Bản cập nhật sẽ được triển khai chiều nay",
    messages: [
      { id: 1, from: "user", time: "Hôm qua", text: "Bản cập nhật mới đã kiểm thử xong chưa?" },
      { id: 2, from: "bot", time: "Hôm qua", blocks: [{ type: "p", text: "Đã kiểm thử xong. Bản cập nhật sẽ được triển khai chiều nay." }] },
    ],
  },
];

export const FILTERS = [
  { key: "unread", label: "Chưa đọc" },
  { key: "favorite", label: "Yêu thích" },
];

// Bản xem trước của link trong tin nhắn (giả lập, chưa gọi dịch vụ thật). Khóa là URL đầy đủ.
// Link không có ở đây vẫn mở được modal, chỉ hiện tên miền và nút mở link gốc.
// embed: trang có cho nhúng vào iframe không (máy tính hiện trang thật trong modal). Đã kiểm tra header X-Frame-Options / frame-ancestors.
export const LINK_PREVIEWS = {
  "https://thuvienphapluat.vn/page/tim-van-ban.aspx?keyword=93%2F2025%2FQH15": {
    kind: "Văn bản pháp luật",
    embed: false, // thuvienphapluat.vn gửi X-Frame-Options: SAMEORIGIN
    title: "Luật Khoa học, công nghệ và đổi mới sáng tạo",
    summary:
      "Quy định về hoạt động khoa học, công nghệ và đổi mới sáng tạo: tổ chức, cá nhân tham gia, nhiệm vụ KH&CN sử dụng ngân sách nhà nước, đầu tư, tài chính và chính sách thúc đẩy đổi mới sáng tạo.",
    meta: [
      ["Loại văn bản", "Luật"],
      ["Cơ quan ban hành", "Quốc hội"],
      ["Số hiệu", "93/2025/QH15"],
      ["Liên quan trong câu trả lời", "Quản lý nhiệm vụ KH&CN cấp thành phố"],
    ],
  },
  "https://vi.wikipedia.org/wiki/Khoa_h%E1%BB%8Dc": {
    kind: "Bài viết bách khoa",
    embed: true, // Wikipedia không chặn nhúng
    title: "Khoa học",
    summary: "Bài viết Wikipedia tiếng Việt về khoa học: khái niệm, lịch sử phát triển, các ngành khoa học và phương pháp nghiên cứu khoa học.",
    meta: [
      ["Nguồn", "Wikipedia tiếng Việt"],
      ["Liên quan trong câu trả lời", "Mục 1. Nhiệm vụ KH&CN cấp thành phố"],
    ],
  },
};
