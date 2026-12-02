import { useState } from "react";
import { AssistantIcon } from "../icons.jsx";

// Mỗi người một sắc nhạt cố định theo chữ cái đầu: nhận diện, không phải dữ liệu
// Màu lấy từ token avatar/* (src/tokens.css), khớp biến thể Tone=Red/Amber/Teal/Violet của component Avatar trong Figma
const TINTS = [
  ["var(--avatar-blue-bg)", "var(--avatar-blue-fg)"],
  ["var(--avatar-amber-bg)", "var(--avatar-amber-fg)"],
  ["var(--avatar-teal-bg)", "var(--avatar-teal-fg)"],
  ["var(--avatar-violet-bg)", "var(--avatar-violet-fg)"],
];
const tintFor = (name) => TINTS[name.trim().codePointAt(0) % TINTS.length];

export function Avatar({ name, size = 40, status = false, tone = "tint", className = "" }) {
  // Trên nền đỏ: một tông trắng mờ chung, tránh nhiều màu avatar cạnh tranh với sidebar
  const tones = { frame: ["var(--avatar-frame-bg)", "var(--on-frame)"], selected: ["var(--avatar-selected-bg)", "var(--on-frame-active)"] };
  const [bg, fg] = tones[tone] ?? tintFor(name);
  return (
    <span
      aria-hidden="true"
      className={`relative inline-grid shrink-0 place-items-center rounded-full font-semibold ${className}`}
      style={{ width: size, height: size, background: bg, color: fg, fontSize: Math.round(size * 0.42) }}
    >
      {name.trim().charAt(0).toUpperCase()}
      {status && (
        <span className="absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-avatar-status-ring bg-avatar-status" />
      )}
    </span>
  );
}

export function BotAvatar({ size = 32 }) {
  return (
    <span
      aria-hidden="true"
      className="grid shrink-0 place-items-center rounded-full bg-bot-avatar-bg font-semibold text-bot-avatar-icon"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.45) }}
    >
      {/* Dấu hiệu thương hiệu dạng khối: lớn hơn icon nét một chút để chữ G và hai mắt còn rõ ở cỡ 22–28px */}
      <AssistantIcon size={Math.round(size * 0.76)} />
    </span>
  );
}

// Bong bóng gợi ý cho nút icon: hiện khi rê chuột (không hiện khi chạm) hoặc focus bằng bàn phím,
// rê chuột lên chính bong bóng vẫn giữ, Esc để ẩn (WCAG 1.4.13). Bong bóng chỉ nhắc lại tên/trạng thái mà nút
// đã đọc qua aria-label/aria-pressed nên ẩn với trình đọc màn hình để không đọc hai lần.
// align: "end" canh mép phải nút (nút sát mép phải màn hình), "center" canh giữa.
export function Tooltip({ text, align = "end", children }) {
  const [open, setOpen] = useState(false);
  return (
    <span
      className="pointer-events-auto relative inline-flex"
      onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={() => setOpen(false)}
      onFocus={(e) => e.target.matches(":focus-visible") && setOpen(true)}
      onBlur={() => setOpen(false)}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          setOpen(false);
        }
      }}
    >
      {children}
      {open && (
        // pt-2 thay cho khoảng cách: chuột đi từ nút xuống bong bóng không rời vùng rê
        <span aria-hidden="true" className={`absolute top-full z-30 pt-2 ${align === "end" ? "right-0" : "left-1/2 -translate-x-1/2"}`}>
          <span className="tooltip-bubble block rounded-lg bg-tooltip-bg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-tooltip-text shadow-float">{text}</span>
        </span>
      )}
    </span>
  );
}

export function IconButton({ label, children, className = "", tone = "sheet", ...rest }) {
  const tones = {
    sheet: "text-icon-button-icon hover:bg-icon-button-bg-hover hover:text-icon-button-icon-hover",
    frame: "text-sidebar-icon hover:bg-sidebar-item-bg-hover hover:text-sidebar-text",
  };
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-grid size-9 shrink-0 place-items-center rounded-lg [&_svg]:size-5 ${tones[tone]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
