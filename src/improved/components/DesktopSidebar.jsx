import { useEffect, useRef, useState } from "react";
import Sidebar from "./Sidebar.jsx";
import { SidebarExpandIcon } from "../icons.jsx";

// Sidebar máy tính: rộng cố định, thu gọn bằng nút cạnh logo.
// Đã thu gọn: chỉ còn nút mở nổi ở góc trái. Rê chuột lên nút (dừng ~150ms, lướt qua không tính) thì danh sách
// trượt ra nổi trên nội dung (peek), giữ mở khi con trỏ đi vào danh sách, đóng khi rời đi hoặc bấm Esc.
// Bấm nút thì ghim danh sách mở lại như cũ. Bàn phím: focus vào nút cũng mở peek, Tab đi tiếp vào danh sách.
const WIDTH = 264;
const CLOSE_DELAY = 220;
const OPEN_DELAY = 150; // ý định rê chuột: lướt ngang qua nút không mở danh sách

export default function DesktopSidebar({ hidden, ...sidebarProps }) {
  const [collapsed, setCollapsed] = useState(false);
  const [peek, setPeek] = useState(false);
  const closeTimer = useRef(null);
  const expandButton = useRef(null);
  const panel = useRef(null);
  const quietFocus = useRef(false); // focus do chính nút thu gọn chuyển tới: không mở peek

  const cancelClose = () => clearTimeout(closeTimer.current);
  const openPeek = () => { cancelClose(); setPeek(true); };
  const scheduleOpen = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => setPeek(true), OPEN_DELAY);
  };
  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => setPeek(false), CLOSE_DELAY);
  };
  useEffect(() => cancelClose, []);

  // Rời chế độ thu gọn hoặc chuyển sang điện thoại thì không còn peek
  useEffect(() => {
    if (!collapsed || hidden) setPeek(false);
  }, [collapsed, hidden]);

  // Chỉ chuột mới peek khi rê; cảm ứng/bút chạm thì bấm để mở hẳn
  // Nút: chờ một nhịp mới mở. Danh sách đang hiện: giữ mở ngay khi con trỏ đi vào.
  const onButtonEnter = (event) => event.pointerType === "mouse" && (peek ? openPeek() : scheduleOpen());
  const onHoverEnter = (event) => event.pointerType === "mouse" && openPeek();
  const onHoverLeave = (event) => event.pointerType === "mouse" && scheduleClose();

  function collapse() {
    setCollapsed(true);
    quietFocus.current = true;
    // Giữ focus bàn phím ở nút điều khiển tương ứng sau khi đổi trạng thái
    requestAnimationFrame(() => expandButton.current?.focus({ preventScroll: true, focusVisible: false }));
  }

  function expand() {
    cancelClose();
    setPeek(false);
    setCollapsed(false);
    requestAnimationFrame(() => panel.current?.querySelector("[data-sidebar-toggle]")?.focus({ preventScroll: true, focusVisible: false }));
  }

  function onPanelKeyDown(event) {
    if (event.key !== "Escape" || !peek) return;
    // Menu, hộp thoại bên trong tự xử lý Esc trước
    if (event.defaultPrevented) return;
    setPeek(false);
    expandButton.current?.focus({ preventScroll: true });
  }

  // Focus rời khỏi cả nút lẫn danh sách thì đóng peek
  function onBlurOut(event) {
    if (!collapsed) return;
    const next = event.relatedTarget;
    if (next && (panel.current?.contains(next) || expandButton.current?.contains(next))) return;
    if (!panel.current?.matches(":hover")) setPeek(false);
  }

  const peeking = collapsed && peek;

  return (
    <div
      hidden={hidden}
      className="desktop-sidebar"
      data-collapsed={collapsed}
      data-peek={peeking}
      style={{ flexBasis: collapsed ? 0 : WIDTH }}
    >
      {collapsed && (
        <>
          <button
            ref={expandButton}
            type="button"
            className="sidebar-expand"
            aria-label="Mở danh sách hội thoại"
            title="Mở danh sách hội thoại"
            aria-expanded={false}
            aria-controls="desktop-conversations"
            onClick={expand}
            onPointerEnter={onButtonEnter}
            onPointerLeave={onHoverLeave}
            onFocus={(event) => {
              if (quietFocus.current) { quietFocus.current = false; return; }
              if (event.currentTarget.matches(":focus-visible")) openPeek();
            }}
            onBlur={onBlurOut}
          >
            <SidebarExpandIcon size={20} />
          </button>
        </>
      )}
      <div
        ref={panel}
        id="desktop-conversations"
        className="sidebar-panel"
        inert={collapsed && !peek}
        onPointerEnter={collapsed ? onHoverEnter : undefined}
        onPointerLeave={collapsed ? onHoverLeave : undefined}
        onKeyDown={onPanelKeyDown}
        onBlur={onBlurOut}
      >
        <Sidebar
          {...sidebarProps}
          collapseControl={collapsed
            ? { label: "Ghim danh sách hội thoại", expanded: false, onClick: expand }
            : { label: "Thu gọn danh sách hội thoại", expanded: true, onClick: collapse }}
          className="h-full w-full"
        />
      </div>
    </div>
  );
}
