// Chủ đề ngắn cho phiên mới, đặt sau câu trả lời đầu tiên (kiểu ChatGPT / Claude / Gemini).
// Đây là bản tạm chạy trên máy: rút gọn câu hỏi đầu tiên bằng quy tắc. Khi nối API GeoAgent,
// dùng chủ đề máy chủ tóm tắt thay cho hàm này (xem reply() trong App.jsx).

// Lời mở đầu / nhờ vả không mang nội dung, bỏ ở đầu câu (lặp lại vì có thể chồng nhau: "Chào bạn, cho tôi hỏi…")
const LEAD = new RegExp(
  "^(?:" +
    [
      "xin chào|chào(?: bạn| geoagent)?|hi|hello",
      "(?:bạn |geoagent )?(?:có thể |làm ơn |vui lòng )?(?:giúp|hỗ trợ)(?: (?:tôi|mình|em))?(?: (?:với|về))?",
      "cho (?:tôi|mình|em) (?:hỏi|biết)(?: (?:về|là))?",
      "(?:tôi|mình|em) (?:muốn|cần) (?:hỏi|biết|tìm hiểu)(?: (?:về|là))?",
      "(?:hãy |vui lòng )?(?:giải thích|hướng dẫn|cho biết|tóm tắt)(?: (?:giúp|cho))?(?: (?:tôi|mình|em))?(?: về)?",
    ].join("|") +
    ")[\\s,.:!-]*",
  "iu"
);
// Tiểu từ cuối câu không mang nội dung
// ("không"/"chưa" ở cuối là tiểu từ hỏi: "Hóa đơn điện tử có bắt buộc chưa?").
// Từ hỏi ở cuối cũng bỏ, chủ đề chỉ cần danh từ: "Nhiệm vụ KH&CN là gì" → "Nhiệm vụ KH&CN".
const TAIL = /[\s,]*(?:ạ|nhé|nha|với|vậy|thế|không|chưa|được không|giúp (?:tôi|mình|em)|(?:là )?(?:gì|khi nào|bao giờ|bao nhiêu|(?:như )?thế nào|ra sao|ở đâu))?[\s?.!…]*$/iu;

export function briefTopic(text, max = 48) {
  // Câu đầu tiên của tin nhắn
  let t = (text ?? "").trim().split(/(?<=[.?!])\s|\n/u)[0].trim();
  for (let prev = null; prev !== t; ) { prev = t; t = t.replace(LEAD, ""); }
  for (let prev = null; prev !== t; ) { prev = t; t = t.replace(TAIL, ""); }
  t = t.replace(/\s+/gu, " ").trim();
  // Không còn chữ nào (chỉ có dấu câu, lời chào…): giữ tên mặc định
  if (!/\p{L}|\d/u.test(t)) return "Cuộc trò chuyện mới";
  t = t.charAt(0).toLocaleUpperCase("vi") + t.slice(1);
  // Quá dài thì cắt ở ranh giới từ
  if (t.length > max) t = `${t.slice(0, max).replace(/\s+\S*$/u, "").replace(/[\s,:;-]+$/u, "")}…`;
  return t;
}
