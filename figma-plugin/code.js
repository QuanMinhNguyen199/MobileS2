// Sở KH&CN DS Builder: dựng nốt design system trên trang "GeoAgent Design System".
// Chạy được nhiều lần: phần do plugin tạo được xóa và dựng lại theo tên cố định, không tạo trùng.
// Cuối mỗi lần chạy, plugin tự kiểm tra (đủ thành phần, chồng lấn, tràn chữ, tương phản, màu chưa gắn biến)
// và mở cửa sổ báo cáo có nút sao chép.
// Lệnh "Dựng design system": file trống thì tự dựng nền (trang, khung "GeoAgent DS", biến, kiểu chữ, đổ bóng, bộ icon,
// component gốc) rồi dựng toàn bộ component; file đã có thì cập nhật theo token và code hiện tại.
// Lệnh "Đồng bộ biến (Sáng + Tối)" chạy trên file bất kỳ: tạo đủ bộ biến Global / Alias (Light, Dark) / Component / Size.

const log = [];

async function main() {
  const page = figma.root.children.find((p) => p.name === "GeoAgent Design System") || figma.root.children[0];
  await figma.setCurrentPageAsync(page);
  const root = page.findOne((n) => n.type === "FRAME" && n.name === "GeoAgent DS");
  if (!root) throw new Error('Không thấy khung "GeoAgent DS" trên trang.');
  const compSec = root.findChild((n) => n.name === "05 Component");
  if (!compSec) throw new Error('Không thấy mục "05 Component".');

  // ---------- Nền tảng ----------
  const vars = await figma.variables.getLocalVariablesAsync();
  // Tra biến theo tên chỉ trong Global / Alias / Size. Bộ Component có tên trùng alias (vd. sidebar/divider,
  // avatar/status) và được xử lý riêng (COMP_VARS trong prepareTokens); để lẫn vào V thì ghi nhầm mode của bộ khác.
  // Hai bộ bản tối (GeoAgent / Alias Dark, Component Dark) cũng trùng tên với Alias/Component: loại luôn khỏi V,
  // không thì biến tối đè biến sáng cùng tên và setValueForMode ghi mode của bộ Alias vào biến bộ khác (lỗi "mode … not defined").
  const allCols = await figma.variables.getLocalVariableCollectionsAsync();
  const compCol = findCol(allCols, "component");
  const skipCols = new Set(allCols.filter((c) => c === compCol || Object.values(DARK_COL).includes(c.name)).map((c) => c.id));
  const V = {};
  for (const v of vars) if (!skipCols.has(v.variableCollectionId)) V[v.name] = v;
  const paint = (name) => {
    if (!V[name]) throw new Error("Thiếu biến " + name);
    return figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r: 0, g: 0, b: 0 } }, "color", V[name]);
  };
  const TS = {};
  for (const s of await figma.getLocalTextStylesAsync()) TS[s.name] = s;
  const FX = {};
  for (const s of await figma.getLocalEffectStylesAsync()) FX[s.name] = s;
  const fonts = [["Inter", "Regular"], ["Inter", "Medium"], ["Inter", "Semi Bold"], ["Inter", "Bold"], ["Inter", "Black"], ["Plus Jakarta Sans", "SemiBold"], ["Plus Jakarta Sans", "Bold"]];
  for (const [family, style] of fonts) await figma.loadFontAsync({ family, style });

  const AL = (dir, o = {}) => {
    const f = figma.createFrame();
    f.layoutMode = dir;
    f.primaryAxisSizingMode = "AUTO";
    f.counterAxisSizingMode = "AUTO";
    f.fills = [];
    f.clipsContent = false;
    for (const k of Object.keys(o)) f[k] = o[k];
    return f;
  };
  const pad = (f, x, y) => { f.paddingLeft = f.paddingRight = x; f.paddingTop = f.paddingBottom = y; };
  const T = (chars, size, lh, style = "Regular", color = "text/ink", family = "Inter") => {
    const t = figma.createText();
    t.fontName = { family, style };
    t.characters = chars;
    t.fontSize = size;
    t.lineHeight = { unit: "PIXELS", value: lh };
    t.fills = [paint(color)];
    return t;
  };
  // dynamic-page không cho gán style đồng bộ: chép thuộc tính style ngay để bố cục đúng,
  // rồi gắn liên kết style bằng hàm async ở cuối (linkStyles).
  const styleLinks = [];
  const TX = (chars, styleName, color = "text/ink") => {
    const s = TS[styleName];
    if (!s) throw new Error("Thiếu kiểu chữ " + styleName);
    const t = figma.createText();
    t.fontName = s.fontName; t.fontSize = s.fontSize; t.lineHeight = s.lineHeight; t.letterSpacing = s.letterSpacing;
    t.characters = chars;
    t.fills = [paint(color)];
    styleLinks.push(() => t.setTextStyleIdAsync(s.id));
    return t;
  };
  const shadow = (n, name) => {
    const s = FX[name];
    if (!s) throw new Error("Thiếu đổ bóng " + name);
    n.effects = s.effects;
    styleLinks.push(() => n.setEffectStyleIdAsync(s.id));
  };
  const linkStyles = async () => { for (const f of styleLinks.splice(0)) await f(); };
  const radius = (n, name) => { for (const k of ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"]) n.setBoundVariable(k, V[name]); };
  const radii = (n, tl, tr, br, bl) => {
    n.setBoundVariable("topLeftRadius", V[tl]); n.setBoundVariable("topRightRadius", V[tr]);
    n.setBoundVariable("bottomRightRadius", V[br]); n.setBoundVariable("bottomLeftRadius", V[bl]);
  };
  const fill = (child) => { child.layoutSizingHorizontal = "FILL"; return child; };
  const oneLine = (t) => { t.layoutSizingHorizontal = "FILL"; t.textAutoResize = "HEIGHT"; t.textTruncation = "ENDING"; t.maxLines = 1; return t; };
  const wrapText = (t) => { t.layoutSizingHorizontal = "FILL"; t.textAutoResize = "HEIGHT"; return t; };
  const stroke = (n, color, w = 1, align = "INSIDE") => { n.strokes = [paint(color)]; n.strokeWeight = w; n.strokeAlign = align; };
  const bottomRule = (n, color) => { n.strokes = [paint(color)]; n.strokeTopWeight = 0; n.strokeLeftWeight = 0; n.strokeRightWeight = 0; n.strokeBottomWeight = 1; n.strokeAlign = "INSIDE"; };

  // Icon và component đã có, tìm theo tên. Icon là biến thể "Icon=<tên>" trong bộ ICON_SET
  // (bản cũ: component lẻ "Icon/<tên>", được gom vào bộ ở mục Icon bên dưới).
  const findIcon = (name) => root.findOne((n) => n.type === "COMPONENT" && (n.name === "Icon/" + name ||
    (n.name === "Icon=" + name && n.parent && n.parent.type === "COMPONENT_SET" && n.parent.name === ICON_SET)));
  const iconComp = (name) => {
    const c = findIcon(name);
    if (!c) throw new Error("Thiếu icon " + name);
    return c;
  };
  const icon = (name, size, color) => {
    const i = iconComp(name).createInstance();
    i.resize(size, size);
    if (color) for (const n of i.findAll(() => true)) {
      if ("strokes" in n && n.strokes.length) n.strokes = [paint(color)];
      if ("fills" in n && n.fills.length && n.type !== "INSTANCE") n.fills = [paint(color)];
    }
    return i;
  };
  const set = (name) => {
    const s = root.findOne((n) => n.type === "COMPONENT_SET" && n.name === name);
    if (!s) throw new Error("Thiếu component " + name);
    return s;
  };
  const variant = (setName, variantName) => {
    const c = set(setName).children.find((n) => n.name === variantName);
    if (!c) throw new Error("Thiếu biến thể " + setName + " / " + variantName);
    return c.createInstance();
  };
  const setProp = (inst, prefix, value) => {
    const key = Object.keys(inst.componentProperties).find((k) => k.split("#")[0] === prefix);
    if (key) inst.setProperties({ [key]: value });
  };
  const avatar = (tone, size, initial) => { const a = variant("Avatar", `Tone=${tone}, Size=${size}`); setProp(a, "Initial", initial); return a; };
  // Logo GeoAgent (public/app/logo.svg) dựng bằng vector: ô xanh lam KH&CN bo góc, chữ G trắng ôm bong bóng, hai mắt, ăng-ten.
  // Màu cố định theo file logo (tài sản thương hiệu, không đổi theo giao diện sáng/tối, giống <img> trong app).
  const emblem = (w) => {
    const f = figma.createNodeFromSvg(LOGO_SVG);
    f.name = "Logo GeoAgent"; f.fills = []; f.clipsContent = false;
    f.rescale(w / 512);
    return f;
  };
  // Logo cũ (ảnh quốc huy tên "Emblem") còn trong các mục không do plugin dựng lại: thay bằng logo mới cùng bề rộng
  for (const old of root.findAll((n) => n.name === "Emblem" && "fills" in n && Array.isArray(n.fills) && n.fills.some((p) => p.type === "IMAGE"))) {
    const parent = old.parent, idx = parent.children.indexOf(old);
    const logo = emblem(Math.round(old.width));
    parent.insertChild(idx, logo);
    if (parent.layoutMode === "NONE" || old.layoutPositioning === "ABSOLUTE") {
      if (old.layoutPositioning === "ABSOLUTE") logo.layoutPositioning = "ABSOLUTE";
      logo.x = old.x; logo.y = old.y;
    }
    old.remove();
    log.push("~ Emblem → Logo GeoAgent");
  }

  const block = (title, desc, source) => {
    const name = "Block " + title;
    const b = AL("VERTICAL", { name, itemSpacing: 16 });
    compSec.appendChild(b); fill(b);
    const tr = AL("HORIZONTAL", { name: "Title", itemSpacing: 12, counterAxisAlignItems: "BASELINE" });
    b.appendChild(tr);
    tr.appendChild(T(title, 20, 28, "Semi Bold"));
    tr.appendChild(T(source, 12, 16, "Regular", "text/ink-2"));
    const d = T(desc, 14, 22, "Regular", "text/ink-2"); b.appendChild(d); d.textAutoResize = "HEIGHT"; d.resize(880, d.height);
    const stage = AL("HORIZONTAL", { name: "Stage", itemSpacing: 40, counterAxisSpacing: 40, layoutWrap: "WRAP", counterAxisAlignItems: "CENTER" });
    pad(stage, 40, 40);
    stage.fills = [paint("surface/surface")]; stage.cornerRadius = 16; stroke(stage, "border/rule");
    b.appendChild(stage); fill(stage);
    log.push("+ " + title);
    return stage;
  };
  const makeSet = (stage, name, comps, desc, opts = {}) => {
    for (const c of comps) stage.appendChild(c);
    const s = figma.combineAsVariants(comps, stage);
    s.name = name; s.description = desc;
    s.layoutMode = opts.dir || "HORIZONTAL"; s.layoutWrap = s.layoutMode === "HORIZONTAL" ? "WRAP" : "NO_WRAP";
    s.itemSpacing = opts.gap != null ? opts.gap : 24; if (s.layoutMode === "HORIZONTAL") s.counterAxisSpacing = s.itemSpacing;
    pad(s, 24, 24); s.counterAxisAlignItems = opts.align || "CENTER";
    s.fills = opts.bg ? [paint(opts.bg)] : []; s.cornerRadius = 12;
    s.strokes = [{ type: "SOLID", color: { r: 0.59, g: 0.28, b: 1 } }]; s.dashPattern = [6, 4]; s.strokeWeight = 1;
    if (opts.width) { s.primaryAxisSizingMode = "FIXED"; s.resize(opts.width, s.height); s.counterAxisSizingMode = "AUTO"; }
    else { s.primaryAxisSizingMode = "AUTO"; s.counterAxisSizingMode = "AUTO"; }
    return s;
  };
  const comp = (name, dir = "HORIZONTAL", o = {}) => {
    const c = figma.createComponent();
    c.name = name; c.layoutMode = dir; c.primaryAxisSizingMode = "AUTO"; c.counterAxisSizingMode = "AUTO"; c.fills = []; c.clipsContent = false;
    for (const k of Object.keys(o)) c[k] = o[k];
    return c;
  };
  const fixed = (c, w, h) => { c.resize(w, h); c.primaryAxisSizingMode = "FIXED"; c.counterAxisSizingMode = "FIXED"; };
  const fixedWidth = (c, w) => {
    if (c.layoutMode === "HORIZONTAL") { c.primaryAxisSizingMode = "FIXED"; c.resize(w, c.height); }
    else { c.counterAxisSizingMode = "FIXED"; c.resize(w, c.height); }
  };
  const splitBg = (s, stop) => {
    const frame = aliasRgb("sidebar/frame"), white = aliasRgb("surface/surface");
    s.fills = [{ type: "GRADIENT_LINEAR", gradientTransform: [[0, 1, 0], [-1, 0, 1]], gradientStops: [{ position: 0, color: white }, { position: stop, color: white }, { position: stop, color: frame }, { position: 1, color: frame }] }];
  };

  // ---------- Dọn node lẻ do lần chạy lỗi để lại ở gốc trang ----------
  // Chỉ xóa: component biến thể chưa ghép bộ (tên dạng "State=…") và ô chữ rỗng.
  for (const n of [...page.children]) {
    if (n === root) continue;
    const strayVariant = n.type === "COMPONENT" && /^[A-Z][A-Za-z ]*=/.test(n.name);
    const emptyText = n.type === "TEXT" && n.characters === "";
    if (strayVariant || emptyText) { n.remove(); log.push("- dọn " + n.type); }
  }
  // Dựng lại toàn bộ phần do plugin này tạo (tên cố định), để mỗi lần chạy ra cùng một kết quả chuẩn.
  // Phần dựng bằng MCP trước đó (biến, kiểu chữ, mục 01–04, sáu component đầu) được giữ nguyên.
  // Gồm cả tên block cũ đã bỏ (Filter Tab, Language Select) để lần chạy này dọn chúng đi.
  const OWN_BLOCKS = ["Conversation Item", "Search Field", "Filter Tab", "Language Select", "Popup Menu", "Filter Bar", "Chat Header", "Message", "Answer Footer", "Data Table", "Composer", "Status Message", "Dialog", "Empty State"];
  for (const t of OWN_BLOCKS) { const old = compSec.findChild((n) => n.name === "Block " + t); if (old) old.remove(); }
  { const pat = root.findChild((n) => n.name === "06 Pattern"); if (pat) pat.remove(); }

  // ---------- Biến màu có độ trong suốt (giá trị lấy đúng từ code) ----------
  {
    const colorCol = findCol(await figma.variables.getLocalVariableCollectionsAsync(), "alias", true);
    if (!colorCol) throw new Error('Thiếu bộ biến "GeoAgent / Alias" (tên cũ "GeoAgent / Semantic", "GeoAgent / Color")');
    const mode = colorCol.modes[0].modeId;
    const ALPHA = [
      ["avatar/frame-bg", { r: 1, g: 1, b: 1, a: 0.16 }, ["FRAME_FILL", "SHAPE_FILL"], "var(--avatar-frame-bg)", "Avatar trên sidebar xanh: trắng 16%"],
      ["sidebar/divider", { r: 1, g: 1, b: 1, a: 0.15 }, ["STROKE_COLOR"], "var(--divider)", "Đường kẻ trên nền xanh"],
      ["surface/scrim", { r: 11 / 255, g: 31 / 255, b: 68 / 255, a: 0.4 }, ["FRAME_FILL", "SHAPE_FILL"], "var(--scrim)", "Lớp phủ sau ngăn kéo trên điện thoại"],
    ];
    for (const [name, value, scopes, code, desc] of ALPHA) {
      let v = V[name];
      if (!v) { v = figma.variables.createVariable(name, colorCol, "COLOR"); V[name] = v; vars.push(v); log.push("+ biến " + name); }
      v.setValueForMode(mode, value); v.scopes = scopes; v.description = desc; v.setVariableCodeSyntax("WEB", code);
    }
  }

  // ---------- Token: màu gốc, màu vai trò mới, mode Dark (tạo sớm để component gắn vào được ngay) ----------
  await prepareTokens(V, vars);

  // ---------- Icon mới trong bộ icon (lọc, chưa đọc, đổi tên, xóa, đăng xuất): tạo component nếu chưa có ----------
  {
    // Bộ icon là một component set (thuộc tính "Icon") để đổi icon bằng variant.
    // Component lẻ "Icon/<tên>" được chuyển vào bộ (không sao chép) nên instance đang dùng vẫn giữ liên kết;
    // ô tài liệu "Tile <tên>" nhận một instance thay chỗ. Bộ nằm trong mục chứa ô icon của khung GeoAgent DS.
    let iset = page.findOne((n) => n.type === "COMPONENT_SET" && (n.name === ICON_SET || ICON_SET_OLD.includes(n.name)));
    const loose = root.findAll((n) => n.type === "COMPONENT" && n.name.indexOf("Icon/") === 0 && n.parent.type !== "COMPONENT_SET");
    const topOf = (n) => { let x = n; while (x && x.parent !== root) x = x.parent; return x; };
    const iconSec = topOf(loose[0] || root.findOne((n) => n.type === "FRAME" && n.name.indexOf("Tile ") === 0) || (iset && iset.parent !== page ? iset : null));
    if (!iconSec) throw new Error("Không thấy mục icon (ô \"Tile …\") trong khung GeoAgent DS");
    if (loose.length) {
      const spots = loose.map((c) => {
        const name = c.name.slice(5), parent = c.parent, tile = parent.parent;
        return { c, name, parent, idx: parent.children.indexOf(c), abs: c.layoutPositioning === "ABSOLUTE", tile: !!tile && tile.name === "Tile " + name };
      });
      if (iset) for (const s of spots) iset.appendChild(s.c);
      else iset = figma.combineAsVariants(loose, iconSec);
      for (const s of spots) {
        s.c.name = "Icon=" + s.name;
        if (!s.tile) continue; // icon thêm sau nằm chung một ô: không đặt instance thừa
        const inst = s.c.createInstance();
        s.parent.insertChild(Math.min(s.idx, s.parent.children.length), inst);
        if (s.abs) inst.layoutPositioning = "ABSOLUTE";
      }
      log.push("~ Bộ icon: gom " + loose.length + " icon thành biến thể");
    }
    if (!iset) throw new Error("Thiếu bộ icon " + ICON_SET);
    // Biến thể nháp đặt tay (vd. "Property 1=menu"): chuyển instance sang biến thể thật rồi xóa
    for (const d of [...iset.children]) {
      if (d.type !== "COMPONENT" || d.name.indexOf("Icon=") === 0) continue;
      const real = iset.children.find((x) => x.name === "Icon=" + d.name.split("=").pop().trim());
      if (real) for (const i of await d.getInstancesAsync()) i.swapComponent(real);
      log.push("- biến thể nháp " + d.name);
      d.remove();
    }
    if (iset.name !== ICON_SET) iset.name = ICON_SET;
    if (iset.parent !== iconSec) iconSec.appendChild(iset);
    iset.description = "Bộ icon GeoAgent (Lucide, nét 1.75px), đổi icon bằng thuộc tính Icon. React: icons.jsx";

    // Icon đã bỏ khỏi bộ icon: xóa component (instance nào còn dùng sẽ thành bản tách rời, Figma tự xử lý)
    for (const name of ICON_REMOVED) {
      const old = findIcon(name);
      if (old) { old.remove(); log.push("- Icon/" + name); }
    }
    for (const [name, svg] of Object.entries(Object.assign({}, ICON_ALL, ICON_SVG))) {
      if (findIcon(name)) continue;
      const src = figma.createNodeFromSvg(svg);
      const c = figma.createComponent(); c.name = "Icon=" + name; c.resize(24, 24); c.fills = []; c.clipsContent = false;
      for (const ch of [...src.children]) c.appendChild(ch);
      src.remove();
      for (const n of c.findAll((x) => "strokes" in x && x.strokes.length)) n.strokes = [paint("text/ink")];
      iset.appendChild(c);
      log.push("+ Icon/" + name);
    }
    // Lưới 11 cột, chạy lại mỗi lần để icon mới vào đúng hàng
    iset.layoutMode = "HORIZONTAL"; iset.layoutWrap = "WRAP";
    iset.itemSpacing = 16; iset.counterAxisSpacing = 16; pad(iset, 20, 20);
    iset.primaryAxisSizingMode = "FIXED"; iset.counterAxisSizingMode = "AUTO";
    iset.resize(20 * 2 + 11 * 24 + 10 * 16, iset.height);
    // Dấu hiệu GeoAgent mới: thay hình bên trong Icon/assistant một lần (đánh dấu bằng pluginData), giữ nguyên
    // component để instance đang dùng không bị tách rời. Màu đen mặc định như icon khác; nơi dùng tự tô lại.
    const mark = iconComp("assistant");
    if (mark.getPluginData("geometry") !== ASSISTANT_REV) {
      for (const ch of [...mark.children]) ch.remove();
      const src = figma.createNodeFromSvg(ASSISTANT_SVG);
      for (const ch of [...src.children]) mark.appendChild(ch);
      src.remove();
      for (const n of mark.findAll((x) => "fills" in x && x.fills.length)) n.fills = [paint("text/ink")];
      for (const n of mark.findAll((x) => "strokes" in x && x.strokes.length)) n.strokes = [paint("text/ink")];
      mark.description = "Dấu hiệu GeoAgent (từ logo): chữ G khối ôm bong bóng hội thoại. Dạng khối, đơn sắc. React: <AssistantIcon /> (icons.jsx)";
      mark.setPluginData("geometry", ASSISTANT_REV);
      log.push("~ Icon/assistant: dấu hiệu thương hiệu mới");
    }
  }

  // ---------- Bot Avatar: nền Xanh lam KH&CN #0B4FA8, dấu hiệu trắng 76% cỡ avatar, giống nhau ở cả hai giao diện ----------
  // Dựng lại phần bên trong mỗi lần chạy, không tô lại thứ đang có: bản cũ chỉ đổi màu hình tìm thấy bên trong,
  // nên khi hình nền/instance bị mất hoặc lệch (vd. sau khi gom icon vào bộ Icon) avatar thành hình tròn đen không dấu hiệu.
  // Cấu trúc cố định: chính biến thể là hình tròn nền brand-mark; một instance Icon=assistant ("Mark") 76%, ở giữa, màu trắng (mark-glyph).
  // Giống ui.jsx › BotAvatar. Instance Bot Avatar ở nơi khác không có override bên trong nên không mất gì.
  {
    const mark = iconComp("assistant");
    // Gắn tầng Component như code (bg-bot-avatar-bg, text-bot-avatar-icon); thiếu thì dùng alias.
    // Màu lưu trong paint lấy thẳng từ file token (component → alias → màu gốc), không đọc từ Figma:
    // lúc này alias chưa được trỏ lại (tiers() chạy ở cuối) nên đọc từ Figma sẽ ra màu cũ; và nếu liên kết biến
    // không phân giải được, Figma hiện màu lưu này, nên avatar vẫn đúng #D9251D / #FFD21F thay vì đen.
    const hexOf = (compName, aliasName) => {
      const alias = (TOKEN_DATA.component || []).find((c) => c.name === compName)?.alias || aliasName;
      const prim = SEMANTIC_TO_PRIMITIVE[alias];
      const row = PRIMITIVES.find(([name]) => name === prim);
      if (!row) throw new Error("Không tìm được màu gốc của " + compName + " (" + alias + " → " + prim + ")");
      return rgbOf(row[1]);
    };
    const solid = async (compName, aliasName) => {
      const variable = COMP_VARS[compName] || V[aliasName];
      if (!variable) throw new Error("Thiếu biến " + compName + " / " + aliasName);
      const { r, g, b } = hexOf(compName, aliasName);
      return figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r, g, b } }, "color", variable);
    };
    const bgPaint = await solid("bot-avatar/bg", "brand/brand-mark");
    const markPaint = await solid("bot-avatar/icon", "brand/mark-glyph");
    for (const v of set("Bot Avatar").children) {
      const size = Number((v.name.match(/Size=(\d+)/) || [])[1]) || Math.round(v.width);
      for (const ch of [...v.children]) ch.remove();
      v.layoutMode = "NONE";
      v.resize(size, size);
      for (const k of ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"]) if (v.boundVariables?.[k]) v.setBoundVariable(k, null);
      v.cornerRadius = size / 2;
      v.clipsContent = true;
      v.strokes = [];
      v.effects = [];
      v.fills = [bgPaint];
      const s = Math.round(size * 0.76);
      const inst = mark.createInstance();
      inst.name = "Mark";
      v.appendChild(inst);
      inst.resize(s, s);
      inst.x = Math.round((size - s) / 2);
      inst.y = Math.round((size - s) / 2);
      for (const n of inst.findAll((x) => "fills" in x && x.fills.length && x.type !== "INSTANCE")) n.fills = [markPaint];
      for (const n of inst.findAll((x) => "strokes" in x && x.strokes.length)) n.strokes = [markPaint];
    }
    // Chú thích cũ trên trang ghi icon 68%: sửa theo cỡ thật (76%, như COMPONENT_DESC và ui.jsx)
    for (const t of root.findAll((n) => n.type === "TEXT" && n.characters.includes("68% cỡ avatar"))) {
      for (const seg of t.getStyledTextSegments(["fontName"])) await figma.loadFontAsync(seg.fontName);
      t.characters = t.characters.replace("68% cỡ avatar", "76% cỡ avatar");
    }
    log.push("~ Bot Avatar: dựng lại nền brand-mark + dấu hiệu trắng 76%");
  }

  // ---------- Nối Figma với code: tên class Tailwind trên kiểu chữ, đổ bóng, bo góc ----------
  {
    // Kiểu chữ ô soạn tin (code: text-input, 15/1.45) khác bong bóng (1.5)
    if (!TS["Body/Input"]) {
      const s = figma.createTextStyle(); s.name = "Body/Input";
      s.fontName = { family: "Inter", style: "Regular" }; s.fontSize = 15; s.lineHeight = { unit: "PERCENT", value: 145 };
      s.description = "Ô soạn tin"; TS["Body/Input"] = s; log.push("+ kiểu chữ Body/Input");
    }
    // Chữ sidebar trên màn hình cảm ứng (code: pointer-coarse:text-sidebar-touch, 15/20) thay Body/Small 13
    if (!TS["Body/Sidebar touch"]) {
      const s = figma.createTextStyle(); s.name = "Body/Sidebar touch";
      s.fontName = { family: "Inter", style: "Regular" }; s.fontSize = 15; s.lineHeight = { unit: "PIXELS", value: 20 };
      TS["Body/Sidebar touch"] = s; log.push("+ kiểu chữ Body/Sidebar touch");
    }
    // Mô tả khớp tokens/geoagent.tokens.json (bỏ ghi chú cũ nhắc class gõ tay đã thay bằng token)
    const DESC = {
      var: { "brand/brand-hover": "Nút chính khi rê chuột", "brand/brand-pressed": "Nút chính khi nhấn", "sidebar/frame-edge": "Viền ô tìm kiếm, vạch kéo sidebar" },
      text: { "Display/Welcome title": "Tiêu đề thẻ đăng nhập", "Heading/Brand": "Tên sản phẩm trên sidebar (kèm font-heading)", "Body/Bubble": "Bong bóng tin của người dùng", "Body/Small": "Xem trước tin, tab lọc, chân thẻ đăng nhập, tên người gửi", "Body/Sidebar touch": "Chữ trong sidebar trên màn hình cảm ứng (thay text-small khi pointer-coarse)" },
      effect: { "Shadow/Drawer": "Ngăn kéo danh sách trên điện thoại" },
    };
    for (const [n, d] of Object.entries(DESC.var)) if (V[n]) V[n].description = d;
    for (const [n, d] of Object.entries(DESC.text)) if (TS[n]) TS[n].description = d;
    for (const [n, d] of Object.entries(DESC.effect)) if (FX[n]) FX[n].description = d;
    const withCode = (desc, code) => (desc || "").split(" · Code:")[0] + " · Code: " + code;
    for (const [name, code] of Object.entries(TEXT_CODE)) if (TS[name]) TS[name].description = withCode(TS[name].description, code);
    for (const [name, key] of Object.entries(EFFECT_CODE)) if (FX[name]) FX[name].description = withCode(FX[name].description, "shadow-" + key);
    // Bo góc: radius/sm (6px) đổi tên theo code là radius/bubble-tip; Code syntax trỏ biến CSS của Tailwind
    if (V["radius/sm"] && !V["radius/bubble-tip"]) { V["radius/sm"].name = "radius/bubble-tip"; V["radius/bubble-tip"] = V["radius/sm"]; delete V["radius/sm"]; log.push("~ radius/sm → radius/bubble-tip"); }
    for (const v of vars.filter((x) => x.name.indexOf("radius/") === 0)) {
      const k = v.name.split("/")[1];
      v.setVariableCodeSyntax("WEB", k === "full" ? "9999px" : "var(--radius-" + k + ")");
      v.description = (k === "full" ? "rounded-full" : "rounded-" + k) + (k === "bubble-tip" ? " (góc nhọn phía người gửi: rounded-br-bubble-tip / rounded-tl-bubble-tip)" : "");
    }
  }

  // ---------- Bảng màu (mục 01): chữ không tràn, thêm thẻ cho biến mới ----------
  {
    const colorSec = root.findChild((n) => n.name === "01 Color");
    if (colorSec) {
      const hexOf = (c) => "#" + [c.r, c.g, c.b].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
      for (const [name, group] of [["avatar/frame-bg", "avatar"], ["sidebar/divider", "sidebar"], ["surface/scrim", "surface"]]) {
        const row = colorSec.findOne((n) => n.name === "Swatches" && n.parent && n.parent.name === "Group " + group);
        if (!row || row.findChild((n) => n.name === name)) continue;
        const model = row.children[0]; if (!model) continue;
        const card = model.clone(); row.appendChild(card); card.name = name;
        const sw = card.findChild((n) => n.name === "Swatch");
        // Ô màu trong suốt cần nền phía sau mới thấy được (xanh cho màu trên sidebar, trắng cho lớp phủ)
        sw.fills = [paint(group === "surface" ? "surface/surface" : "sidebar/frame"), paint(name)];
        const v = V[name], val = Object.values(v.valuesByMode)[0];
        const tx = card.findAll((n) => n.type === "TEXT");
        if (tx[0]) tx[0].characters = name.split("/")[1];
        if (tx[1]) tx[1].characters = v.codeSyntax.WEB + "  ·  " + hexOf(val) + " " + Math.round(val.a * 100) + "%";
        if (tx[2]) tx[2].characters = v.description;
      }
      for (const meta of colorSec.findAll((n) => n.name === "Meta")) {
        for (const t of meta.children.filter((n) => n.type === "TEXT")) {
          if (t.characters.indexOf("  ·  ") > 0) t.characters = t.characters.replace("  ·  ", "\n");
          t.layoutSizingHorizontal = "FILL"; t.textAutoResize = "HEIGHT";
        }
      }
    }
  }

  // ---------- 0. Sửa bố cục hai bộ đã có ----------
  {
    // Rộng vừa đúng một hàng cho mỗi tông, cộng 4px dư để làm tròn số không đẩy phần tử cuối xuống hàng
    // (nhỏ hơn một phần tử + khoảng cách nên không lọt thêm phần tử). Nền tách tại mép trên hàng Frame.
    const splitAtFrameRow = (s, width) => {
      const frameRow = s.children.filter((n) => n.name.indexOf("Tone=Frame") === 0);
      for (const c of frameRow) s.appendChild(c); // hàng Frame xuống cuối
      s.primaryAxisSizingMode = "FIXED"; s.resize(width + 4, s.height); s.counterAxisSizingMode = "AUTO";
      const lastOther = s.children.filter((n) => n.name.indexOf("Tone=Frame") !== 0);
      const otherBottom = Math.max.apply(null, lastOther.map((n) => n.y + n.height));
      const frameTop = Math.min.apply(null, frameRow.map((n) => n.y));
      splitBg(s, Math.max(0, Math.min(1, (otherBottom + frameTop) / 2 / s.height)));
      return { rows: new Set(s.children.map((n) => Math.round(n.y))).size, frameTop, otherBottom };
    };
    // Avatar tông Frame: nền là biến có sẵn độ trong suốt (Figma bỏ opacity của lớp tô khi gắn biến)
    for (const c of set("Avatar").children.filter((n) => n.name.indexOf("Tone=Frame") === 0)) {
      c.fills = [paint("avatar/frame-bg")];
    }
    // Chữ cái của avatar trong mục đang chọn: màu vai trò riêng (khớp code: var(--on-frame-active))
    for (const c of set("Avatar").children.filter((n) => n.name.indexOf("Tone=Selected") === 0)) {
      for (const t of c.findAll((n) => n.type === "TEXT")) t.fills = [paint("sidebar/on-frame-active")];
    }
    const ibInfo = splitAtFrameRow(set("Icon Button"), 48 + 3 * 36 + 2 * 24);
    const avInfo = splitAtFrameRow(set("Avatar"), 48 + 22 + 28 + 32 + 36 + 40 + 4 * 20);
    if (ibInfo.frameTop < ibInfo.otherBottom || avInfo.frameTop < avInfo.otherBottom) throw new Error("Hàng Frame chưa tách khỏi các hàng khác");
    log.push("~ Icon Button, Avatar: nền tách trắng/xanh");
  }

  // Nút icon trên nền trắng / xanh với icon chỉ định (dùng component Icon Button có sẵn)
  const iconButton = (iconName, tone = "Sheet", state = "Default") => {
    const b = variant("Icon Button", `Tone=${tone}, State=${state}`);
    const key = Object.keys(b.componentProperties).find((x) => x.split("#")[0] === "Icon");
    if (key) b.setProperties({ [key]: iconComp(iconName).id });
    return b;
  };
  const tryVariant = (setName, names) => { for (const n of names) { try { return variant(setName, n); } catch (e) { /* thử tên kế tiếp */ } } throw new Error("Thiếu biến thể " + setName + " / " + names.join(" | ")); };
  const pill = (label, kind) => {
    const b = AL("HORIZONTAL", { name: kind === "primary" ? "Button primary" : "Button secondary", primaryAxisAlignItems: "CENTER", counterAxisAlignItems: "CENTER" });
    b.paddingLeft = b.paddingRight = 16; b.counterAxisSizingMode = "FIXED"; b.resize(b.width, 40); radius(b, "radius/full");
    if (kind === "primary") b.fills = [paint("brand/brand")]; else stroke(b, "border/line-strong");
    b.appendChild(T(label, 14, 20, "Medium", kind === "primary" ? "text/on-brand" : "text/ink"));
    return b;
  };
  const fadeDown = (n) => {
    // Dải mờ dần từ nền vùng chat (đặc ở trên) xuống trong suốt: chữ cuộn lên nhạt dần rồi biến mất
    const { r, g, b } = aliasRgb("surface/canvas"); const c = { r, g, b };
    n.fills = [{ type: "GRADIENT_LINEAR", gradientTransform: [[0, 1, 0], [-1, 0, 1]], gradientStops: [{ position: 0, color: Object.assign({ a: 1 }, c) }, { position: 0.4, color: Object.assign({ a: 1 }, c) }, { position: 1, color: Object.assign({ a: 0 }, c) }] }];
  };

  // ---------- 1. Conversation Item ----------
  {
    const stage = block("Conversation Item", "Một phiên chat trong sidebar: một dòng chủ đề (chữ 13), bo tròn, cao 36. Chưa đọc: chữ đậm và chấm vàng. Yêu thích: ngôi sao. Rê chuột / focus: hiện nút ⋮ (tùy chọn phiên). Đang chọn: viên trắng, chữ xanh. Rộng 248 (sidebar 264, lề 8). Cảm ứng: cao 44, chữ 15 (Body/Sidebar touch), sao 16, nút ⋮ 40 luôn hiện (xem ngăn kéo điện thoại).", "Sidebar.jsx");
    if (stage) {
      stage.fills = [paint("sidebar/frame")];
      const comps = [];
      for (const state of ["Default", "Hover", "Selected"]) for (const unread of ["No", "Yes"]) {
        const sel = state === "Selected", hover = state === "Hover";
        const c = comp(`State=${state}, Unread=${unread}`, "HORIZONTAL", { itemSpacing: 8, counterAxisAlignItems: "CENTER" });
        c.paddingLeft = 12; c.paddingRight = hover ? 4 : 12; c.paddingTop = c.paddingBottom = 0;
        fixed(c, 248, 36); radius(c, "radius/full");
        c.fills = sel ? [paint("sidebar/frame-active")] : hover ? [paint("sidebar/frame-hover")] : [];
        const ink = sel ? "sidebar/on-frame-active" : "sidebar/on-frame";
        const t = unread === "Yes" && !sel ? T("Kiểm tra tiến độ đề tài cấp thành phố", 13, 18, "Semi Bold", ink) : TX("Kiểm tra tiến độ đề tài cấp thành phố", "Body/Small", ink);
        t.name = "Topic"; c.appendChild(t); oneLine(t);
        const star = icon("favorite", 14, ink); star.name = "Favorite"; c.appendChild(star);
        for (const n of star.findAll((x) => "fills" in x && x.type !== "INSTANCE")) n.fills = [paint(ink)];
        const dot = figma.createEllipse(); dot.name = "Unread dot"; dot.resize(8, 8); dot.fills = [paint("brand/gold")]; dot.visible = unread === "Yes" && !sel; c.appendChild(dot);
        if (hover) { const m = iconButton("more", "Frame", "Default"); m.name = "More"; m.resize(32, 32); c.appendChild(m); }
        comps.push(c);
      }
      const s = makeSet(stage, "Conversation Item", comps, "Phiên chat trong Sidebar.jsx (li > button + nút ⋮ PopupMenu).", { dir: "VERTICAL", gap: 12, bg: "sidebar/frame", align: "MIN" });
      const tp = s.addComponentProperty("Topic", "TEXT", "Kiểm tra tiến độ đề tài cấp thành phố");
      const fp = s.addComponentProperty("Favorite", "BOOLEAN", false);
      for (const c of s.children) {
        c.findOne((n) => n.name === "Topic").componentPropertyReferences = { characters: tp };
        c.findOne((n) => n.name === "Favorite").componentPropertyReferences = { visible: fp };
      }
    }
  }

  // ---------- 2. Search Field ----------
  {
    const stage = block("Search Field", "Ô tìm hội thoại trên nền xanh: cao 36 (cảm ứng 44, chữ 15), bo tròn, nền xanh đậm, viền frame-edge, chữ 13. Nút xóa (28, icon close 16) chỉ hiện khi đã gõ. Focus: viền và vòng on-frame.", "Sidebar.jsx");
    if (stage) {
      stage.fills = [paint("sidebar/frame")];
      const comps = [];
      for (const state of ["Empty", "Filled", "Focus"]) {
        const c = comp(`State=${state}`, "HORIZONTAL", { itemSpacing: 8, counterAxisAlignItems: "CENTER" });
        c.paddingLeft = 16; c.paddingRight = state === "Filled" ? 8 : 16;
        fixed(c, 240, 36); radius(c, "radius/full");
        c.fills = [paint("sidebar/frame-sunken")];
        stroke(c, state === "Focus" ? "sidebar/on-frame" : "sidebar/frame-edge", state === "Focus" ? 2 : 1);
        const t = TX(state === "Filled" ? "nhiệm vụ" : "Tìm hội thoại", "Body/Small", state === "Filled" ? "sidebar/on-frame" : "sidebar/on-frame-muted"); t.name = "Text";
        c.appendChild(t); oneLine(t);
        if (state === "Filled") {
          const x = AL("HORIZONTAL", { name: "Clear", primaryAxisAlignItems: "CENTER", counterAxisAlignItems: "CENTER" });
          fixed(x, 28, 28); radius(x, "radius/full");
          x.appendChild(icon("close", 16, "sidebar/on-frame-muted")); c.appendChild(x);
        }
        comps.push(c);
      }
      makeSet(stage, "Search Field", comps, "Ô tìm kiếm trong Sidebar.jsx (input type=search). Esc xóa nội dung.", { dir: "VERTICAL", gap: 16, bg: "sidebar/frame", align: "MIN" });
    }
  }

  // ---------- 3. Menu (bộ lọc, tùy chọn phiên, tài khoản) ----------
  {
    const stage = block("Popup Menu", "Menu bật lên từ một nút (popover, phím mũi tên): mở xuống, mép trái thẳng nút, chạm mép màn hình thì lật. Mục cao 36 (cảm ứng 44), icon 16, chữ 14 Medium; dấu tích cho lựa chọn đang áp dụng. Bộ lọc dùng chọn một (menuitemradio) và đóng sau 100ms; lệnh thường đóng ngay.", "PopupMenu.jsx, FilterMenu.jsx, Settings.jsx");
    if (stage) {
      stage.counterAxisAlignItems = "MIN";
      const comps = [];
      for (const state of ["Default", "Hover"]) for (const checked of ["No", "Yes"]) {
        const c = comp(`State=${state}, Checked=${checked}`, "HORIZONTAL", { itemSpacing: 10, counterAxisAlignItems: "CENTER" });
        c.paddingLeft = c.paddingRight = 10; fixed(c, 200, 36); radius(c, "radius/lg");
        c.fills = state === "Hover" ? [paint("surface/surface-2")] : [];
        const ic = icon("chat", 16, "text/ink-2"); ic.name = "Icon"; c.appendChild(ic);
        const t = T("Tất cả", 14, 20, "Medium"); t.name = "Label"; c.appendChild(t); oneLine(t);
        const ck = icon("check", 16, "text/ink"); ck.name = "Check"; ck.visible = checked === "Yes"; c.appendChild(ck);
        comps.push(c);
      }
      const s = makeSet(stage, "Menu Item", comps, "Một mục menu (PopupMenu.jsx). Checked=Yes: mục đang chọn của nhóm chọn một.", { gap: 16 });
      const lp = s.addComponentProperty("Label", "TEXT", "Tất cả");
      const ip = s.addComponentProperty("Icon", "INSTANCE_SWAP", iconComp("chat").id);
      for (const c of s.children) {
        c.findOne((n) => n.name === "Label").componentPropertyReferences = { characters: lp };
        c.findOne((n) => n.name === "Icon").componentPropertyReferences = { mainComponent: ip };
      }
      const item = (label, iconName, st = "Default", checked = "No") => {
        const i = variant("Menu Item", `State=${st}, Checked=${checked}`);
        setProp(i, "Label", label);
        const key = Object.keys(i.componentProperties).find((x) => x.split("#")[0] === "Icon");
        if (key) i.setProperties({ [key]: iconComp(iconName).id });
        return i;
      };
      const menu = (name, width, rows, desc, extra) => {
        const m = comp(name, "VERTICAL", { itemSpacing: 0 });
        pad(m, 4, 4); m.fills = [paint("surface/raised")]; stroke(m, "border/line"); radius(m, "radius/xl"); shadow(m, "Shadow/Floating button");
        fixedWidth(m, width); // cố định bề rộng trước, rồi các mục mới FILL được
        if (extra) extra(m);
        for (const r of rows) { m.appendChild(r); r.layoutSizingHorizontal = "FILL"; }
        m.description = desc; stage.appendChild(m);
        return m;
      };
      menu("Menu / Filter", 184, [item("Tất cả", "chat", "Default", "Yes"), item("Chưa đọc", "unread", "Hover"), item("Yêu thích", "favorite")],
        "Menu của nút lọc (FilterMenu.jsx): chọn một, nhãn bộ lọc đang áp dụng hiện ở đầu danh sách.");
      menu("Menu / Conversation", 208, [item("Thêm vào Yêu thích", "favorite"), item("Đổi tên", "rename", "Hover"), item("Đánh dấu chưa đọc", "unread"), item("Xóa", "delete")],
        "Tùy chọn một phiên (conversationActions.js), dùng cho nút ⋮ ở danh sách và ở header. Phiên đang mở không có \"Đánh dấu chưa đọc\"; phiên cuối cùng không có \"Xóa\".");
      menu("Menu / Account", 248, [], "Bảng Tài khoản và cài đặt (Settings.jsx): chọn giao diện, Đăng xuất.", (m) => {
        const lg = T("Giao diện", 12, 16, "Medium", "text/ink-2"); const lw = AL("HORIZONTAL", { name: "Legend" }); lw.paddingLeft = 8; lw.paddingTop = 4; lw.paddingBottom = 8; lw.appendChild(lg); m.appendChild(lw);
        for (const [label, on, sub] of [["Theo hệ thống", true, "Máy đang ở chế độ sáng"], ["Sáng", false], ["Tối", false]]) {
          const r = AL("HORIZONTAL", { name: "Option", itemSpacing: 12, counterAxisAlignItems: "CENTER" }); r.paddingLeft = r.paddingRight = 8; r.paddingTop = r.paddingBottom = 6;
          r.counterAxisSizingMode = "AUTO"; m.appendChild(r);
          const dot = figma.createEllipse(); dot.name = "Radio"; dot.resize(16, 16); dot.fills = [paint("surface/surface")]; stroke(dot, on ? "brand/brand" : "border/line-strong", on ? 5 : 1.5); r.appendChild(dot);
          const col = AL("VERTICAL", { name: "Text" }); r.appendChild(col);
          col.appendChild(T(label, 14, 20, "Regular"));
          if (sub) col.appendChild(T(sub, 12, 16, "Regular", "text/ink-2"));
        }
        const hr = figma.createRectangle(); hr.name = "Divider"; hr.resize(200, 1); hr.fills = [paint("border/line")]; m.appendChild(hr);
        m.appendChild(item("Đăng xuất", "sign-out"));
        hr.layoutSizingHorizontal = "FILL";
      });
    }
  }

  // ---------- 4. Filter Bar ----------
  {
    const stage = block("Filter Bar", "Đầu danh sách: tên bộ lọc đang áp dụng (chữ 13 Medium, on-frame-muted) và nút lọc mở Menu / Filter. Tên phiên bên dưới sáng hơn nhãn này (sidebar/item-text).", "Sidebar.jsx, FilterMenu.jsx");
    if (stage) {
      stage.fills = [paint("sidebar/frame")];
      const c = comp("Filter Bar", "HORIZONTAL", { counterAxisAlignItems: "CENTER", primaryAxisAlignItems: "SPACE_BETWEEN" });
      c.paddingLeft = 12; c.paddingRight = 0; fixed(c, 248, 36);
      const t = T("Tất cả", 13, 18, "Medium", "sidebar/on-frame-muted"); t.name = "Label"; c.appendChild(t);
      c.appendChild(iconButton("filter", "Frame"));
      c.description = "Nhãn bộ lọc + nút lọc (aria-haspopup=menu).";
      stage.appendChild(c);
      const lp = c.addComponentProperty("Label", "TEXT", "Tất cả"); t.componentPropertyReferences = { characters: lp };
    }
  }

  // ---------- 5. Chat Header ----------
  {
    const stage = block("Chat Header", "Không có thanh nền: tin nhắn cuộn lên nhạt dần rồi biến mất ở mép trên (dải mờ từ nền vùng chat). Máy tính: nút ⋮ (tùy chọn phiên đang mở). Điện thoại: nút menu, nút cuộc trò chuyện mới và ⋮. Tên phiên chỉ có cho trình đọc màn hình (h1 ẩn).", "ChatPane.jsx");
    if (stage) {
      const comps = [];
      for (const device of ["Desktop", "Mobile"]) {
        const mobile = device === "Mobile";
        const c = comp(`Device=${device}`, "HORIZONTAL", { itemSpacing: 4, counterAxisAlignItems: "CENTER" });
        c.paddingLeft = c.paddingRight = mobile ? 12 : 24;
        fixed(c, mobile ? 375 : 760, 64); fadeDown(c);
        if (mobile) c.appendChild(iconButton("menu"));
        const sp = AL("HORIZONTAL", { name: "Spacer" }); c.appendChild(sp); sp.layoutGrow = 1;
        if (mobile) c.appendChild(iconButton("edit"));
        c.appendChild(iconButton("more"));
        comps.push(c);
      }
      makeSet(stage, "Chat Header", comps, "Header của ChatPane.jsx. Trên iPhone có thêm lề an toàn phía trên (safe-area).", { dir: "VERTICAL", gap: 24, align: "MIN" });
    }
  }

  // ---------- 6. Message ----------
  {
    const stage = block("Message", "Tin của người dùng: bong bóng xanh nhạt thương hiệu, góc dưới phải nhọn 6px, chỉ có giờ gửi nằm dưới (không avatar: bên phải luôn là người dùng). Hỏi tiếp: phần trích nằm trên bong bóng, vạch xanh bên trái, icon ↩, tối đa 2 dòng; bôi đen thì là nguyên văn đoạn chọn, trả lời cả câu trả lời thì là dàn ý (các tiêu đề nối bằng ·). Không có dòng tiêu đề “Trả lời GeoAgent”. Tin của bot: dòng tên + giờ, thẻ trắng viền bubble-edge, góc trên trái nhọn, có tiêu đề, đoạn văn, danh sách chấm xanh và bảng; bên dưới là Answer Footer.", "ChatPane.jsx, MessageContent.jsx");
    if (stage) {
      stage.counterAxisAlignItems = "MIN";
      const u = comp("Message / User", "VERTICAL", { itemSpacing: 6, counterAxisAlignItems: "MAX" });
      fixedWidth(u, 392);
      // Đoạn trích (blockquote): vạch trái quote/bar, chữ quote/text cỡ nhỏ, tối đa 2 dòng; ẩn khi không trả lời
      const q = AL("HORIZONTAL", { name: "Quote", itemSpacing: 6, counterAxisAlignItems: "MIN" }); q.paddingLeft = 10; q.paddingRight = 12; q.paddingTop = q.paddingBottom = 6;
      q.fills = [paint("surface/surface-2")]; q.topLeftRadius = q.bottomLeftRadius = 0; q.setBoundVariable("topRightRadius", V["radius/lg"]); q.setBoundVariable("bottomRightRadius", V["radius/lg"]);
      q.strokes = [paint("text/link")]; q.strokeLeftWeight = 2; q.strokeTopWeight = q.strokeRightWeight = q.strokeBottomWeight = 0; q.strokeAlign = "INSIDE";
      u.appendChild(q); q.layoutSizingHorizontal = "FILL";
      const qt = TX("Tỷ lệ giải ngân 72% tương ứng 297 tỷ đã giải ngân trên dự toán 412 tỷ.", "Body/Small", "text/ink-2"); qt.name = "Quote text";
      q.appendChild(icon("reply", 14, "text/ink-2")); q.appendChild(qt); wrapText(qt); qt.textTruncation = "ENDING"; qt.maxLines = 2;
      const b = AL("HORIZONTAL", { name: "Bubble" }); b.paddingLeft = b.paddingRight = 16; b.paddingTop = b.paddingBottom = 10;
      b.fills = [paint("brand/brand-soft")]; radii(b, "radius/bubble", "radius/bubble", "radius/bubble-tip", "radius/bubble");
      u.appendChild(b); b.layoutSizingHorizontal = "FILL";
      const ut = TX("Tổng hợp tình hình nhiệm vụ KH&CN cấp thành phố năm 2025 và so sánh với 2024.", "Body/Bubble"); ut.name = "Text";
      b.appendChild(ut); wrapText(ut);
      const meta = AL("HORIZONTAL", { name: "Meta", itemSpacing: 8, counterAxisAlignItems: "CENTER" }); u.appendChild(meta);
      const tm = TX("09:12", "Caption/Default", "text/ink-2"); tm.name = "Time"; meta.appendChild(tm);
      stage.appendChild(u);
      u.description = "Tin của người dùng (tối đa 75% bề rộng cột trên máy tính, 85% trên điện thoại). Reply = có phần trích: nguyên văn đoạn bôi đen, hoặc dàn ý khi trả lời cả câu trả lời. Gửi lỗi: thay dòng giờ bằng Status Message / Send failed.";
      const tp = u.addComponentProperty("Text", "TEXT", ut.characters);
      const tt = u.addComponentProperty("Time", "TEXT", "09:12");
      const rp = u.addComponentProperty("Reply", "BOOLEAN", false);
      const qp = u.addComponentProperty("Quote", "TEXT", qt.characters);
      ut.componentPropertyReferences = { characters: tp }; tm.componentPropertyReferences = { characters: tt };
      q.componentPropertyReferences = { visible: rp }; qt.componentPropertyReferences = { characters: qp };
      // Ví dụ bật Reply: tin trả lời một đoạn trong câu trả lời trước
      const ur = u.createInstance(); ur.name = "Message / User (Reply)";
      ur.setProperties({ [rp]: true, [tp]: "Giải thích kỹ hơn phần này" }); stage.appendChild(ur);
      // Ví dụ trả lời cả câu trả lời: phần trích là dàn ý (toPreview trong answerText.js)
      const ua = u.createInstance(); ua.name = "Message / User (Reply answer)";
      ua.setProperties({ [rp]: true, [qp]: "1. Nhiệm vụ KH&CN cấp thành phố · 2. Kinh phí sự nghiệp KH&CN · 3. Sở hữu trí tuệ · 4. So sánh với 2024", [tp]: "Giải thích kỹ phần kinh phí" }); stage.appendChild(ua);

      const m = comp("Message / Bot", "VERTICAL", { itemSpacing: 8 });
      const hr = AL("HORIZONTAL", { name: "Sender", itemSpacing: 8, counterAxisAlignItems: "CENTER" }); m.appendChild(hr);
      hr.appendChild(variant("Bot Avatar", "Size=28"));
      const sn = TX("GeoAgent", "Label/Small"); sn.name = "Sender name"; hr.appendChild(sn);
      const bt = TX("09:12", "Caption/Default", "text/ink-2"); bt.name = "Time"; hr.appendChild(bt);
      const card = AL("VERTICAL", { name: "Bubble", itemSpacing: 12 }); card.paddingLeft = card.paddingRight = 20; card.paddingTop = card.paddingBottom = 16;
      card.fills = [paint("surface/surface")]; stroke(card, "border/bubble-edge"); radii(card, "radius/bubble-tip", "radius/bubble", "radius/bubble", "radius/bubble");
      shadow(card, "Shadow/Bot bubble");
      m.appendChild(card); fixedWidth(m, 640); fill(card);
      const h3 = TX("Nhận xét", "Heading/Message heading"); card.appendChild(h3); wrapText(h3);
      const p = TX("Số nhiệm vụ mở mới tăng 21% so với năm trước, trong khi:", "Body/Message"); card.appendChild(p); wrapText(p);
      const list = AL("VERTICAL", { name: "List", itemSpacing: 4 }); card.appendChild(list); fill(list);
      for (const it of ["Doanh thu tăng 525%", "Lợi nhuận kế toán tăng 11,6%"]) {
        const li = AL("HORIZONTAL", { name: "Item", itemSpacing: 10, counterAxisAlignItems: "MIN" }); list.appendChild(li); fill(li);
        const d = figma.createFrame(); d.name = "Marker"; d.resize(6, 24); d.fills = [];
        const dot = figma.createEllipse(); dot.resize(5, 5); dot.x = 0; dot.y = 10; dot.fills = [paint("brand/brand")]; d.appendChild(dot);
        li.appendChild(d);
        const lt = TX(it, "Body/Message"); li.appendChild(lt); wrapText(lt);
      }
      stage.appendChild(m);
      m.description = "Câu trả lời của bot (MessageContent.jsx): tiêu đề, đoạn văn, danh sách, bảng, link nguồn. Chữ đậm và link [nhãn](https://…) trong đoạn văn.";
      const bp = m.addComponentProperty("Time", "TEXT", "09:12");
      bt.componentPropertyReferences = { characters: bp };

      const ty = comp("Typing Indicator", "HORIZONTAL", { itemSpacing: 12, counterAxisAlignItems: "CENTER" });
      ty.appendChild(variant("Bot Avatar", "Size=28"));
      const dots = AL("HORIZONTAL", { name: "Dots", itemSpacing: 6, counterAxisAlignItems: "CENTER" }); ty.appendChild(dots);
      [1, 0.6, 0.3].forEach((o) => { const e = figma.createEllipse(); e.resize(6, 6); e.fills = [paint("text/ink-2")]; e.opacity = o; dots.appendChild(e); });
      ty.description = "Bot đang trả lời: 3 chấm nhấp nháy lệch nhau 200ms (role=status). Tắt chuyển động khi người dùng chọn giảm chuyển động.";
      stage.appendChild(ty);
    }
  }

  // ---------- 7. Answer Footer ----------
  {
    const stage = block("Answer Footer", "Dưới mỗi câu trả lời. Có bảng hoặc dẫn link: lưu ý kiểm tra (link nguồn đã nằm ngay trong câu trả lời). Luôn có nút Trả lời (hỏi tiếp về cả câu trả lời: ô soạn tin hiện dàn ý các tiêu đề, toàn văn gửi kèm cho AI; cách làm bằng bàn phím cho bôi đen / vuốt để trả lời) và Sao chép (bảng sao chép dạng Tab, dán vào Excel thành ô); có bảng thì thêm Tải bảng (CSV). Nút chỉ có icon 20 trong ô 36 (cảm ứng 44), tên ở tooltip; xong thì icon đổi thành dấu tích 2 giây.", "AnswerFooter.jsx");
    if (stage) {
      const c = comp("Answer Footer", "VERTICAL", { itemSpacing: 6 });
      c.paddingLeft = 4; fixedWidth(c, 640);
      const note = AL("HORIZONTAL", { name: "Note", itemSpacing: 6, counterAxisAlignItems: "MIN" }); c.appendChild(note); fill(note);
      note.appendChild(icon("info", 14, "text/ink-2"));
      const nt = T("GeoAgent có thể sai. Kiểm tra lại với văn bản gốc trước khi kê khai.", 12, 16, "Regular", "text/ink-2"); note.appendChild(nt); wrapText(nt);
      const act = AL("HORIZONTAL", { name: "Actions", itemSpacing: 2 }); c.appendChild(act);
      act.appendChild(iconButton("reply")); act.appendChild(iconButton("copy")); act.appendChild(iconButton("download"));
      c.description = "AnswerFooter.jsx: <AnswerFooter blocks={m.blocks} title={…} onReply={replyTo} />. Câu trả lời không có bảng chỉ còn Trả lời và Sao chép.";
      stage.appendChild(c);
    }
  }

  // ---------- 8. Data Table ----------
  {
    const stage = block("Data Table", "Bảng trong câu trả lời: chỉ đường kẻ ngang, cột đầu căn trái, cột số căn phải với chữ số đều nhau. Bảng rộng thì cuộn ngang trong khung, không làm vỡ trang.", "MessageContent.jsx › DataTable");
    if (stage) {
      const c = comp("Data Table", "VERTICAL");
      const rows = [["Chỉ tiêu", "2024", "2025", "Biến động"], ["Nhiệm vụ mở mới", "38", "46", "+21%"], ["Kinh phí giải ngân", "254 tỷ", "297 tỷ", "+17%"], ["Đơn sáng chế, GPHI", "71", "89", "+25%"]];
      const widths = [160, 96, 96, 104];
      rows.forEach((r, i) => {
        const row = AL("HORIZONTAL", { name: i === 0 ? "Head" : "Row " + i }); c.appendChild(row);
        bottomRule(row, i === 0 ? "border/line" : "border/rule");
        r.forEach((cell, j) => {
          const cf = AL("HORIZONTAL", { name: "Cell", primaryAxisAlignItems: j === 0 ? "MIN" : "MAX" });
          cf.paddingLeft = j === 0 ? 0 : 12; cf.paddingRight = j === r.length - 1 ? 0 : (j === 0 ? 24 : 12);
          cf.paddingTop = i === 0 ? 2 : 8; cf.paddingBottom = i === 0 ? 6 : 8;
          row.appendChild(cf); cf.primaryAxisSizingMode = "FIXED"; cf.resize(widths[j], cf.height);
          cf.appendChild(i === 0 ? TX(cell, "Caption/Table head", "text/ink-2") : TX(cell, "Body/Default"));
        });
      });
      c.description = "Bảng dữ liệu (role=region, focus được để cuộn ngang bằng bàn phím).";
      stage.appendChild(c);
    }
  }

  // ---------- 9. Composer ----------
  {
    const stage = block("Composer", "Ô soạn tin dính đáy khung chat: bo 28, viền line-strong, bóng Composer, cao tối thiểu 56. Trái: đính kèm. Phải: micro; khi đã gõ, nút gửi xanh xuất hiện và micro dịch sang trái. Hỏi tiếp (Reply, Reply answer): thẻ trong khung, phía trên ô nhập, không có dòng tiêu đề (nền surface-2, vạch xanh 3px, icon ↩, tối đa 2 dòng, nút ✕ hoặc Esc để bỏ). Bôi đen: nguyên văn đoạn chọn; cả câu trả lời: dàn ý các tiêu đề. Mất mạng: dòng báo phía trên ô, vẫn gõ được; tin gửi lúc đó hiện Chưa gửi được + Thử lại. Enter gửi, Shift+Enter xuống dòng.", "Composer.jsx");
    if (stage) {
      const comps = [];
      for (const state of ["Empty", "Typing", "Reply", "Reply answer", "Offline"]) {
        const c = comp(`State=${state}`, "VERTICAL", { itemSpacing: 8 });
        fixedWidth(c, 640);
        if (state === "Offline") {
          const n = AL("HORIZONTAL", { name: "Notice", itemSpacing: 8, counterAxisAlignItems: "CENTER" }); n.paddingLeft = 8; c.appendChild(n);
          n.appendChild(icon("warning", 16, "text/danger"));
          const nt = TX("Mất kết nối mạng. Tin nhắn chưa gửi được cho đến khi có mạng lại.", "Body/Small", "text/ink-2"); n.appendChild(nt); fill(n); wrapText(nt);
        }
        // Khung ngoài (viền, bóng) xếp dọc: đoạn trích (khi trả lời) rồi hàng nhập, như Composer.jsx
        const box = AL("VERTICAL", { name: "Box", itemSpacing: 4 });
        box.paddingLeft = box.paddingRight = 8; box.paddingTop = box.paddingBottom = 8;
        radius(box, "radius/composer"); box.fills = [paint("surface/surface")]; shadow(box, "Shadow/Composer"); stroke(box, "border/line-strong", 1);
        c.appendChild(box); box.layoutSizingHorizontal = "FILL";
        if (state === "Reply" || state === "Reply answer") {
          // Thẻ hỏi tiếp (Composer.jsx): bo rounded-bubble, nền quote, vạch 3px tròn đầu, icon ↩ 14 thẳng dòng đầu,
          // nội dung tối đa 2 dòng, nút ✕ 32 (cảm ứng 40). Không có dòng tiêu đề.
          const q = AL("HORIZONTAL", { name: "Quote", itemSpacing: 12, counterAxisAlignItems: "CENTER" });
          q.paddingLeft = 12; q.paddingRight = 6; q.paddingTop = q.paddingBottom = 8;
          q.fills = [paint("surface/surface-2")]; radius(q, "radius/bubble");
          box.appendChild(q); q.layoutSizingHorizontal = "FILL";
          const bar = figma.createRectangle(); bar.name = "Bar"; bar.resize(3, 20); bar.cornerRadius = 2; bar.fills = [paint("text/link")];
          q.appendChild(bar); bar.layoutAlign = "STRETCH";
          const body = AL("HORIZONTAL", { name: "Content", itemSpacing: 6, counterAxisAlignItems: "MIN" }); q.appendChild(body); body.layoutGrow = 1; body.layoutSizingHorizontal = "FILL";
          // Icon 14 trong ô cao 18 (= dòng chữ Body/Small) để thẳng dòng đầu, như mt-0.5 trong code
          const riBox = AL("HORIZONTAL", { name: "Icon", primaryAxisAlignItems: "CENTER", counterAxisAlignItems: "CENTER" }); fixed(riBox, 14, 18);
          riBox.appendChild(icon("reply", 14, "text/ink-2")); body.appendChild(riBox);
          const qt = TX(state === "Reply" ? "Tỷ lệ giải ngân 72% tương ứng 297 tỷ đã giải ngân trên dự toán 412 tỷ." : "1. Nhiệm vụ KH&CN cấp thành phố · 2. Kinh phí sự nghiệp KH&CN · 3. Sở hữu trí tuệ · 4. So sánh với 2024", "Body/Small", "text/ink-2"); qt.name = "Quote text";
          body.appendChild(qt); wrapText(qt); qt.textTruncation = "ENDING"; qt.maxLines = 2;
          const x = AL("HORIZONTAL", { name: "Bỏ trích dẫn (Esc)", primaryAxisAlignItems: "CENTER", counterAxisAlignItems: "CENTER" });
          fixed(x, 32, 32); radius(x, "radius/full"); x.appendChild(icon("close", 16, "text/ink-2")); q.appendChild(x);
        }
        const rowIn = AL("HORIZONTAL", { name: "Input row", itemSpacing: 4, counterAxisAlignItems: "MAX" });
        box.appendChild(rowIn); rowIn.layoutSizingHorizontal = "FILL";
        const clip = variant("Round Button", "Type=Ghost, State=Default");
        { const k = Object.keys(clip.componentProperties).find((x) => x.split("#")[0] === "Icon"); if (k) clip.setProperties({ [k]: iconComp("attach").id }); }
        rowIn.appendChild(clip);
        const field = AL("HORIZONTAL", { name: "Field", counterAxisAlignItems: "CENTER" }); field.paddingLeft = field.paddingRight = 4; field.paddingTop = field.paddingBottom = 8;
        rowIn.appendChild(field); field.layoutGrow = 1; field.layoutSizingHorizontal = "FILL"; field.layoutSizingVertical = "HUG";
        const typed = state === "Typing" || state === "Reply" || state === "Reply answer";
        const t = TX(state === "Typing" ? "Thủ tục đăng ký nhiệm vụ KH&CN cấp thành phố gồm những gì?" : state === "Reply" ? "Giải thích kỹ hơn phần này" : state === "Reply answer" ? "Giải thích kỹ phần kinh phí" : "Hỏi GeoAgent", "Body/Input", typed ? "text/ink" : "text/ink-2"); t.name = "Text";
        field.appendChild(t); wrapText(t);
        const mic = variant("Round Button", "Type=Ghost, State=Default");
        { const k = Object.keys(mic.componentProperties).find((x) => x.split("#")[0] === "Icon"); if (k) mic.setProperties({ [k]: iconComp("microphone").id }); }
        rowIn.appendChild(mic);
        if (typed) rowIn.appendChild(variant("Round Button", "Type=Send, State=Default"));
        comps.push(c);
      }
      makeSet(stage, "Composer", comps, "Composer.jsx. Ô nhập tự giãn tối đa 8 dòng. State=Reply: hỏi tiếp về đoạn bôi đen (nguyên văn). State=Reply answer: hỏi tiếp về cả câu trả lời (dàn ý các tiêu đề; không có tiêu đề thì đoạn văn đầu).", { dir: "VERTICAL", gap: 24, align: "MIN" });
    }
  }

  // ---------- 10. Status Message ----------
  {
    const stage = block("Status Message", "Thông báo lỗi ngay tại chỗ, icon cảnh báo + chữ text/danger (đỏ trên nền sáng, đỏ nhạt trên nền tối, đều đạt 4.5:1). Send failed: dưới tin của người dùng, có nút Thử lại (tắt khi chưa có mạng). Login error: trên nút Đăng nhập (role=alert).", "ChatPane.jsx, Welcome.jsx");
    if (stage) {
      const comps = [];
      for (const type of ["Send failed", "Login error"]) {
        const c = comp(`Type=${type}`, "HORIZONTAL", { itemSpacing: 8, counterAxisAlignItems: "CENTER" });
        if (type === "Send failed") {
          c.appendChild(icon("warning", 14, "text/danger"));
          c.appendChild(T("Chưa gửi được: mất kết nối mạng.", 12, 16, "Regular", "text/danger"));
          const r = AL("HORIZONTAL", { name: "Retry", itemSpacing: 4, counterAxisAlignItems: "CENTER" }); r.paddingLeft = r.paddingRight = 8; r.counterAxisSizingMode = "FIXED"; r.resize(r.width, 32); c.appendChild(r);
          r.appendChild(icon("retry", 14, "text/danger")); r.appendChild(T("Thử lại", 12, 16, "Medium", "text/danger"));
        } else {
          c.counterAxisAlignItems = "MIN"; fixedWidth(c, 340);
          c.appendChild(icon("warning", 16, "text/danger"));
          const t = T("Không kết nối được máy chủ. Kiểm tra mạng rồi đăng nhập lại.", 14, 20, "Regular", "text/danger"); c.appendChild(t); wrapText(t);
        }
        comps.push(c);
      }
      makeSet(stage, "Status Message", comps, "Thông báo lỗi (gửi tin, đăng nhập). Dòng mất mạng nằm trong Composer / Offline.", { dir: "VERTICAL", gap: 16, align: "MIN" });
    }
  }

  // ---------- 11. Dialog ----------
  {
    const stage = block("Dialog", "Hộp thoại modal gốc (dialog showModal): khóa trang, giữ focus, Esc hoặc bấm ra ngoài để hủy, đóng xong trả focus về nút đã mở. Xóa: focus mặc định ở Hủy. Đổi tên (từ header): ô nhập chọn sẵn tên cũ, Enter để lưu.", "ConversationDialogs.jsx");
    if (stage) {
      const comps = [];
      for (const type of ["Delete", "Rename"]) {
        const c = comp(`Type=${type}`, "VERTICAL", { itemSpacing: 0 });
        pad(c, 20, 20); fixedWidth(c, 384); c.fills = [paint("surface/surface")]; stroke(c, "border/line"); radius(c, "radius/2xl"); shadow(c, "Shadow/Login card");
        const h = TX(type === "Delete" ? "Xóa phiên chat?" : "Đổi tên phiên chat", "Heading/Chat title"); c.appendChild(h); wrapText(h);
        const gap = (px) => { const g = figma.createFrame(); g.name = "Gap"; g.resize(1, px); g.fills = []; return g; };
        if (type === "Delete") {
          c.appendChild(gap(8));
          const d = TX("“Kiểm tra tiến độ đề tài cấp thành phố” và toàn bộ tin nhắn trong phiên sẽ bị xóa. Không thể hoàn tác.", "Body/Default", "text/ink-2"); c.appendChild(d); wrapText(d);
        } else {
          c.appendChild(gap(16));
          const inp = AL("HORIZONTAL", { name: "Input", counterAxisAlignItems: "CENTER" }); inp.paddingLeft = inp.paddingRight = 12;
          inp.counterAxisSizingMode = "FIXED"; inp.resize(inp.width, 44); radius(inp, "radius/xl"); stroke(inp, "state/focus", 2);
          c.appendChild(inp); inp.layoutSizingHorizontal = "FILL";
          const v = TX("Tổng hợp nhiệm vụ KH&CN 2025 so với 2024", "Body/Default"); inp.appendChild(v); oneLine(v);
        }
        c.appendChild(gap(20));
        const row = AL("HORIZONTAL", { name: "Actions", itemSpacing: 8, primaryAxisAlignItems: "MAX" }); c.appendChild(row); row.layoutSizingHorizontal = "FILL";
        row.appendChild(pill("Hủy", "secondary")); row.appendChild(pill(type === "Delete" ? "Xóa" : "Lưu", "primary"));
        comps.push(c);
      }
      makeSet(stage, "Dialog", comps, "Hộp thoại xóa / đổi tên phiên chat (DeleteDialog, RenameDialog).", { gap: 32, align: "MIN" });
    }
  }

  // ---------- 12. Empty State ----------
  {
    const stage = block("Empty State", "Phiên mới (bấm Cuộc trò chuyện mới): lời mời và 3 câu hỏi gợi ý về KH&CN, bấm là gửi luôn. Câu hỏi đầu tiên thành tên phiên trong danh sách.", "ChatPane.jsx");
    if (stage) {
      const c = comp("Empty State", "VERTICAL", { itemSpacing: 20 });
      fixedWidth(c, 576);
      const head = AL("HORIZONTAL", { name: "Heading", itemSpacing: 12, counterAxisAlignItems: "CENTER" }); c.appendChild(head);
      head.appendChild(tryVariant("Bot Avatar", ["Size=36", "Size=28"]));
      head.appendChild(TX("Bạn cần GeoAgent hỗ trợ việc gì?", "Display/Welcome title"));
      for (const q of ["So sánh nhiệm vụ KH&CN năm 2025 với 2024", "Thủ tục đăng ký nhiệm vụ KH&CN cấp thành phố gồm những gì?", "Tình hình giải ngân kinh phí sự nghiệp KH&CN năm nay"]) {
        const s = AL("HORIZONTAL", { name: "Suggestion", counterAxisAlignItems: "CENTER" }); s.paddingLeft = s.paddingRight = 16; s.paddingTop = s.paddingBottom = 12;
        s.fills = [paint("surface/surface")]; stroke(s, "border/bubble-edge"); radius(s, "radius/2xl");
        c.appendChild(s); s.layoutSizingHorizontal = "FILL";
        const t = TX(q, "Body/Default"); s.appendChild(t); wrapText(t);
      }
      c.description = "Trạng thái rỗng của ChatPane (SUGGESTIONS).";
      stage.appendChild(c);
    }
  }

  // ---------- 13. Mẫu ghép ----------
  let patSec = root.findChild((n) => n.name === "06 Pattern");
  if (!patSec) {
    patSec = AL("VERTICAL", { name: "06 Pattern", itemSpacing: 48 }); patSec.paddingLeft = patSec.paddingRight = 96;
    root.appendChild(patSec); fill(patSec);
    const head = AL("VERTICAL", { name: "Section header", itemSpacing: 8 }); patSec.appendChild(head); fill(head);
    head.appendChild(T("06  Mẫu ghép", 32, 40, "Bold", "text/ink", "Plus Jakarta Sans"));
    const hd = T("Các component ghép thành màn hình thật: thẻ đăng nhập, sidebar và màn chat trên máy tính. Dùng làm điểm bắt đầu khi thiết kế màn mới.", 15, 24, "Regular", "text/ink-2");
    head.appendChild(hd); hd.textAutoResize = "HEIGHT"; hd.resize(880, hd.height);
    const rl = figma.createRectangle(); rl.resize(100, 1); rl.fills = [paint("border/line")]; head.appendChild(rl); rl.layoutSizingHorizontal = "FILL";

    const row = AL("HORIZONTAL", { name: "Screens", itemSpacing: 48, counterAxisAlignItems: "MIN", layoutWrap: "WRAP", counterAxisSpacing: 48 }); patSec.appendChild(row); fill(row);
    const label = (frame, text) => { const w = AL("VERTICAL", { name: text, itemSpacing: 12 }); w.appendChild(T(text, 16, 24, "Semi Bold")); w.appendChild(frame); row.appendChild(w); };

    // Thẻ đăng nhập trên nền xanh
    const login = figma.createFrame(); login.name = "Login"; login.fills = [paint("sidebar/frame")];
    login.layoutMode = "VERTICAL"; login.primaryAxisSizingMode = "FIXED"; login.counterAxisSizingMode = "FIXED"; login.resize(560, 640);
    login.primaryAxisAlignItems = "CENTER"; login.counterAxisAlignItems = "CENTER"; login.cornerRadius = 16; login.clipsContent = true;
    const cardL = AL("VERTICAL", { name: "Welcome Card", itemSpacing: 0, counterAxisAlignItems: "CENTER" });
    cardL.paddingLeft = cardL.paddingRight = 40; cardL.paddingTop = 36; cardL.paddingBottom = 24;
    cardL.fills = [paint("surface/card")]; radius(cardL, "radius/2xl"); shadow(cardL, "Shadow/Login card");
    login.appendChild(cardL); cardL.counterAxisSizingMode = "FIXED"; cardL.resize(420, cardL.height);
    cardL.appendChild(emblem(72));
    const gap = (h) => { const s = figma.createFrame(); s.name = "Gap"; s.resize(1, h); s.fills = []; return s; };
    cardL.appendChild(gap(20));
    const wt = TX("Chào mừng tới GeoAgent", "Display/Welcome title"); wt.textAlignHorizontal = "CENTER"; cardL.appendChild(wt);
    cardL.appendChild(gap(8));
    const ws = TX("Trợ lý AI của Sở Khoa học và Công nghệ Hà Nội.", "Body/Default", "text/ink-2"); ws.textAlignHorizontal = "CENTER"; cardL.appendChild(ws); wrapText(ws);
    cardL.appendChild(gap(28));
    const btn = variant("Button / Primary", "State=Default"); cardL.appendChild(btn); btn.layoutSizingHorizontal = "FILL";
    cardL.appendChild(gap(20));
    const foot = AL("HORIZONTAL", { name: "Footer", primaryAxisAlignItems: "CENTER", counterAxisAlignItems: "CENTER" }); foot.paddingTop = 16;
    foot.strokes = [paint("border/rule")]; foot.strokeTopWeight = 1; foot.strokeBottomWeight = 0; foot.strokeLeftWeight = 0; foot.strokeRightWeight = 0;
    cardL.appendChild(foot); fill(foot);
    const run = AL("HORIZONTAL", { name: "Powered by", itemSpacing: 6, counterAxisAlignItems: "CENTER" }); foot.appendChild(run);
    run.appendChild(TX("Vận hành trên", "Body/Small", "text/ink-2"));
    const gotix = figma.createNodeFromSvg('<svg xmlns="http://www.w3.org/2000/svg" width="56" height="24" viewBox="0 0 793 340"><path fill="#1d1416" d="M10,9 L34,9 L34,2 L2,2 L2,338 L34,338 L34,331 L10,331 Z"/><path fill="#1d1416" d="M783,331 L759,331 L759,338 L791,338 L791,2 L759,2 L759,9 L783,9 Z"/></svg>');
    gotix.name = "gotix"; gotix.fills = [];
    for (const v of gotix.findAll((x) => x.type === "VECTOR")) v.fills = [paint("text/ink")];
    const gw = T("gotix", 15.5, 24, "Black"); gw.letterSpacing = { unit: "PIXELS", value: -0.4 }; gotix.appendChild(gw);
    gw.x = Math.round((56 - gw.width) / 2); gw.y = 0;
    run.appendChild(gotix);
    label(login, "Đăng nhập");

    // Sidebar
    const side = AL("VERTICAL", { name: "Sidebar", itemSpacing: 0 }); side.fills = [paint("sidebar/frame")]; side.cornerRadius = 16; side.clipsContent = true;
    side.primaryAxisSizingMode = "FIXED"; side.counterAxisSizingMode = "FIXED"; side.resize(264, 760);
    const brand = AL("HORIZONTAL", { name: "Brand", itemSpacing: 12, counterAxisAlignItems: "CENTER" }); brand.paddingLeft = brand.paddingRight = 16;
    side.appendChild(brand); fill(brand); brand.counterAxisSizingMode = "FIXED"; brand.resize(264, 64);
    brand.appendChild(emblem(32));
    const bcol = AL("VERTICAL", { name: "Name" }); brand.appendChild(bcol);
    bcol.appendChild(TX("GeoAgent", "Heading/Brand", "sidebar/on-frame"));
    bcol.appendChild(TX("Trợ lý AI thông minh", "Caption/Default", "sidebar/on-frame-muted"));
    const nb = AL("HORIZONTAL", { name: "New chat", itemSpacing: 12, counterAxisAlignItems: "CENTER" }); nb.paddingLeft = 20; nb.paddingRight = 16;
    side.appendChild(nb); nb.counterAxisSizingMode = "FIXED"; nb.resize(nb.width, 36);
    nb.appendChild(icon("edit", 18, "sidebar/on-frame"));
    nb.appendChild(T("Cuộc trò chuyện mới", 13, 18, "Medium", "sidebar/on-frame"));
    const sw = AL("HORIZONTAL", { name: "Search" }); sw.paddingLeft = sw.paddingRight = 12; sw.paddingTop = 8; side.appendChild(sw); fill(sw);
    const sf = variant("Search Field", "State=Empty"); sw.appendChild(sf); sf.layoutSizingHorizontal = "FILL";
    const fw = AL("HORIZONTAL", { name: "Filter" }); fw.paddingLeft = 8; fw.paddingRight = 8; fw.paddingTop = 12; side.appendChild(fw); fill(fw);
    const fbar = compSec.findOne((n) => n.type === "COMPONENT" && n.name === "Filter Bar").createInstance(); fw.appendChild(fbar); fbar.layoutSizingHorizontal = "FILL";
    const list = AL("VERTICAL", { name: "List", itemSpacing: 2 }); list.paddingLeft = list.paddingRight = 8; list.paddingTop = list.paddingBottom = 8;
    side.appendChild(list); fill(list); list.layoutGrow = 1;
    const convs = [["Tổng hợp nhiệm vụ KH&CN 2025 so với 2024", "Selected", "No", true], ["Kiểm tra tiến độ đề tài cấp thành phố", "Default", "Yes", false], ["Kiểm thử bản cập nhật mới", "Default", "No", true], ["Thủ tục đăng ký nhiệm vụ KH&CN", "Hover", "No", false]];
    for (const [topic, st, un, fav] of convs) { const it = variant("Conversation Item", `State=${st}, Unread=${un}`); setProp(it, "Topic", topic); setProp(it, "Favorite", fav); list.appendChild(it); it.layoutSizingHorizontal = "FILL"; }
    const me = AL("HORIZONTAL", { name: "User (mở Menu / Account)", itemSpacing: 12, counterAxisAlignItems: "CENTER" }); me.paddingLeft = me.paddingRight = 16; me.paddingTop = me.paddingBottom = 12;
    me.strokes = [paint("sidebar/divider")]; me.strokeTopWeight = 1; me.strokeBottomWeight = 0; me.strokeLeftWeight = 0; me.strokeRightWeight = 0;
    side.appendChild(me); fill(me);
    me.appendChild(avatar("Frame", 28, "N"));
    me.appendChild(T("Nguyễn Minh Quân", 13, 18, "Medium", "sidebar/on-frame"));
    label(side, "Sidebar");

    // Màn chat máy tính
    const app = AL("HORIZONTAL", { name: "Desktop chat", itemSpacing: 0 }); app.cornerRadius = 16; app.clipsContent = true;
    app.primaryAxisSizingMode = "FIXED"; app.counterAxisSizingMode = "FIXED"; app.resize(1280, 800);
    app.fills = [paint("surface/canvas")]; stroke(app, "border/rule");
    const s2 = side.clone(); s2.cornerRadius = 0; app.appendChild(s2); s2.layoutSizingVertical = "FILL";
    const pane = AL("VERTICAL", { name: "Chat pane", itemSpacing: 0 }); app.appendChild(pane); pane.layoutSizingHorizontal = "FILL"; pane.layoutSizingVertical = "FILL";
    const hdr = variant("Chat Header", "Device=Desktop"); pane.appendChild(hdr); hdr.layoutSizingHorizontal = "FILL";
    const msgs = AL("VERTICAL", { name: "Messages", itemSpacing: 32 }); msgs.paddingLeft = msgs.paddingRight = 72; msgs.paddingTop = 24; msgs.paddingBottom = 16;
    pane.appendChild(msgs); msgs.layoutSizingHorizontal = "FILL"; msgs.layoutSizingVertical = "FILL";
    const um = (compSec.findOne((n) => n.type === "COMPONENT" && n.name === "Message / User")).createInstance();
    msgs.appendChild(um); um.layoutAlign = "MAX";
    const bm = (compSec.findOne((n) => n.type === "COMPONENT" && n.name === "Message / Bot")).createInstance();
    msgs.appendChild(bm); bm.layoutSizingHorizontal = "FILL";
    const af = compSec.findOne((n) => n.type === "COMPONENT" && n.name === "Answer Footer").createInstance(); msgs.appendChild(af); af.layoutSizingHorizontal = "FILL";
    const ti = (compSec.findOne((n) => n.type === "COMPONENT" && n.name === "Typing Indicator")).createInstance(); msgs.appendChild(ti);
    const cw = AL("HORIZONTAL", { name: "Composer area" }); cw.paddingLeft = cw.paddingRight = 72; cw.paddingTop = 8; cw.paddingBottom = 20;
    pane.appendChild(cw); cw.layoutSizingHorizontal = "FILL";
    // Đang trả lời câu trả lời phía trên: đoạn trích trong ô soạn tin (bôi đen → Hỏi GeoAgent, hoặc nút Trả lời)
    const cp = variant("Composer", "State=Reply"); cw.appendChild(cp); cp.layoutSizingHorizontal = "FILL";
    const appWrap = AL("VERTICAL", { name: "Màn chat (máy tính)", itemSpacing: 12 }); appWrap.appendChild(T("Màn chat (máy tính)", 16, 24, "Semi Bold")); appWrap.appendChild(app);
    patSec.appendChild(appWrap);
    log.push("+ Mẫu ghép: Đăng nhập, Sidebar, Màn chat");

    // ===== Điện thoại (375 × 812, iPhone có tai thỏ): theo code mobile của app
    if (!FX["Shadow/Drawer"]) {
      const e = figma.createEffectStyle(); e.name = "Shadow/Drawer"; e.description = "Ngăn kéo danh sách trên điện thoại (8px 0 32px, 18%)";
      e.effects = [{ type: "DROP_SHADOW", color: { r: 11 / 255, g: 31 / 255, b: 68 / 255, a: 0.18 }, offset: { x: 8, y: 0 }, radius: 32, spread: 0, visible: true, blendMode: "NORMAL" }];
      FX["Shadow/Drawer"] = e;
    }
    const W = 375, H = 812, SAFE_TOP = 47, SAFE_BOTTOM = 34;
    const phone = (name, bg) => {
      const f = figma.createFrame(); f.name = name;
      f.layoutMode = "VERTICAL"; f.primaryAxisSizingMode = "FIXED"; f.counterAxisSizingMode = "FIXED"; f.resize(W, H);
      f.fills = [paint(bg)]; f.cornerRadius = 40; f.clipsContent = true; stroke(f, "border/line");
      return f;
    };
    // Thanh trạng thái iOS nằm trong vùng lề an toàn trên (code: pt-[var(--safe-top)])
    const statusBar = (onDark) => {
      const s = AL("HORIZONTAL", { name: "Status bar (safe area)", primaryAxisAlignItems: "SPACE_BETWEEN", counterAxisAlignItems: "CENTER" });
      s.paddingLeft = 36; s.paddingRight = 28; s.counterAxisSizingMode = "FIXED"; s.resize(W, SAFE_TOP); s.primaryAxisSizingMode = "FIXED";
      const ink = onDark ? "sidebar/on-frame" : "text/ink";
      s.appendChild(T("9:41", 16, 20, "Semi Bold", ink));
      const bat = figma.createFrame(); bat.name = "Battery"; bat.resize(25, 12); bat.cornerRadius = 4; bat.fills = []; stroke(bat, ink, 1);
      const lvl = figma.createRectangle(); lvl.resize(19, 8); lvl.x = 3; lvl.y = 2; lvl.cornerRadius = 2; lvl.fills = [paint(ink)]; bat.appendChild(lvl);
      s.appendChild(bat);
      return s;
    };
    const homeBar = (onDark) => {
      const h = AL("HORIZONTAL", { name: "Home indicator (safe area)", primaryAxisAlignItems: "CENTER", counterAxisAlignItems: "MAX" });
      h.paddingBottom = 8; h.counterAxisSizingMode = "FIXED"; h.resize(W, SAFE_BOTTOM); h.primaryAxisSizingMode = "FIXED";
      const pill = figma.createRectangle(); pill.name = "Pill"; pill.resize(134, 5); pill.cornerRadius = 3; pill.fills = [paint(onDark ? "sidebar/on-frame" : "text/ink")];
      h.appendChild(pill);
      return h;
    };

    const mRow = AL("HORIZONTAL", { name: "Mobile screens", itemSpacing: 48, counterAxisAlignItems: "MIN", layoutWrap: "WRAP", counterAxisSpacing: 48 });
    const mWrap = AL("VERTICAL", { name: "Điện thoại", itemSpacing: 12 }); patSec.appendChild(mWrap); fill(mWrap);
    mWrap.appendChild(T("Điện thoại (375 × 812)", 20, 28, "Semi Bold"));
    const mNote = T("Dưới 768 px: sidebar thành ngăn kéo mở từ nút menu; header chỉ có nút menu, cuộc trò chuyện mới và ⋮ nổi trên dải mờ. Lề an toàn trên 47 px và dưới 34 px (iPhone có tai thỏ). Trên iPhone thật chữ hiển thị bằng SF Pro (code dùng -apple-system); bản vẽ dùng Inter.", 14, 22, "Regular", "text/ink-2");
    mWrap.appendChild(mNote); mNote.textAutoResize = "HEIGHT"; mNote.resize(880, mNote.height);
    mWrap.appendChild(mRow); fill(mRow);
    const mLabel = (frame, text) => { const w = AL("VERTICAL", { name: text, itemSpacing: 12 }); w.appendChild(T(text, 16, 24, "Semi Bold")); w.appendChild(frame); mRow.appendChild(w); };

    // 1. Đăng nhập: thẻ rộng 100% − 32px, lề trong 24px (px-6)
    const mLogin = phone("Mobile / Login", "sidebar/frame");
    mLogin.appendChild(statusBar(true));
    const mBody = AL("VERTICAL", { name: "Body", primaryAxisAlignItems: "CENTER", counterAxisAlignItems: "CENTER" });
    mLogin.appendChild(mBody); mBody.layoutSizingHorizontal = "FILL"; mBody.layoutSizingVertical = "FILL";
    const mCard = cardL.clone(); mBody.appendChild(mCard);
    mCard.paddingLeft = mCard.paddingRight = 24; mCard.resize(W - 32, mCard.height);
    mLogin.appendChild(homeBar(true));
    mLabel(mLogin, "Đăng nhập (điện thoại)");

    // 2. Màn chat: header điện thoại, tin nhắn lề 16 (px-4), bóng bot lề 16/14, ô soạn lề 32 (px-8)
    const buildMobileChat = (name) => {
      const f = phone(name, "surface/canvas");
      const top = statusBar(false); top.fills = [paint("surface/surface")]; f.appendChild(top);
      const h = variant("Chat Header", "Device=Mobile"); f.appendChild(h); h.layoutSizingHorizontal = "FILL";
      const ms = AL("VERTICAL", { name: "Messages", itemSpacing: 32 }); ms.paddingLeft = ms.paddingRight = 16; ms.paddingTop = 16; ms.paddingBottom = 0;
      f.appendChild(ms); ms.layoutSizingHorizontal = "FILL"; ms.layoutSizingVertical = "FILL"; ms.clipsContent = true;
      const u = compSec.findOne((n) => n.type === "COMPONENT" && n.name === "Message / User").createInstance();
      ms.appendChild(u); u.layoutAlign = "MAX";
      u.resize(Math.round((W - 32) * 0.85), u.height); // tối đa 85% cột (max-w-[85%])
      const b = compSec.findOne((n) => n.type === "COMPONENT" && n.name === "Message / Bot").createInstance();
      ms.appendChild(b); b.layoutSizingHorizontal = "FILL";
      const af2 = compSec.findOne((n) => n.type === "COMPONENT" && n.name === "Answer Footer").createInstance(); ms.appendChild(af2); af2.layoutSizingHorizontal = "FILL";
      const bub = b.findOne((n) => n.name === "Bubble"); if (bub) { bub.paddingLeft = bub.paddingRight = 16; bub.paddingTop = bub.paddingBottom = 14; }
      const cw2 = AL("HORIZONTAL", { name: "Composer area" }); cw2.paddingLeft = cw2.paddingRight = 32; cw2.paddingTop = 12; cw2.paddingBottom = 12;
      f.appendChild(cw2); cw2.layoutSizingHorizontal = "FILL";
      const c2 = variant("Composer", "State=Empty"); cw2.appendChild(c2); c2.layoutSizingHorizontal = "FILL";
      f.appendChild(homeBar(false));
      return f;
    };
    const mChat = buildMobileChat("Mobile / Chat");
    mLabel(mChat, "Màn chat (điện thoại)");

    // 3. Ngăn kéo: rộng 86% (tối đa 340), lớp phủ 40%, bóng 8px 0 32px, có nút đóng
    const mDrawer = buildMobileChat("Mobile / Drawer open");
    const scrim = figma.createRectangle(); scrim.name = "Scrim"; scrim.fills = [paint("surface/scrim")];
    mDrawer.appendChild(scrim); scrim.layoutPositioning = "ABSOLUTE"; scrim.x = 0; scrim.y = 0; scrim.resize(W, H);
    // Ngăn kéo dựng riêng theo cỡ cảm ứng của Sidebar.jsx (pointer-coarse:): chữ 15/20 (Body/Sidebar touch),
    // icon 20, hàng và ô tìm kiếm cao 44, nút lọc/⋮ 40. Không có rê chuột: nút ⋮ luôn hiện trên mọi phiên.
    const DW = Math.min(340, Math.round(W * 0.86));
    const dr = AL("VERTICAL", { name: "Drawer", itemSpacing: 0 }); dr.fills = [paint("sidebar/frame")]; dr.clipsContent = true;
    mDrawer.appendChild(dr); dr.layoutPositioning = "ABSOLUTE"; dr.x = 0; dr.y = 0; fixed(dr, DW, H);
    dr.paddingTop = SAFE_TOP; dr.paddingBottom = SAFE_BOTTOM; shadow(dr, "Shadow/Drawer");
    const touchBtn = (name, iconName, color) => {
      const b = AL("HORIZONTAL", { name, primaryAxisAlignItems: "CENTER", counterAxisAlignItems: "CENTER" });
      fixed(b, 40, 40); radius(b, "radius/full"); b.appendChild(icon(iconName, 20, color)); return b;
    };
    const touchText = (chars, color, weight) => {
      const t = weight ? T(chars, 15, 20, weight, color) : TX(chars, "Body/Sidebar touch", color);
      return t;
    };
    // Thương hiệu + nút đóng
    const dBrand = AL("HORIZONTAL", { name: "Brand", itemSpacing: 12, counterAxisAlignItems: "CENTER" }); dBrand.paddingLeft = 16; dBrand.paddingRight = 12;
    dr.appendChild(dBrand); fill(dBrand); dBrand.counterAxisSizingMode = "FIXED"; dBrand.resize(DW, 64);
    dBrand.appendChild(emblem(32));
    const dName = AL("VERTICAL", { name: "Name" }); dBrand.appendChild(dName); fill(dName);
    dName.appendChild(TX("GeoAgent", "Heading/Brand", "sidebar/on-frame"));
    dName.appendChild(TX("Trợ lý AI thông minh", "Caption/Default", "sidebar/on-frame-muted"));
    dBrand.appendChild(touchBtn("Close (Đóng danh sách hội thoại)", "close", "sidebar/on-frame-muted"));
    // Cuộc trò chuyện mới: h-11, icon 20, chữ 15 Medium
    const dNewWrap = AL("HORIZONTAL", { name: "New chat" }); dNewWrap.paddingLeft = dNewWrap.paddingRight = 8; dr.appendChild(dNewWrap); fill(dNewWrap);
    const dNew = AL("HORIZONTAL", { name: "Button", itemSpacing: 12, counterAxisAlignItems: "CENTER" }); dNew.paddingLeft = 12; dNew.paddingRight = 16;
    dNewWrap.appendChild(dNew); dNew.counterAxisSizingMode = "FIXED"; dNew.resize(dNew.width, 44);
    dNew.appendChild(icon("edit", 20, "sidebar/on-frame"));
    dNew.appendChild(touchText("Cuộc trò chuyện mới", "sidebar/on-frame", "Medium"));
    // Ô tìm kiếm: h-11, chữ 15
    const dSearchWrap = AL("HORIZONTAL", { name: "Search" }); dSearchWrap.paddingLeft = dSearchWrap.paddingRight = 12; dSearchWrap.paddingTop = 8; dr.appendChild(dSearchWrap); fill(dSearchWrap);
    const dSearch = AL("HORIZONTAL", { name: "Search Field (cảm ứng)", counterAxisAlignItems: "CENTER" }); dSearch.paddingLeft = dSearch.paddingRight = 16;
    dSearchWrap.appendChild(dSearch); fill(dSearch); dSearch.counterAxisSizingMode = "FIXED"; dSearch.resize(dSearch.width, 44); fill(dSearch);
    dSearch.fills = [paint("sidebar/frame-sunken")]; stroke(dSearch, "sidebar/frame-edge"); radius(dSearch, "radius/full");
    const dPh = touchText("Tìm hội thoại", "sidebar/on-frame-muted"); dSearch.appendChild(dPh); oneLine(dPh);
    // Nhãn bộ lọc + nút lọc 40
    const dFilter = AL("HORIZONTAL", { name: "Filter", counterAxisAlignItems: "CENTER", primaryAxisAlignItems: "SPACE_BETWEEN" }); dFilter.paddingLeft = 20; dFilter.paddingRight = 8; dFilter.paddingTop = 12;
    dr.appendChild(dFilter); fill(dFilter);
    dFilter.appendChild(touchText("Tất cả", "sidebar/on-frame-muted", "Medium"));
    dFilter.appendChild(touchBtn("Filter (Lọc)", "filter", "sidebar/on-frame-muted"));
    // Danh sách: hàng min-h-11, chữ 15, sao 16, chấm 8, nút ⋮ 40 luôn hiện
    const dList = AL("VERTICAL", { name: "List", itemSpacing: 2 }); dList.paddingLeft = dList.paddingRight = 8; dList.paddingTop = dList.paddingBottom = 8;
    dr.appendChild(dList); fill(dList); dList.layoutGrow = 1;
    const dConvs = [["Tổng hợp nhiệm vụ KH&CN 2025 so với 2024", true, false, true], ["Kiểm tra tiến độ đề tài cấp thành phố", false, true, false], ["Kiểm thử bản cập nhật mới", false, false, true], ["Thủ tục đăng ký nhiệm vụ KH&CN", false, false, false]];
    for (const [topic, sel, unread, fav] of dConvs) {
      const r = AL("HORIZONTAL", { name: "Conversation Item (cảm ứng)" + (sel ? " · Selected" : unread ? " · Unread" : ""), itemSpacing: 8, counterAxisAlignItems: "CENTER" });
      r.paddingLeft = 12; r.paddingRight = 4; dList.appendChild(r); fill(r); r.counterAxisSizingMode = "FIXED"; r.resize(r.width, 44); fill(r); radius(r, "radius/full");
      r.fills = sel ? [paint("sidebar/frame-active")] : [];
      const ink = sel ? "sidebar/on-frame-active" : "sidebar/on-frame";
      const t = unread ? touchText(topic, ink, "Semi Bold") : touchText(topic, ink); t.name = "Topic"; r.appendChild(t); oneLine(t);
      if (fav) { const star = icon("favorite", 16, ink); star.name = "Favorite"; r.appendChild(star); for (const n of star.findAll((x) => "fills" in x && x.type !== "INSTANCE")) n.fills = [paint(ink)]; }
      if (unread) { const dot = figma.createEllipse(); dot.name = "Unread dot"; dot.resize(8, 8); dot.fills = [paint("brand/gold")]; r.appendChild(dot); }
      r.appendChild(touchBtn("More (Tùy chọn)", "more", sel ? "sidebar/on-frame-active-muted" : "sidebar/on-frame-muted"));
    }
    // Người dùng: avatar 28, tên 15 Medium
    const dMe = AL("HORIZONTAL", { name: "User (mở Menu / Account)", itemSpacing: 12, counterAxisAlignItems: "CENTER" }); dMe.paddingLeft = dMe.paddingRight = 16; dMe.paddingTop = dMe.paddingBottom = 14;
    dMe.strokes = [paint("sidebar/divider")]; dMe.strokeTopWeight = 1; dMe.strokeBottomWeight = 0; dMe.strokeLeftWeight = 0; dMe.strokeRightWeight = 0;
    dr.appendChild(dMe); fill(dMe);
    dMe.appendChild(avatar("Frame", 28, "N"));
    dMe.appendChild(touchText("Nguyễn Minh Quân", "sidebar/on-frame", "Medium"));
    mLabel(mDrawer, "Danh sách mở (ngăn kéo)");
    log.push("+ Điện thoại: Đăng nhập, Màn chat, Ngăn kéo");

    // Giao diện tối: bản sao các màn điện thoại, đặt mode Dark cho bộ GeoAgent / Semantic
    if (DARK_STATUS.modeId) {
      const darkRow = AL("HORIZONTAL", { name: "Mobile screens (dark)", itemSpacing: 48, counterAxisAlignItems: "MIN", layoutWrap: "WRAP", counterAxisSpacing: 48 });
      mWrap.appendChild(T("Giao diện tối", 16, 24, "Semi Bold")); mWrap.appendChild(darkRow); fill(darkRow);
      for (const [src, label] of [[mLogin, "Đăng nhập (tối)"], [mChat, "Màn chat (tối)"], [mDrawer, "Ngăn kéo (tối)"]]) {
        const f = src.clone(); f.name = src.name + " (dark)";
        try { f.setExplicitVariableModeForCollection(DARK_STATUS.collection, DARK_STATUS.modeId); }
        catch (e) { DARK_STATUS.error = "Không đặt được mode Dark cho khung: " + (e.message || e); }
        const w = AL("VERTICAL", { name: label, itemSpacing: 12 }); w.appendChild(T(label, 16, 24, "Semi Bold")); w.appendChild(f); darkRow.appendChild(w);
      }
      log.push("+ Điện thoại (tối)");
    }
  }

  // Cách dùng trong code (React + Tailwind) ghi vào mô tả từng component: dev mở Inspect là thấy
  for (const [name, doc] of Object.entries(REACT_DOC)) {
    for (const n of root.findAll((x) => (x.type === "COMPONENT_SET" || (x.type === "COMPONENT" && x.parent.type !== "COMPONENT_SET")) && x.name === name)) n.description = doc;
  }

  await tiers(root, V, vars, paint, T);
  await linkStyles();
  await buildDarkCopy(page, root);
  figma.viewport.scrollAndZoomIntoView([root]);
  return { report: await qa(page, root, await figma.variables.getLocalVariablesAsync()), tokens: await exportTokens() };
}

// Icon thêm vào bộ icon sau lần dựng đầu (lấy từ public/geoagent-icons/*.svg). Plugin tạo component nếu file Figma chưa có.
// Icon đã bỏ khỏi bộ icon (src/improved/icon-data.js): plugin xóa component tương ứng trong Figma
const ICON_REMOVED = ["phone"];
// Bộ icon dạng variant (thuộc tính "Icon"). Tên cũ đặt tay trong Figma được đổi về tên này.
const ICON_SET = "Icon";
const ICON_SET_OLD = ["Icon table"];
const ICON_SVG = {
  "filter": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 5h20\"></path><path d=\"M6 12h12\"></path><path d=\"M9 19h6\"></path></svg>",
  "unread": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12.7 3H4a2 2 0 0 0-2 2v16.286a.71.71 0 0 0 1.212.502l2.202-2.202A2 2 0 0 1 6.828 19H20a2 2 0 0 0 2-2v-4.7\"></path><circle cx=\"19\" cy=\"6\" r=\"3\"></circle></svg>",
  "rename": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\"></path><path d=\"m15 5 4 4\"></path></svg>",
  "delete": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10 11v6\"></path><path d=\"M14 11v6\"></path><path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\"></path><path d=\"M3 6h18\"></path><path d=\"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\"></path></svg>",
  "sign-out": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m16 17 5-5-5-5\"></path><path d=\"M21 12H9\"></path><path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\"></path></svg>",
  "reply": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20 18v-2a4 4 0 0 0-4-4H4\"></path><path d=\"m9 17-5-5 5-5\"></path></svg>\n",
  "temporary-chat": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 3h2\"></path><path d=\"M16 19h-2\"></path><path d=\"M2 12v-2\"></path><path d=\"M2 16v5.286a.71.71 0 0 0 1.212.502l1.149-1.149\"></path><path d=\"M20 19a2 2 0 0 0 2-2v-1\"></path><path d=\"M22 10v2\"></path><path d=\"M22 6V5a2 2 0 0 0-2-2\"></path><path d=\"M4 3a2 2 0 0 0-2 2v1\"></path><path d=\"M8 19h2\"></path><path d=\"M8 3h2\"></path></svg>",
  "camera": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z\"></path><circle cx=\"12\" cy=\"13\" r=\"3\"></circle></svg>",
  "image": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" ry=\"2\"></rect><circle cx=\"9\" cy=\"9\" r=\"2\"></circle><path d=\"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21\"></path></svg>",
};
// <legacy-colors> Màu của các phiên bản token cũ (lấy từ lịch sử git), dùng cho lệnh Cập nhật màu trang. Mã màu → alias.
const LEGACY_COLORS = {"light":{"#0b4fa8":["brand/brand","brand/brand-mark","sidebar/on-frame-active","text/link"],"#093f86":["brand/brand-hover","sidebar/frame-hover","avatar/blue-fg"],"#072f66":["brand/brand-pressed","sidebar/frame-sunken"],"#dce8f8":["brand/brand-soft","sidebar/on-frame-muted-strong","avatar/selected-bg"],"#ffffff":["brand/mark-glyph","sidebar/frame-active","sidebar/on-frame","surface/surface","surface/raised","text/on-brand"],"#ffc20e":["brand/gold"],"#3d2a00":["brand/gold-ink"],"#08397a":["sidebar/frame"],"#4fa3ff":["sidebar/frame-edge"],"#b8d1f2":["sidebar/on-frame-muted"],"#526079":["sidebar/on-frame-active-muted","text/ink-2"],"#ffffff@0.15":["sidebar/divider"],"#ffffff@0.5":["sidebar/scrollbar"],"#f2f5f9":["surface/surface-2"],"#f7f9fc":["surface/canvas"],"#eef2f7":["surface/panel"],"#e2e8f0":["surface/panel-hover"],"#d0d9e6":["surface/panel-active"],"#0b1f44@0.4":["surface/scrim"],"#0b1f44@0.35":["surface/scrollbar"],"#0b1f44":["text/ink"],"#c62828":["text/danger"],"#d5dce8":["border/line"],"#e6ebf2":["border/rule"],"#7d889c":["border/line-strong"],"#c2ccda":["border/bubble-edge"],"#1c6ed6":["state/focus","state/info"],"#8a95a8":["state/offline","border/line-strong"],"#17784a":["state/success"],"#e89b00":["state/warning"],"#eaf2fc":["avatar/blue-bg"],"#fff3cc":["avatar/amber-bg"],"#6e4a08":["avatar/amber-fg"],"#e3eef0":["avatar/teal-bg"],"#1f5560":["avatar/teal-fg"],"#ece6f3":["avatar/violet-bg"],"#4e3a6e":["avatar/violet-fg"],"#ffffff@0.16":["avatar/frame-bg"],"#a3141a":["brand/brand","sidebar/frame","sidebar/on-frame-active","text/link","text/danger","brand/brand-mark"],"#8a1218":["brand/brand-hover"],"#741015":["brand/brand-pressed"],"#f5d6d0":["brand/brand-soft"],"#d9251d":["brand/brand-mark"],"#ffd21f":["brand/mark-glyph"],"#e9b84a":["brand/gold"],"#3d1205":["brand/gold-ink"],"#ae2f33":["sidebar/frame-hover"],"#fff7f0":["sidebar/frame-active","sidebar/on-frame"],"#85101a":["sidebar/frame-sunken"],"#e39a90":["sidebar/frame-edge"],"#f2cfc6":["sidebar/on-frame-muted"],"#f8e2da":["sidebar/on-frame-muted-strong"],"#7a4b47":["sidebar/on-frame-active-muted"],"#fff7f0@0.15":["sidebar/divider"],"#fff7f0@0.5":["sidebar/scrollbar"],"#f5f1ee":["surface/surface-2"],"#fcf8f7":["surface/canvas"],"#f6f1ee":["surface/panel"],"#eee6e2":["surface/panel-hover"],"#e7ddd8":["surface/panel-active"],"#1d1416@0.4":["surface/scrim"],"#1d1416@0.35":["surface/scrollbar"],"#1d1416":["text/ink"],"#6b5f5c":["text/ink-2"],"#e7dfdb":["border/line"],"#f0e9e6":["border/rule"],"#958884":["border/line-strong"],"#d9cdc8":["border/bubble-edge"],"#1a5fd6":["state/focus"],"#9a8f8c":["state/offline"],"#f8e3e1":["avatar/red-bg"],"#8a1c22":["avatar/red-fg"],"#f6ecd6":["avatar/amber-bg"],"#f6dcd6":["avatar/selected-bg"],"#fff7f0@0.16":["avatar/frame-bg"]},"dark":{"#4fa3ff":["brand/brand","sidebar/on-frame-active"],"#7cc4ff":["brand/brand-hover","text/link","state/focus"],"#3d8fef":["brand/brand-pressed"],"#15315a":["brand/brand-soft","sidebar/frame-active","avatar/blue-bg"],"#0b4fa8":["brand/brand-mark"],"#ffffff":["brand/mark-glyph","text/on-brand"],"#ffc20e":["brand/gold"],"#3d2a00":["brand/gold-ink"],"#13244a":["sidebar/frame","surface/surface"],"#1a2d55":["sidebar/frame-hover","surface/surface-2","surface/panel"],"#0a1630":["sidebar/frame-sunken","surface/canvas","text/on-brand","avatar/selected-bg"],"#66758f":["sidebar/frame-edge","border/line-strong","state/offline"],"#f2f6fc":["sidebar/on-frame","sidebar/on-frame-muted-strong","text/ink"],"#a9b6cc":["sidebar/on-frame-muted","sidebar/on-frame-active-muted","text/ink-2"],"#ffffff@0.15":["sidebar/divider"],"#ffffff@0.5":["sidebar/scrollbar"],"#213560":["surface/raised","surface/panel-hover"],"#2a3b5f":["surface/panel-active","border/line","border/bubble-edge"],"#000000@0.55":["surface/scrim"],"#ffffff@0.35":["surface/scrollbar"],"#ff6b6b":["text/danger"],"#22345a":["border/rule"],"#4cc38a":["state/success"],"#6aa9ff":["state/info","state/focus"],"#ffb020":["state/warning"],"#b8d1f2":["avatar/blue-fg"],"#45361b":["avatar/amber-bg"],"#f0d595":["avatar/amber-fg"],"#1d3a40":["avatar/teal-bg"],"#aadbe3":["avatar/teal-fg"],"#362b49":["avatar/violet-bg"],"#d2c4ec":["avatar/violet-fg"],"#ffffff@0.16":["avatar/frame-bg"],"#ff6a5c":["brand/brand","sidebar/on-frame-active","text/link"],"#ff8478":["brand/brand-hover"],"#f2574a":["brand/brand-pressed"],"#4a2420":["brand/brand-soft","sidebar/frame-active"],"#d9251d":["brand/brand-mark"],"#ffd21f":["brand/mark-glyph","brand/gold"],"#3d1205":["brand/gold-ink"],"#2a1a17":["sidebar/frame","surface/surface"],"#35221e":["sidebar/frame-hover","surface/surface-2","surface/panel","border/rule"],"#1c1210":["sidebar/frame-sunken","surface/canvas","text/on-brand","avatar/selected-bg"],"#8c756c":["sidebar/frame-edge","border/line-strong","state/offline"],"#fbf3ec":["sidebar/on-frame","sidebar/on-frame-muted-strong","text/ink"],"#c9b8af":["sidebar/on-frame-muted","sidebar/on-frame-active-muted","text/ink-2"],"#fff7f0@0.15":["sidebar/divider"],"#fff7f0@0.5":["sidebar/scrollbar"],"#3d2925":["surface/raised","surface/panel-hover"],"#4a3530":["surface/panel-active"],"#fff7f0@0.35":["surface/scrollbar"],"#ff8a80":["text/danger"],"#44302b":["border/line","border/bubble-edge"],"#4a2224":["avatar/red-bg"],"#f2bcb7":["avatar/red-fg"],"#fff7f0@0.16":["avatar/frame-bg"],"#c62a31":["brand/brand"],"#d1353b":["brand/brand-hover"],"#a51d23":["brand/brand-pressed","brand/brand-mark"],"#4b2022":["brand/brand-soft"],"#e9b84a":["brand/gold"],"#561217":["sidebar/frame"],"#661d21":["sidebar/frame-hover"],"#f1e3dd":["sidebar/frame-active"],"#400b10":["sidebar/frame-sunken"],"#a2635a":["sidebar/frame-edge"],"#f5ece7":["sidebar/on-frame","text/ink"],"#dcbdb5":["sidebar/on-frame-muted"],"#ecd6cf":["sidebar/on-frame-muted-strong"],"#74463f":["sidebar/on-frame-active-muted"],"#a3141a":["sidebar/on-frame-active"],"#211916":["surface/surface"],"#2e2421":["surface/surface-2","surface/panel","border/rule"],"#362b28":["surface/raised","surface/panel-hover"],"#17110f":["surface/canvas"],"#403430":["surface/panel-active","border/line"],"#b9aba6":["text/ink-2"],"#ee8079":["text/link","text/danger"],"#8a7b76":["border/line-strong","state/offline"],"#4a3c36":["border/bubble-edge"],"#79a6ff":["state/focus"],"#f6dcd6":["avatar/selected-bg"]}};
// </legacy-colors>
// <icon-data> SINH TỰ ĐỘNG bởi npm run icons:export từ src/improved/icon-data.js. Không sửa tay.
const ICON_ALL = {"menu":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 5h16\"></path><path d=\"M4 12h16\"></path><path d=\"M4 19h16\"></path></svg>","close":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M18 6 6 18\"></path><path d=\"m6 6 12 12\"></path></svg>","back":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m12 19-7-7 7-7\"></path><path d=\"M19 12H5\"></path></svg>","chevron-down":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m6 9 6 6 6-6\"></path></svg>","chevron-up":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m18 15-6-6-6 6\"></path></svg>","more":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"1\"></circle><circle cx=\"19\" cy=\"12\" r=\"1\"></circle><circle cx=\"5\" cy=\"12\" r=\"1\"></circle></svg>","filter":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 5h20\"></path><path d=\"M6 12h12\"></path><path d=\"M9 19h6\"></path></svg>","settings":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10 5H3\"></path><path d=\"M12 19H3\"></path><path d=\"M14 3v4\"></path><path d=\"M16 17v4\"></path><path d=\"M21 12h-9\"></path><path d=\"M21 19h-5\"></path><path d=\"M21 5h-7\"></path><path d=\"M8 10v4\"></path><path d=\"M8 12H3\"></path></svg>","cog":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\"></path><circle cx=\"12\" cy=\"12\" r=\"3\"></circle></svg>","notification":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10.268 21a2 2 0 0 0 3.464 0\"></path><path d=\"M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326\"></path></svg>","sign-in":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m10 17 5-5-5-5\"></path><path d=\"M15 12H3\"></path><path d=\"M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4\"></path></svg>","sign-out":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m16 17 5-5-5-5\"></path><path d=\"M21 12H9\"></path><path d=\"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4\"></path></svg>","search":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m21 21-4.34-4.34\"></path><circle cx=\"11\" cy=\"11\" r=\"8\"></circle></svg>","chat":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z\"></path><path d=\"M7 11h10\"></path><path d=\"M7 15h6\"></path><path d=\"M7 7h8\"></path></svg>","new-chat":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z\"></path><path d=\"M12 8v6\"></path><path d=\"M9 11h6\"></path></svg>","edit":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7\"></path><path d=\"M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z\"></path></svg>","group":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"></path><path d=\"M16 3.128a4 4 0 0 1 0 7.744\"></path><path d=\"M22 21v-2a4 4 0 0 0-3-3.87\"></path><circle cx=\"9\" cy=\"7\" r=\"4\"></circle></svg>","group-add":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"></path><circle cx=\"9\" cy=\"7\" r=\"4\"></circle><line x1=\"19\" x2=\"19\" y1=\"8\" y2=\"14\"></line><line x1=\"22\" x2=\"16\" y1=\"11\" y2=\"11\"></line></svg>","unread":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12.7 3H4a2 2 0 0 0-2 2v16.286a.71.71 0 0 0 1.212.502l2.202-2.202A2 2 0 0 1 6.828 19H20a2 2 0 0 0 2-2v-4.7\"></path><circle cx=\"19\" cy=\"6\" r=\"3\"></circle></svg>","temporary-chat":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14 3h2\"></path><path d=\"M16 19h-2\"></path><path d=\"M2 12v-2\"></path><path d=\"M2 16v5.286a.71.71 0 0 0 1.212.502l1.149-1.149\"></path><path d=\"M20 19a2 2 0 0 0 2-2v-1\"></path><path d=\"M22 10v2\"></path><path d=\"M22 6V5a2 2 0 0 0-2-2\"></path><path d=\"M4 3a2 2 0 0 0-2 2v1\"></path><path d=\"M8 19h2\"></path><path d=\"M8 3h2\"></path></svg>","rename":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\"></path><path d=\"m15 5 4 4\"></path></svg>","delete":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10 11v6\"></path><path d=\"M14 11v6\"></path><path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\"></path><path d=\"M3 6h18\"></path><path d=\"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\"></path></svg>","reply":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20 18v-2a4 4 0 0 0-4-4H4\"></path><path d=\"m9 17-5-5 5-5\"></path></svg>","pin":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 17v5\"></path><path d=\"M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z\"></path></svg>","unpin":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 17v5\"></path><path d=\"M15 9.34V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H7.89\"></path><path d=\"m2 2 20 20\"></path><path d=\"M9 9v1.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h11\"></path></svg>","forward":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m15 17 5-5-5-5\"></path><path d=\"M4 18v-2a4 4 0 0 1 4-4h12\"></path></svg>","select":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"></rect><path d=\"m16 9-5.5 5.5L8 12\"></path></svg>","quote":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z\"></path><path d=\"M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z\"></path></svg>","bookmark":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z\"></path></svg>","mute":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10.268 21a2 2 0 0 0 3.464 0\"></path><path d=\"M17 17H4a1 1 0 0 1-.74-1.673C4.59 13.956 6 12.499 6 8a6 6 0 0 1 .258-1.742\"></path><path d=\"m2 2 20 20\"></path><path d=\"M8.668 3.01A6 6 0 0 1 18 8c0 2.687.77 4.653 1.707 6.05\"></path></svg>","archive":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect width=\"20\" height=\"5\" x=\"2\" y=\"3\" rx=\"1\"></rect><path d=\"M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8\"></path><path d=\"M10 12h4\"></path></svg>","mention":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"4\"></circle><path d=\"M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8\"></path></svg>","translate":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m5 8 6 6\"></path><path d=\"m4 14 6-6 2-3\"></path><path d=\"M2 5h12\"></path><path d=\"M7 2h1\"></path><path d=\"m22 22-5-10-5 10\"></path><path d=\"M14 18h6\"></path></svg>","embed":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m10 9-3 3 3 3\"></path><path d=\"m14 15 3-3-3-3\"></path><rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\"></rect></svg>","report":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"10\"></circle><line x1=\"12\" x2=\"12\" y1=\"8\" y2=\"12\"></line><line x1=\"12\" x2=\"12.01\" y1=\"16\" y2=\"16\"></line></svg>","flag":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528\"></path></svg>","pending":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"10\"></circle><path d=\"M12 6v6l4 2\"></path></svg>","read":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M18 6 7 17l-5-5\"></path><path d=\"m22 10-7.5 7.5L13 16\"></path></svg>","favorite":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z\"></path></svg>","assistant":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"#000000\" stroke=\"none\" transform=\"matrix(0.0576 0 0 0.0576 -2.75 -2.11)\" d=\"M298.3 118.7A160 160 0 1 0 414 248H352V293A55 55 0 0 1 297 348H240L177 382 185 339.1A55 55 0 0 1 160 293V253A55 55 0 0 1 215 198H306.3Z\"/><circle fill=\"#000000\" stroke=\"none\" transform=\"matrix(0.0576 0 0 0.0576 -2.75 -2.11)\" cx=\"227\" cy=\"273\" r=\"17\"/><circle fill=\"#000000\" stroke=\"none\" transform=\"matrix(0.0576 0 0 0.0576 -2.75 -2.11)\" cx=\"285\" cy=\"273\" r=\"17\"/><path fill=\"none\" stroke=\"#000000\" transform=\"matrix(0.0576 0 0 0.0576 -2.75 -2.11)\" d=\"M294 113 336 67\" stroke-width=\"15\" stroke-linecap=\"round\"/><circle fill=\"#000000\" stroke=\"none\" transform=\"matrix(0.0576 0 0 0.0576 -2.75 -2.11)\" cx=\"336\" cy=\"67\" r=\"18\"/></svg>","plus":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 12h14\"></path><path d=\"M12 5v14\"></path></svg>","attach":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551\"></path></svg>","camera":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z\"></path><circle cx=\"12\" cy=\"13\" r=\"3\"></circle></svg>","image":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\" ry=\"2\"></rect><circle cx=\"9\" cy=\"9\" r=\"2\"></circle><path d=\"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21\"></path></svg>","text-format":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 20h16\"></path><path d=\"m6 16 6-12 6 12\"></path><path d=\"M8 12h8\"></path></svg>","send":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m5 12 7-7 7 7\"></path><path d=\"M12 19V5\"></path></svg>","stop":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"></rect></svg>","smile":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15 10V9\"></path><path d=\"M16.472 15a6 6 0 01-8.943 0\"></path><path d=\"M9 10V9\"></path><circle cx=\"12\" cy=\"12\" r=\"10\"></circle></svg>","microphone":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 19v3\"></path><path d=\"M19 10v2a7 7 0 0 1-14 0v-2\"></path><rect x=\"9\" y=\"2\" width=\"6\" height=\"13\" rx=\"3\"></rect></svg>","document":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z\"></path><path d=\"M14 2v5a1 1 0 0 0 1 1h5\"></path><path d=\"M10 9H8\"></path><path d=\"M16 13H8\"></path><path d=\"M16 17H8\"></path></svg>","sources":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 5v16\"></path><path d=\"M16 13h2\"></path><path d=\"M16 9h2\"></path><path d=\"M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z\"></path><path d=\"M6 13h2\"></path><path d=\"M6 9h2\"></path></svg>","link":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71\"></path><path d=\"M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71\"></path></svg>","external-link":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15 3h6v6\"></path><path d=\"M10 14 21 3\"></path><path d=\"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6\"></path></svg>","download":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 15V3\"></path><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\"></path><path d=\"m7 10 5 5 5-5\"></path></svg>","copy":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\"></rect><path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\"></path></svg>","share":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 2v13\"></path><path d=\"m16 6-4-4-4 4\"></path><path d=\"M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8\"></path></svg>","shield":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\"></path><path d=\"m9 12 2 2 4-4\"></path></svg>","key":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z\"></path><circle cx=\"16.5\" cy=\"7.5\" r=\".5\" fill=\"#000000\"></circle></svg>","retry":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8\"></path><path d=\"M21 3v5h-5\"></path></svg>","thumbs-up":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z\"></path><path d=\"M7 10v12\"></path></svg>","thumbs-down":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z\"></path><path d=\"M17 14V2\"></path></svg>","info":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"10\"></circle><path d=\"M12 16v-4\"></path><path d=\"M12 8h.01\"></path></svg>","success":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"10\"></circle><path d=\"m16 9-5.5 5.5L8 12\"></path></svg>","warning":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3\"></path><path d=\"M12 9v4\"></path><path d=\"M12 17h.01\"></path></svg>","error":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"10\"></circle><path d=\"m15 9-6 6\"></path><path d=\"m9 9 6 6\"></path></svg>","check":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20 6 9 17l-5-5\"></path></svg>","speak":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z\"></path><path d=\"M16 9a5 5 0 0 1 0 6\"></path><path d=\"M19.364 18.364a9 9 0 0 0 0-12.728\"></path></svg>","branch":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15 6a9 9 0 0 0-9 9V3\"></path><circle cx=\"18\" cy=\"6\" r=\"3\"></circle><circle cx=\"6\" cy=\"18\" r=\"3\"></circle></svg>","reasoning":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5\"></path><path d=\"M9 18h6\"></path><path d=\"M10 22h4\"></path></svg>","tool":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z\"></path></svg>","web-search":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"10\"></circle><path d=\"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20\"></path><path d=\"M2 12h20\"></path></svg>","voice-mode":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 10v3\"></path><path d=\"M6 6v11\"></path><path d=\"M10 3v18\"></path><path d=\"M14 8v7\"></path><path d=\"M18 5v13\"></path><path d=\"M22 10v3\"></path></svg>","map":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z\"></path><path d=\"M15 5.764v15\"></path><path d=\"M9 3.236v15\"></path></svg>","location":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0\"></path><circle cx=\"12\" cy=\"10\" r=\"3\"></circle></svg>","layers":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z\"></path><path d=\"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12\"></path><path d=\"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17\"></path></svg>","table":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 3v18\"></path><rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"></rect><path d=\"M3 9h18\"></path><path d=\"M3 15h18\"></path></svg>","chart":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 3v16a2 2 0 0 0 2 2h16\"></path><path d=\"M18 17V9\"></path><path d=\"M13 17V5\"></path><path d=\"M8 17v-3\"></path></svg>","panel":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"></rect><path d=\"M15 3v18\"></path></svg>","sidebar-collapse":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"></rect><path d=\"M9 3v18\"></path><path d=\"m16 15-3-3 3-3\"></path></svg>","sidebar-expand":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect width=\"18\" height=\"18\" x=\"3\" y=\"3\" rx=\"2\"></rect><path d=\"M9 3v18\"></path><path d=\"m14 9 3 3-3 3\"></path></svg>","expand":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15 3h6v6\"></path><path d=\"m21 3-7 7\"></path><path d=\"m3 21 7-7\"></path><path d=\"M9 21H3v-6\"></path></svg>","history":"<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\"></path><path d=\"M3 3v5h5\"></path><path d=\"M12 7v5l4 2\"></path></svg>"};
// </icon-data>
// Dấu hiệu GeoAgent (Icon/assistant) theo logo: chữ G khối ôm bong bóng hội thoại, hai mắt, ăng-ten.
// Lấy từ public/geoagent-icons/assistant.svg (currentColor → đen). Plugin thay hình bên trong component có sẵn,
// nên mọi instance (Bot Avatar, Typing Indicator…) đổi theo mà không phải đặt lại.
const ASSISTANT_SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#000000\" stroke-width=\"1.75\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path fill=\"#000000\" stroke=\"none\" transform=\"matrix(0.0576 0 0 0.0576 -2.75 -2.11)\" d=\"M298.3 118.7A160 160 0 1 0 414 248H352V293A55 55 0 0 1 297 348H240L177 382 185 339.1A55 55 0 0 1 160 293V253A55 55 0 0 1 215 198H306.3Z\"/><circle fill=\"#000000\" stroke=\"none\" transform=\"matrix(0.0576 0 0 0.0576 -2.75 -2.11)\" cx=\"227\" cy=\"273\" r=\"17\"/><circle fill=\"#000000\" stroke=\"none\" transform=\"matrix(0.0576 0 0 0.0576 -2.75 -2.11)\" cx=\"285\" cy=\"273\" r=\"17\"/><path fill=\"none\" stroke=\"#000000\" transform=\"matrix(0.0576 0 0 0.0576 -2.75 -2.11)\" d=\"M294 113 336 67\" stroke-width=\"15\" stroke-linecap=\"round\"/><circle fill=\"#000000\" stroke=\"none\" transform=\"matrix(0.0576 0 0 0.0576 -2.75 -2.11)\" cx=\"336\" cy=\"67\" r=\"18\"/></svg>\n";
const ASSISTANT_REV = "brand-2";
// Logo đầy đủ (public/app/logo.svg), viết lại không dùng mask để Figma nhập đúng: hình chữ G là một đường khép kín
// (vòng tròn trừ khe phải trên và bong bóng), cùng hình với dấu hiệu Icon/assistant.
const LOGO_SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">'
  + '<rect width="512" height="512" rx="112" fill="#0b4fa8"/>'
  + '<path fill="#ffffff" d="M298.3 118.7A160 160 0 1 0 414 248H352V293A55 55 0 0 1 297 348H240L177 382 185 339.1A55 55 0 0 1 160 293V253A55 55 0 0 1 215 198H306.3Z"/>'
  + '<path d="M294 113 336 67" fill="none" stroke="#ffffff" stroke-width="15" stroke-linecap="round"/>'
  + '<circle cx="336" cy="67" r="18" fill="#7cc4ff"/>'
  + '<circle cx="227" cy="273" r="17" fill="#ffffff"/>'
  + '<circle cx="285" cy="273" r="17" fill="#ffffff"/>'
  + '</svg>';

// ---------- Figma ↔ code ----------
// Kiểu chữ Figma → class Tailwind. Chỉ các mục có key trong TEXT_KEY được xuất thành token typography.
const TEXT_KEY = {
  "Display/Welcome title": "display", "Heading/Brand": "wordmark", "Heading/Chat title": "title", "Heading/Message heading": "message-heading",
  "Body/Message": "message", "Body/Bubble": "bubble", "Body/Input": "input", "Label/Button": "button", "Body/Small": "small",
  "Body/Sidebar touch": "sidebar-touch",
};
const TEXT_CODE = Object.assign(
  Object.fromEntries(Object.entries(TEXT_KEY).map(([k, v]) => [k, (k === "Heading/Brand" ? "font-heading " : "") + "text-" + v])),
  { "Body/Default": "text-sm", "Label/List title": "text-sm font-medium", "Label/List title unread": "text-sm font-unread (650; Figma dùng 600)", "Label/Small": "text-small font-medium", "Caption/Default": "text-xs", "Caption/Table head": "text-xs font-medium" }
);
const EFFECT_CODE = { "Shadow/Composer": "composer", "Shadow/Bot bubble": "bubble", "Shadow/Floating button": "float", "Shadow/Login card": "card", "Shadow/Drawer": "drawer" };
const RADIUS_ORDER = ["lg", "xl", "2xl", "bubble", "bubble-tip", "composer"];
const RADIUS_DESC = { lg: "rounded-lg: nút icon, chọn ngôn ngữ", xl: "rounded-xl: nút chính", "2xl": "rounded-2xl: thẻ đăng nhập, mục sidebar", bubble: "Bong bóng tin", "bubble-tip": "Góc nhọn của bong bóng (phía người gửi)", composer: "Ô soạn tin" };

const REACT_DOC = {
  "Icon Button": "React: <IconButton label=\"Mở danh sách hội thoại\" tone=\"sheet\"><MenuIcon /></IconButton> (src/improved/components/ui.jsx).\nTone=Sheet → tone=\"sheet\" (mặc định, trên nền trắng) · Tone=Frame → tone=\"frame\" (trên sidebar xanh).\nState chỉ là trạng thái CSS (hover, focus-visible), không phải prop. Icon: đổi bằng component icon tương ứng trong icons.jsx.",
  "Button / Primary": "Markup trong Welcome.jsx: <button data-login-button className=\"flex h-11 w-full items-center justify-center gap-2.5 rounded-xl bg-button-primary-bg text-button text-button-primary-label hover:bg-button-primary-bg-hover active:bg-button-primary-bg-pressed\"><SignInIcon size={18} />Đăng nhập</button>",
  "Round Button": "Composer.jsx. Type=Send: size-10 rounded-full bg-composer-send-bg text-composer-send-icon hover:bg-composer-send-bg-hover. Type=Ghost: nút đính kèm và micro (size-10 rounded-full text-composer-icon hover:bg-composer-icon-bg-hover hover:text-composer-icon-hover).",
  "Scroll Button": "ChatPane.jsx › <ScrollButton label=\"Lên đầu hội thoại\" onClick={fn} disabled={atTop}><ChevronUp /></ScrollButton>. size-9 rounded-full border-scroll-button-border bg-scroll-button-bg shadow-float; ẩn khi disabled. Chỉ trên máy tính.",
  "Avatar": "React: <Avatar name=\"Nguyễn Minh Quân\" size={28} tone=\"frame\" /> (ui.jsx).\nTone=Red/Amber/Teal/Violet: KHÔNG truyền tone, code tự chọn theo chữ cái đầu tên.\nTone=Frame → tone=\"frame\" (trên sidebar xanh) · Tone=Selected → tone=\"selected\" · Size → size={…}.",
  "Bot Avatar": "React: <BotAvatar size={28} /> (ui.jsx). Nền bg-bot-avatar-bg, icon AssistantIcon màu text-bot-avatar-icon, cỡ icon = 76% avatar (dấu hiệu thương hiệu dạng khối).",
  "Conversation Item": "Sidebar.jsx (li.group/item > button[data-id] + PopupMenu ⋮). text-small; Default: text-sidebar-item-text hover:bg-sidebar-item-bg-hover; Selected (aria-current): bg-sidebar-item-bg-selected text-sidebar-item-text-selected; Unread: font-unread + chấm bg-sidebar-unread-dot; Favorite: <FavoriteIcon size={14} fill=\"currentColor\" />. Nút ⋮ hiện khi hover/focus-within (cảm ứng luôn hiện). Cảm ứng (pointer-coarse:): pointer-coarse:min-h-11 pointer-coarse:text-sidebar-touch (15/20), sao 16, nút ⋮ size-10 icon 20, pr-12; xem ngăn kéo ở 06 Pattern.",
  "Search Field": "Sidebar.jsx (label > input type=search). h-9 pointer-coarse:h-11 rounded-full border-search-border bg-search-bg px-4 text-small pointer-coarse:text-sidebar-touch; focus-within:border-search-border-focus focus-within:ring-1. Nút xóa chỉ hiện khi có chữ; Esc xóa.",
  "Menu Item": "PopupMenu.jsx: items=[{ key, label, Icon, onSelect, role?, checked? }]. Mục min-h-9 pointer-coarse:min-h-11 rounded-lg px-2.5 text-sm font-medium focus:bg-menu-item-bg-hover; icon size-4 text-menu-text-muted; Checked → role=\"menuitemradio\" aria-checked + CheckIcon.",
  "Menu / Filter": "<FilterMenu options={FILTER_OPTIONS} value={filter} onChange={setFilter} /> (FilterMenu.jsx, dựng trên PopupMenu). Popover .popup-menu: min-w-44 rounded-xl border-menu-border bg-menu-bg p-1 shadow-float.",
  "Menu / Conversation": "<PopupMenu label=\"Tùy chọn cho phiên …\" icon={<MoreIcon />} items={conversationActions(c, { selected, canDelete, onUpdate, onRename, onDelete })} />, dùng ở Sidebar.jsx (từng phiên) và ChatPane.jsx (header).",
  "Menu / Account": "Settings.jsx: nút avatar + tên mở bảng; fieldset Giao diện (radio accent-menu-accent) và nút Đăng xuất (onLogout → Root.jsx về màn đăng nhập).",
  "Filter Bar": "Sidebar.jsx: <p aria-live=\"polite\" className=\"text-small font-medium pointer-coarse:text-sidebar-touch text-sidebar-text-muted\">{nhãn}</p> + <FilterMenu … /> (nút size-9 icon 18; cảm ứng size-10 icon 20).",
  "Chat Header": "ChatPane.jsx (header absolute, pointer-events-none). Dải mờ: bg-linear-to-b from-chat-header-fade from-40% to-chat-header-fade/0. Nút: IconButton menu (điện thoại), IconButton Cuộc trò chuyện mới (điện thoại), PopupMenu ⋮ (actions của phiên đang mở). h1#chat-title là sr-only.",
  "Composer": "React: <Composer onSend={(text, quote) => …} quote={{ text, key }} onClearQuote={fn} placeholder=\"Hỏi GeoAgent\" offline={!online} /> (Composer.jsx). Khung min-h-14 rounded-composer border-composer-border bg-composer-bg pl-4 shadow-composer; ô nhập text-input tự giãn tối đa 8 dòng; nút gửi hiện khi có chữ. Reply: thẻ rounded-bubble bg-quote-bg py-2 pr-1.5 pl-3, vạch w-[3px] rounded-full bg-quote-bar, #composer-quote = ReplyIcon 14 + chữ text-small text-quote-text line-clamp-2 (quote.label ?? quote.text; label = toPreview(m.blocks) khi trả lời cả câu trả lời), nút ✕ size-8 (cảm ứng size-10) text-quote-icon (Esc cũng bỏ); không có dòng tiêu đề; ô nhập aria-describedby trỏ vào đoạn trích. Offline: dòng role=status text-chat-notice-text + icon text-chat-notice-icon.",
  "Message / User": "ChatPane.jsx. Bóng: rounded-bubble rounded-br-bubble-tip bg-message-user-bg px-4 py-2.5 text-bubble; tối đa 75% (máy tính), 85% (điện thoại). Dưới bóng: chỉ giờ text-message-user-meta (không avatar). m.quote: <blockquote> phía trên bóng, border-l-2 border-quote-bar bg-quote-bg + ReplyIcon 14, text-small text-quote-text line-clamp-2, hiện m.quote.label ?? m.quote.text (dàn ý hoặc đoạn bôi đen); m.status === \"failed\" thì thay bằng Status Message / Send failed.",
  "Message / Bot": "ChatPane.jsx + <MessageContent blocks={[{ type: \"h\" | \"p\" | \"ul\" | \"table\" | \"hr\", … }]} onOpenLink={…} />. Thẻ: rounded-bubble rounded-tl-bubble-tip border-message-bot-border bg-message-bot-bg shadow-bubble; dưới thẻ là <AnswerFooter />.",
  "Answer Footer": "AnswerFooter.jsx: <AnswerFooter blocks={m.blocks} title={topic} onReply={replyTo} />. Nút: Trả lời (ReplyIcon; onReply(toQuote(blocks)) gửi toàn văn, ô soạn tin hiện toPreview(blocks)), Sao chép, Tải bảng (khi có bảng). Chữ text-answer-meta; nút icon size-9 (cảm ứng size-11), icon size-5, aria-label + title.",
  "Status Message": "Send failed: ChatPane.jsx (text-message-user-error, nút Thử lại gọi onRetry). Login error: Welcome.jsx prop error (role=alert, text-login-card-error).",
  "Dialog": "ConversationDialogs.jsx: <DeleteDialog target={{ id, topic }} onConfirm={…} onDone={…} /> · <RenameDialog target={…} onSave={…} onDone={…} />. <dialog closedby=\"any\"> showModal; w-[min(24rem,calc(100vw-2rem))] rounded-2xl border-menu-border bg-menu-bg p-5 shadow-card.",
  "Empty State": "ChatPane.jsx khi conversation.messages.length === 0: h2 text-display + 3 nút gợi ý (SUGGESTIONS) gọi onSend(câu hỏi).",
  "Typing Indicator": "ChatPane.jsx (prop typing). 3 chấm size-1.5 bg-chat-typing-dot animate-blink lệch 200ms; role=status; motion-reduce:animate-none.",
  "Data Table": "MessageContent block: { type: \"table\", head: [\"Chỉ tiêu\", …], rows: [[…]] }. Đầu cột text-xs font-medium text-table-head-text border-b border-table-head-border; hàng text-sm border-b border-table-row-border; cột số căn phải tabular-nums."
};

// Xuất token theo đúng cấu trúc tokens/geoagent.tokens.json (chuẩn W3C DTCG) để chạy npm run tokens
async function exportTokens() {
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const all = await figma.variables.getLocalVariablesAsync();
  const byId = {}; for (const v of all) byId[v.id] = v;
  const prim = findCol(cols, "global"), sem = findCol(cols, "alias"), compCol = findCol(cols, "component"), size = cols.find((c) => c.name === "GeoAgent / Size");
  const hex = (c) => "#" + [c.r, c.g, c.b].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("");
  const r4 = (x) => Math.round(x * 10000) / 10000, r3 = (x) => Math.round(x * 1000) / 1000;
  const color = (c) => (c.a == null || c.a >= 0.9995 ? hex(c) : { colorSpace: "srgb", components: [r4(Math.round(c.r * 255) / 255), r4(Math.round(c.g * 255) / 255), r4(Math.round(c.b * 255) / 255)], alpha: r3(c.a), hex: hex(c) });
  const set = (obj, path, val) => { const k = path.split("/"); let o = obj; for (const p of k.slice(0, -1)) o = o[p] = o[p] || {}; o[k[k.length - 1]] = val; };
  const css = (v) => { const m = (v.codeSyntax.WEB || "").match(/var\((--[^)]+)\)/); return m ? m[1] : null; };
  const T = { $description: "GeoAgent design tokens (chuẩn W3C DTCG), 3 tầng: global (mã màu) → alias (vai trò, có bản sáng/tối ở $extensions.geoagent.dark) → component (bộ phận của component, trỏ về alias). Sửa file này hoặc xuất lại từ plugin Figma, rồi chạy `npm run tokens`.", global: {}, alias: {}, component: {}, radius: {}, typography: {}, fontWeight: {}, shadow: {} };
  for (const id of prim ? prim.variableIds : []) {
    const v = byId[id];
    set(T.global, v.name, { $type: "color", $value: color(Object.values(v.valuesByMode)[0]), $extensions: { geoagent: { css: css(v) || "--" + v.name.replace("/", "-"), figma: v.name } } });
  }
  for (const id of sem ? sem.variableIds : []) {
    const v = byId[id];
    if (v.resolvedType !== "COLOR") continue;
    const val = Object.values(v.valuesByMode)[0];
    const target = val && val.type === "VARIABLE_ALIAS" ? byId[val.id] : null;
    const tok = { $type: "color", $value: target ? "{global." + target.name.replace("/", ".") + "}" : color(val) };
    if (v.description) tok.$description = v.description;
    tok.$extensions = { geoagent: { css: css(v), figma: v.name } };
    // Bản tối: lấy từ mode Dark nếu có; gói Figma không cho thêm mode thì lấy từ bảng token của plugin
    const darkMode = sem.modes.find((m) => m.name === "Dark");
    const dv = darkMode ? v.valuesByMode[darkMode.modeId] : null;
    const darkName = dv && dv.type === "VARIABLE_ALIAS" && byId[dv.id] ? byId[dv.id].name : SEMANTIC_DARK[v.name];
    if (darkName) tok.$extensions.geoagent.dark = "{global." + darkName.replace("/", ".") + "}";
    set(T.alias, v.name, tok);
  }
  // Tầng 3 · Component: mỗi biến trỏ về một alias
  for (const id of compCol ? compCol.variableIds : []) {
    const v = byId[id];
    if (v.resolvedType !== "COLOR") continue;
    const val = Object.values(v.valuesByMode)[0];
    const target = val && val.type === "VARIABLE_ALIAS" ? byId[val.id] : null;
    if (!target) continue;
    const tok = { $type: "color", $value: "{alias." + target.name.replace("/", ".") + "}" };
    const desc = (v.description || "").split(" · trỏ về ")[0];
    if (desc) tok.$description = desc;
    tok.$extensions = { geoagent: { css: css(v) || "--" + v.name.replace("/", "-"), figma: v.name } };
    set(T.component, v.name, tok);
  }
  const radii = {};
  for (const id of size ? size.variableIds : []) { const v = byId[id]; if (v.name.indexOf("radius/") === 0) radii[v.name.split("/")[1]] = Object.values(v.valuesByMode)[0]; }
  for (const k of RADIUS_ORDER) if (radii[k] != null) T.radius[k] = { $type: "dimension", $value: radii[k] + "px", $description: RADIUS_DESC[k], $extensions: { geoagent: { tailwind: "rounded-" + k, figma: "radius/" + k } } };
  const WEIGHT = { Regular: 400, Medium: 500, "Semi Bold": 600, SemiBold: 600, Bold: 700 };
  const styles = await figma.getLocalTextStylesAsync();
  for (const [figmaName, key] of Object.entries(TEXT_KEY)) {
    const s = styles.find((x) => x.name === figmaName); if (!s) continue;
    const lh = s.lineHeight.unit === "PIXELS" ? s.lineHeight.value + "px" : s.lineHeight.unit === "PERCENT" ? r4(s.lineHeight.value / 100) : "normal";
    const value = { fontFamily: s.fontName.family, fontWeight: WEIGHT[s.fontName.style] || 400, fontSize: s.fontSize + "px", lineHeight: lh };
    if (s.letterSpacing && s.letterSpacing.value) value.letterSpacing = (s.letterSpacing.unit === "PERCENT" ? r4(s.letterSpacing.value / 100) + "em" : s.letterSpacing.value + "px");
    T.typography[key] = { $type: "typography", $value: value, $description: (s.description || "").split(" · Code:")[0], $extensions: { geoagent: { tailwind: "text-" + key, figma: figmaName, weightInTailwind: value.fontWeight !== 400 } } };
  }
  T.fontWeight.unread = { $type: "fontWeight", $value: 650, $description: "Tên hội thoại chưa đọc (Inter biến thiên; Figma dùng Semi Bold 600 vì không có 650)", $extensions: { geoagent: { tailwind: "font-unread", figma: "Label/List title unread" } } };
  const effects = await figma.getLocalEffectStylesAsync();
  for (const [figmaName, key] of Object.entries(EFFECT_CODE)) {
    const s = effects.find((x) => x.name === figmaName); if (!s) continue;
    T.shadow[key] = {
      $type: "shadow",
      $value: s.effects.filter((e) => e.type === "DROP_SHADOW").map((e) => ({ color: color(e.color), offsetX: e.offset.x + "px", offsetY: e.offset.y + "px", blur: e.radius + "px", spread: (e.spread || 0) + "px" })),
      $description: (s.description || "").split(" · Code:")[0],
      $extensions: { geoagent: { tailwind: "shadow-" + key, figma: figmaName } },
    };
  }
  return JSON.stringify(T, null, 2) + "\n";
}

// ---------- Token hai tầng: Primitive (mã màu) ← Semantic (vai trò, alias) ----------
// Đổi màu cho dự án khác: chỉ sửa giá trị trong "GeoAgent / Global". Alias và Component tự theo.
// Mã màu lấy đúng từ src/index.css và code component; không màu nào trên màn hình bị đổi.
// <token-data> SINH TỰ ĐỘNG bởi npm run tokens từ tokens/geoagent.tokens.json. Không sửa tay.
const TOKEN_DATA = {"primitives":[["base/white","#ffffff"],["blue/50","#eaf2fc"],["blue/100","#dce8f8"],["blue/200","#b8d1f2"],["blue/300","#7cc4ff"],["blue/350","#6aa9ff"],["blue/400","#4fa3ff"],["blue/500","#3d8fef"],["blue/600","#1c6ed6"],["blue/650","#1a5db5"],["blue/700","#0b4fa8"],["blue/800","#093f86"],["blue/850","#08397a"],["blue/900","#072f66"],["blue/920","#15315a"],["navy/900","#0b1f44"],["slate/25","#f7f9fc"],["slate/50","#f2f5f9"],["slate/100","#eef2f7"],["slate/200","#e6ebf2"],["slate/250","#e2e8f0"],["slate/300","#d5dce8"],["slate/350","#d0d9e6"],["slate/400","#c2ccda"],["slate/500","#8a95a8"],["slate/600","#7d889c"],["slate/700","#526079"],["night/50","#f2f6fc"],["night/300","#a9b6cc"],["night/500","#66758f"],["night/700","#2a3b5f"],["night/750","#22345a"],["night/800","#213560"],["night/850","#1a2d55"],["night/900","#13244a"],["night/950","#0a1630"],["gold/100","#fff3cc"],["gold/200","#f0d595"],["gold/400","#ffc20e"],["gold/500","#ffb020"],["gold/600","#e89b00"],["gold/800","#6e4a08"],["gold/900","#45361b"],["gold/950","#3d2a00"],["red/300","#ff6b6b"],["red/700","#c62828"],["green/300","#4cc38a"],["green/700","#17784a"],["teal/50","#e3eef0"],["teal/200","#aadbe3"],["teal/800","#1f5560"],["teal/900","#1d3a40"],["violet/50","#ece6f3"],["violet/200","#d2c4ec"],["violet/800","#4e3a6e"],["violet/900","#362b49"],["alpha/white-a15","#ffffff",0.15],["alpha/white-a16","#ffffff",0.16],["alpha/white-a35","#ffffff",0.35],["alpha/white-a50","#ffffff",0.5],["alpha/navy-a40","#0b1f44",0.4],["alpha/navy-a35","#0b1f44",0.35],["alpha/black-a55","#000000",0.55]],"semantic":[{"name":"brand/brand","light":"blue/700","dark":"blue/400","css":"--brand","desc":"Màu thương hiệu: nút chính, nút gửi, chấm danh sách"},{"name":"brand/brand-hover","light":"blue/800","dark":"blue/300","css":"--brand-hover","desc":"Nút chính khi rê chuột"},{"name":"brand/brand-pressed","light":"blue/900","dark":"blue/500","css":"--brand-pressed","desc":"Nút chính khi nhấn"},{"name":"brand/brand-soft","light":"blue/100","dark":"blue/920","css":"--brand-soft","desc":"Bong bóng tin của người dùng"},{"name":"brand/brand-mark","light":"blue/700","dark":"blue/700","css":"--brand-mark","desc":"Nền dấu hiệu thương hiệu (avatar GeoAgent): Xanh lam KH&CN, giống nhau ở cả hai giao diện"},{"name":"brand/mark-glyph","light":"base/white","dark":"base/white","css":"--brand-mark-glyph","desc":"Dấu hiệu trắng trên nền brand-mark (avatar GeoAgent): giống nhau ở cả hai giao diện"},{"name":"brand/gold","light":"gold/400","dark":"gold/400","css":"--gold","desc":"Vàng Thổ (điểm nhấn 10%): tab đang chọn, chấm chưa đọc"},{"name":"brand/gold-ink","light":"gold/950","dark":"gold/950","css":"--gold-ink","desc":"Chữ trên nền vàng"},{"name":"sidebar/frame","light":"blue/850","dark":"night/900","css":"--frame","desc":"Nền sidebar và màn đăng nhập (tối hơn màu logo để logo không lẫn)"},{"name":"sidebar/frame-hover","light":"blue/800","dark":"night/850","css":"--frame-hover","desc":"Mục sidebar khi rê chuột"},{"name":"sidebar/frame-active","light":"base/white","dark":"blue/920","css":"--frame-active","desc":"Mục sidebar đang chọn (viên trắng)"},{"name":"sidebar/frame-sunken","light":"blue/900","dark":"night/950","css":"--frame-sunken","desc":"Ô tìm kiếm trên nền xanh"},{"name":"sidebar/frame-edge","light":"blue/400","dark":"night/500","css":"--frame-edge","desc":"Viền ô tìm kiếm, viền nút mở sidebar"},{"name":"sidebar/on-frame","light":"base/white","dark":"night/50","css":"--on-frame","desc":"Chữ chính trên nền xanh"},{"name":"sidebar/on-frame-muted","light":"blue/200","dark":"night/300","css":"--on-frame-muted","desc":"Chữ phụ trên nền xanh"},{"name":"sidebar/on-frame-muted-strong","light":"blue/100","dark":"night/50","css":"--on-frame-muted-strong","desc":"Chữ phụ khi rê chuột"},{"name":"sidebar/on-frame-active-muted","light":"slate/700","dark":"night/300","css":"--on-frame-active-muted","desc":"Chữ phụ trong mục đang chọn"},{"name":"sidebar/divider","light":"alpha/white-a15","dark":"alpha/white-a15","css":"--divider","desc":"Đường kẻ trên nền xanh"},{"name":"sidebar/on-frame-active","light":"blue/700","dark":"blue/400","css":"--on-frame-active","desc":"Chữ trên viên sáng của mục đang chọn (tên, chữ cái avatar)"},{"name":"sidebar/scrollbar","light":"alpha/white-a50","dark":"alpha/white-a50","css":"--scrollbar-frame","desc":"Thanh cuộn trên sidebar xanh"},{"name":"surface/surface","light":"base/white","dark":"night/900","css":"--surface","desc":"Nền trắng: header, thẻ, ô soạn tin, bóng bot"},{"name":"surface/surface-2","light":"slate/50","dark":"night/850","css":"--surface-2","desc":"Nền nút trung tính khi rê chuột"},{"name":"surface/raised","light":"base/white","dark":"night/800","css":"--surface-raised","desc":"Nền nổi trên thẻ (nút nổi cạnh đoạn đang chọn): trắng khi sáng, sáng hơn thẻ khi tối"},{"name":"surface/card","light":"base/white","dark":"night/950","css":"--surface-card","desc":"Nền thẻ nổi trên ảnh nền (thẻ đăng nhập): trắng khi sáng, tối sâu hơn ảnh nền khi tối để thẻ tách khỏi nền"},{"name":"surface/canvas","light":"slate/25","dark":"night/950","css":"--canvas","desc":"Nền vùng hội thoại"},{"name":"surface/panel","light":"slate/100","dark":"night/850","css":"--panel","desc":"Nút tròn trong ô soạn tin khi rê chuột"},{"name":"surface/panel-hover","light":"slate/250","dark":"night/800","css":"--panel-hover","desc":"Panel khi rê chuột"},{"name":"surface/panel-active","light":"slate/350","dark":"night/700","css":"--panel-active","desc":"Panel khi nhấn"},{"name":"surface/scrim","light":"alpha/navy-a40","dark":"alpha/black-a55","css":"--scrim","desc":"Lớp phủ sau ngăn kéo trên điện thoại"},{"name":"surface/scrollbar","light":"alpha/navy-a35","dark":"alpha/white-a35","css":"--scrollbar","desc":"Thanh cuộn trên nền sáng/tối"},{"name":"text/ink","light":"navy/900","dark":"night/50","css":"--ink","desc":"Chữ chính"},{"name":"text/ink-2","light":"slate/700","dark":"night/300","css":"--ink-2","desc":"Chữ phụ, icon trung tính, giờ gửi"},{"name":"text/link","light":"blue/700","dark":"blue/300","css":"--link","desc":"Chữ link trong tin nhắn (luôn kèm gạch chân)"},{"name":"text/on-brand","light":"base/white","dark":"night/950","css":"--on-brand","desc":"Chữ và icon trên nền thương hiệu (nút chính, nút gửi)"},{"name":"text/danger","light":"red/700","dark":"red/300","css":"--danger","desc":"Chữ báo lỗi (gửi thất bại, đăng nhập thất bại, mất mạng)"},{"name":"border/line","light":"slate/300","dark":"night/700","css":"--line","desc":"Viền nhạt: nút cuộn, đầu bảng"},{"name":"border/rule","light":"slate/200","dark":"night/750","css":"--rule","desc":"Đường kẻ: header, hàng bảng, phân cách"},{"name":"border/line-strong","light":"slate/600","dark":"night/500","css":"--line-strong","desc":"Viền điều khiển (ô soạn tin, nút phụ, nút nổi): ≥3:1 trên nền trắng và nền vùng chat"},{"name":"border/bubble-edge","light":"slate/400","dark":"night/700","css":"--bubble-edge","desc":"Viền bóng tin của bot"},{"name":"state/focus","light":"blue/600","dark":"blue/300","css":"--focus","desc":"Viền focus bàn phím"},{"name":"state/offline","light":"slate/500","dark":"night/500","css":"--status-offline","desc":"Chấm trạng thái trên avatar"},{"name":"state/success","light":"green/700","dark":"green/300","css":"--status-success","desc":"Trạng thái thành công (chỉ dùng cho thông báo trong app)"},{"name":"state/info","light":"blue/600","dark":"blue/350","css":"--status-info","desc":"Trạng thái thông tin (chỉ dùng cho thông báo trong app)"},{"name":"state/warning","light":"gold/600","dark":"gold/500","css":"--status-warning","desc":"Trạng thái cảnh báo: dùng cho icon, nền, viền; không dùng làm màu chữ trên nền trắng (tương phản thấp)"},{"name":"avatar/blue-bg","light":"blue/50","dark":"blue/920","css":"--avatar-blue-bg","desc":"Avatar sắc 1 (nền)"},{"name":"avatar/blue-fg","light":"blue/800","dark":"blue/200","css":"--avatar-blue-fg","desc":"Avatar sắc 1 (chữ)"},{"name":"avatar/amber-bg","light":"gold/100","dark":"gold/900","css":"--avatar-amber-bg","desc":"Avatar sắc 2 (nền)"},{"name":"avatar/amber-fg","light":"gold/800","dark":"gold/200","css":"--avatar-amber-fg","desc":"Avatar sắc 2 (chữ)"},{"name":"avatar/teal-bg","light":"teal/50","dark":"teal/900","css":"--avatar-teal-bg","desc":"Avatar sắc 3 (nền)"},{"name":"avatar/teal-fg","light":"teal/800","dark":"teal/200","css":"--avatar-teal-fg","desc":"Avatar sắc 3 (chữ)"},{"name":"avatar/violet-bg","light":"violet/50","dark":"violet/900","css":"--avatar-violet-bg","desc":"Avatar sắc 4 (nền)"},{"name":"avatar/violet-fg","light":"violet/800","dark":"violet/200","css":"--avatar-violet-fg","desc":"Avatar sắc 4 (chữ)"},{"name":"avatar/selected-bg","light":"blue/100","dark":"night/950","css":"--avatar-selected-bg","desc":"Avatar trong mục sidebar đang chọn"},{"name":"avatar/frame-bg","light":"alpha/white-a16","dark":"alpha/white-a16","css":"--avatar-frame-bg","desc":"Avatar trên sidebar xanh: trắng 16%"}],"component":[{"name":"focus/ring","alias":"state/focus","css":"--focus-ring","desc":"Viền focus bàn phím trên nền sáng"},{"name":"app/bg","alias":"surface/surface","css":"--app-bg","desc":"Nền ứng dụng"},{"name":"app/text","alias":"text/ink","css":"--app-text","desc":"Chữ mặc định của ứng dụng"},{"name":"sidebar/bg","alias":"sidebar/frame","css":"--sidebar-bg","desc":"Nền sidebar"},{"name":"sidebar/text","alias":"sidebar/on-frame","css":"--sidebar-text","desc":"Chữ chính trên sidebar"},{"name":"sidebar/text-muted","alias":"sidebar/on-frame-muted","css":"--sidebar-text-muted","desc":"Chữ phụ trên sidebar"},{"name":"sidebar/icon","alias":"sidebar/on-frame-muted","css":"--sidebar-icon","desc":"Icon trên sidebar"},{"name":"sidebar/item-bg-hover","alias":"sidebar/frame-hover","css":"--sidebar-item-bg-hover","desc":"Nền mục khi rê chuột"},{"name":"sidebar/item-bg-selected","alias":"sidebar/frame-active","css":"--sidebar-item-bg-selected","desc":"Nền mục đang chọn"},{"name":"sidebar/item-text","alias":"sidebar/on-frame","css":"--sidebar-item-text","desc":"Chữ tên phiên chat (đã đọc); sáng hơn nhãn bộ lọc"},{"name":"sidebar/item-text-selected","alias":"sidebar/on-frame-active","css":"--sidebar-item-text-selected","desc":"Chữ mục đang chọn"},{"name":"sidebar/divider","alias":"sidebar/divider","css":"--sidebar-divider","desc":"Đường kẻ trên sidebar"},{"name":"sidebar/focus-ring","alias":"sidebar/on-frame","css":"--sidebar-focus-ring","desc":"Viền focus trên sidebar"},{"name":"sidebar/unread-dot","alias":"brand/gold","css":"--sidebar-unread-dot","desc":"Chấm chưa đọc"},{"name":"sidebar/item-action-icon","alias":"sidebar/on-frame-muted","css":"--sidebar-item-action-icon","desc":"Icon nút tùy chọn (⋮) của phiên chat"},{"name":"sidebar/item-action-icon-selected","alias":"sidebar/on-frame-active-muted","css":"--sidebar-item-action-icon-selected","desc":"Icon nút tùy chọn trên phiên đang chọn"},{"name":"sidebar/item-action-bg-hover-selected","alias":"avatar/selected-bg","css":"--sidebar-item-action-bg-hover-selected","desc":"Nền nút tùy chọn khi rê chuột, trên phiên đang chọn"},{"name":"sidebar-expand/bg","alias":"sidebar/frame","css":"--sidebar-expand-bg","desc":"Nút mở danh sách nổi ở góc trái khi sidebar đã thu gọn (cùng màu sidebar)"},{"name":"sidebar-expand/bg-hover","alias":"sidebar/frame-hover","css":"--sidebar-expand-bg-hover","desc":"Nền nút mở khi rê chuột"},{"name":"sidebar-expand/border","alias":"sidebar/frame-edge","css":"--sidebar-expand-border","desc":"Viền nút mở: tách nút khỏi nền vùng hội thoại ở giao diện tối (3,85:1)"},{"name":"sidebar-expand/icon","alias":"sidebar/on-frame","css":"--sidebar-expand-icon","desc":"Icon nút mở"},{"name":"sidebar-expand/focus-ring","alias":"state/focus","css":"--sidebar-expand-focus-ring","desc":"Viền focus nút mở (nằm trên nền vùng hội thoại)"},{"name":"search/bg","alias":"sidebar/frame-sunken","css":"--search-bg","desc":"Nền ô tìm kiếm"},{"name":"search/border","alias":"sidebar/frame-edge","css":"--search-border","desc":"Viền ô tìm kiếm"},{"name":"search/border-focus","alias":"sidebar/on-frame","css":"--search-border-focus","desc":"Viền khi đang gõ"},{"name":"search/text","alias":"sidebar/on-frame","css":"--search-text","desc":"Chữ đang gõ"},{"name":"search/placeholder","alias":"sidebar/on-frame-muted","css":"--search-placeholder","desc":"Chữ gợi ý"},{"name":"chat/bg","alias":"surface/canvas","css":"--chat-bg","desc":"Nền vùng hội thoại và header kính mờ"},{"name":"chat/typing-dot","alias":"text/ink-2","css":"--chat-typing-dot","desc":"Chấm “đang trả lời”"},{"name":"chat/header-fade","alias":"surface/canvas","css":"--chat-header-fade","desc":"Dải mờ dần phía trên: tin nhắn cuộn lên nhạt dần rồi biến mất"},{"name":"chat/notice-text","alias":"text/ink-2","css":"--chat-notice-text","desc":"Dòng báo mất kết nối phía trên ô soạn tin"},{"name":"chat/notice-icon","alias":"text/danger","css":"--chat-notice-icon","desc":"Icon cảnh báo của dòng báo mất kết nối"},{"name":"chat/welcome-title","alias":"text/ink","css":"--chat-welcome-title","desc":"Lời chào ở màn chat mới (chưa có tin nhắn)"},{"name":"chat/welcome-text","alias":"text/ink-2","css":"--chat-welcome-text","desc":"Dòng phụ dưới lời chào ở màn chat mới"},{"name":"tooltip/bg","alias":"text/ink","css":"--tooltip-bg","desc":"Nền bong bóng gợi ý khi rê chuột/focus vào nút icon (đảo màu so với nền)"},{"name":"tooltip/text","alias":"surface/canvas","css":"--tooltip-text","desc":"Chữ trong bong bóng gợi ý"},{"name":"message-user/bg","alias":"brand/brand-soft","css":"--message-user-bg","desc":"Bong bóng tin người dùng"},{"name":"message-user/meta","alias":"text/ink-2","css":"--message-user-meta","desc":"Giờ gửi"},{"name":"message-user/error","alias":"text/danger","css":"--message-user-error","desc":"Tin chưa gửi được"},{"name":"message-bot/bg","alias":"surface/surface","css":"--message-bot-bg","desc":"Thẻ tin của bot"},{"name":"message-bot/border","alias":"border/bubble-edge","css":"--message-bot-border","desc":"Viền thẻ tin bot"},{"name":"message-bot/sender","alias":"text/ink","css":"--message-bot-sender","desc":"Tên người gửi"},{"name":"message-bot/meta","alias":"text/ink-2","css":"--message-bot-meta","desc":"Giờ gửi"},{"name":"content/text","alias":"text/ink","css":"--content-text","desc":"Chữ câu trả lời"},{"name":"content/strong","alias":"text/ink","css":"--content-strong","desc":"Chữ đậm"},{"name":"content/link","alias":"text/link","css":"--content-link","desc":"Link (luôn gạch chân)"},{"name":"content/bullet","alias":"brand/brand","css":"--content-bullet","desc":"Chấm đầu dòng"},{"name":"content/divider","alias":"border/rule","css":"--content-divider","desc":"Đường phân cách giữa các mục"},{"name":"table/head-text","alias":"text/ink-2","css":"--table-head-text","desc":"Đầu cột"},{"name":"table/head-border","alias":"border/line","css":"--table-head-border","desc":"Kẻ dưới đầu cột"},{"name":"table/row-border","alias":"border/rule","css":"--table-row-border","desc":"Kẻ giữa các hàng"},{"name":"table/cell-text","alias":"text/ink","css":"--table-cell-text","desc":"Ô dữ liệu"},{"name":"composer/bg","alias":"surface/surface","css":"--composer-bg","desc":"Nền ô soạn tin"},{"name":"composer/border","alias":"border/line-strong","css":"--composer-border","desc":"Viền ô soạn tin"},{"name":"composer/placeholder","alias":"text/ink-2","css":"--composer-placeholder","desc":"Chữ gợi ý"},{"name":"composer/icon","alias":"text/ink-2","css":"--composer-icon","desc":"Icon đính kèm, micro"},{"name":"composer/icon-hover","alias":"text/ink","css":"--composer-icon-hover","desc":"Icon khi rê chuột"},{"name":"composer/icon-bg-hover","alias":"surface/panel","css":"--composer-icon-bg-hover","desc":"Nền nút tròn khi rê chuột"},{"name":"composer/fade","alias":"surface/canvas","css":"--composer-fade","desc":"Dải mờ phía sau ô soạn tin"},{"name":"composer/send-bg","alias":"brand/brand","css":"--composer-send-bg","desc":"Nút gửi"},{"name":"composer/send-bg-hover","alias":"brand/brand-hover","css":"--composer-send-bg-hover","desc":"Nút gửi khi rê chuột"},{"name":"composer/send-icon","alias":"text/on-brand","css":"--composer-send-icon","desc":"Icon nút gửi"},{"name":"button-primary/bg","alias":"brand/brand","css":"--button-primary-bg","desc":"Nút chính"},{"name":"button-primary/bg-hover","alias":"brand/brand-hover","css":"--button-primary-bg-hover","desc":"Khi rê chuột"},{"name":"button-primary/bg-pressed","alias":"brand/brand-pressed","css":"--button-primary-bg-pressed","desc":"Khi nhấn"},{"name":"button-primary/label","alias":"text/on-brand","css":"--button-primary-label","desc":"Chữ và icon"},{"name":"button-secondary/border","alias":"border/line-strong","css":"--button-secondary-border","desc":"Viền nút phụ"},{"name":"button-secondary/text","alias":"text/ink","css":"--button-secondary-text","desc":"Chữ nút phụ"},{"name":"button-secondary/bg-hover","alias":"surface/surface-2","css":"--button-secondary-bg-hover","desc":"Nền khi rê chuột"},{"name":"icon-button/icon","alias":"text/ink-2","css":"--icon-button-icon","desc":"Icon"},{"name":"icon-button/icon-hover","alias":"text/ink","css":"--icon-button-icon-hover","desc":"Icon khi rê chuột"},{"name":"icon-button/bg-hover","alias":"surface/surface-2","css":"--icon-button-bg-hover","desc":"Nền khi rê chuột"},{"name":"scroll-button/bg","alias":"surface/surface","css":"--scroll-button-bg","desc":"Nền nút cuộn"},{"name":"scroll-button/border","alias":"border/line-strong","css":"--scroll-button-border","desc":"Viền nút cuộn: đủ 3:1 để thấy mép nút nổi trên nội dung"},{"name":"scroll-button/icon","alias":"text/ink-2","css":"--scroll-button-icon","desc":"Icon"},{"name":"scroll-button/icon-hover","alias":"text/ink","css":"--scroll-button-icon-hover","desc":"Icon khi rê chuột"},{"name":"menu/bg","alias":"surface/raised","css":"--menu-bg","desc":"Nền bảng Cài đặt và menu bật lên: sáng hơn sidebar ở giao diện tối để không lẫn"},{"name":"menu/border","alias":"border/line","css":"--menu-border","desc":"Viền"},{"name":"menu/text","alias":"text/ink","css":"--menu-text","desc":"Chữ"},{"name":"menu/text-muted","alias":"text/ink-2","css":"--menu-text-muted","desc":"Chữ phụ, tiêu đề nhóm"},{"name":"menu/item-bg-hover","alias":"surface/surface-2","css":"--menu-item-bg-hover","desc":"Mục khi rê chuột"},{"name":"menu/accent","alias":"brand/brand","css":"--menu-accent","desc":"Ô chọn (radio)"},{"name":"dialog/bg","alias":"surface/surface","css":"--dialog-bg","desc":"Nền hộp thoại (đổi tên, xóa) và ô nhập trong hộp thoại; nằm trên lớp phủ nên giữ nền thẻ"},{"name":"login-card/bg","alias":"surface/card","css":"--login-card-bg","desc":"Thẻ đăng nhập (tối hơn ảnh nền ở giao diện tối)"},{"name":"login-card/text","alias":"text/ink","css":"--login-card-text","desc":"Chữ"},{"name":"login-card/text-muted","alias":"text/ink-2","css":"--login-card-text-muted","desc":"Chữ phụ"},{"name":"login-card/divider","alias":"border/rule","css":"--login-card-divider","desc":"Đường kẻ chân thẻ"},{"name":"login-card/error","alias":"text/danger","css":"--login-card-error","desc":"Thông báo đăng nhập thất bại"},{"name":"avatar/status","alias":"state/offline","css":"--avatar-status","desc":"Chấm trạng thái"},{"name":"avatar/status-ring","alias":"surface/surface","css":"--avatar-status-ring","desc":"Viền quanh chấm trạng thái"},{"name":"bot-avatar/bg","alias":"brand/brand-mark","css":"--bot-avatar-bg","desc":"Nền avatar trợ lý"},{"name":"bot-avatar/icon","alias":"brand/mark-glyph","css":"--bot-avatar-icon","desc":"Icon trợ lý (trắng, như nhau ở hai giao diện)"},{"name":"web-pane/bg","alias":"surface/surface","css":"--web-pane-bg","desc":"Khung web (máy tính)"},{"name":"web-pane/frame-bg","alias":"surface/surface-2","css":"--web-pane-frame-bg","desc":"Nền vùng trang nhúng"},{"name":"web-pane/border","alias":"border/rule","css":"--web-pane-border","desc":"Đường kẻ ngăn"},{"name":"web-pane/text","alias":"text/ink","css":"--web-pane-text","desc":"Chữ"},{"name":"web-pane/text-muted","alias":"text/ink-2","css":"--web-pane-text-muted","desc":"Chữ phụ"},{"name":"web-pane/card-bg","alias":"surface/surface","css":"--web-pane-card-bg","desc":"Thẻ tóm tắt"},{"name":"web-pane/card-border","alias":"border/line","css":"--web-pane-card-border","desc":"Viền thẻ tóm tắt"},{"name":"overlay/scrim","alias":"surface/scrim","css":"--overlay-scrim","desc":"Lớp phủ sau ngăn kéo"},{"name":"answer/meta","alias":"text/ink-2","css":"--answer-meta","desc":"Chân câu trả lời: lưu ý kiểm tra"},{"name":"answer/error","alias":"text/danger","css":"--answer-error","desc":"Chân câu trả lời: báo thao tác không thành công (sao chép lỗi)"},{"name":"reply-action/bg","alias":"surface/raised","css":"--reply-action-bg","desc":"Nút Hỏi GeoAgent cạnh đoạn đang chọn"},{"name":"reply-action/bg-hover","alias":"surface/panel-active","css":"--reply-action-bg-hover","desc":"Nền khi rê chuột"},{"name":"reply-action/border","alias":"border/line-strong","css":"--reply-action-border","desc":"Viền (đủ 3:1 để tách khỏi chữ phía sau ở cả hai giao diện)"},{"name":"reply-action/text","alias":"text/ink","css":"--reply-action-text","desc":"Chữ"},{"name":"reply-action/icon","alias":"text/ink-2","css":"--reply-action-icon","desc":"Icon"},{"name":"quote/bar","alias":"text/link","css":"--quote-bar","desc":"Vạch trái của đoạn trích (xanh, sáng hơn ở giao diện tối để đạt 3:1)"},{"name":"quote/bg","alias":"surface/surface-2","css":"--quote-bg","desc":"Nền đoạn trích trong ô soạn tin"},{"name":"quote/text","alias":"text/ink-2","css":"--quote-text","desc":"Chữ đoạn trích"},{"name":"quote/icon","alias":"text/ink-2","css":"--quote-icon","desc":"Icon trả lời / nút bỏ trích dẫn"},{"name":"quote/close-bg-hover","alias":"surface/panel-hover","css":"--quote-close-bg-hover","desc":"Nền nút bỏ trích dẫn khi rê chuột"},{"name":"attachment/bg","alias":"surface/surface-2","css":"--attachment-bg","desc":"Nền thẻ tệp/ảnh đính kèm (ô soạn tin và tin đã gửi)"},{"name":"attachment/border","alias":"border/line","css":"--attachment-border","desc":"Viền thẻ tệp/ảnh đính kèm"},{"name":"attachment/text","alias":"text/ink","css":"--attachment-text","desc":"Tên tệp đính kèm"},{"name":"attachment/meta","alias":"text/ink-2","css":"--attachment-meta","desc":"Loại/dung lượng tệp và icon tệp"},{"name":"attachment/remove-bg-hover","alias":"surface/panel-hover","css":"--attachment-remove-bg-hover","desc":"Nền nút bỏ tệp khi rê chuột"},{"name":"reply-swipe/bg","alias":"brand/brand-soft","css":"--reply-swipe-bg","desc":"Vòng tròn icon hiện ra khi vuốt tin để trả lời (xanh nhạt như bong bóng người dùng)"},{"name":"reply-swipe/icon","alias":"text/ink-2","css":"--reply-swipe-icon","desc":"Icon trả lời khi vuốt"}],"radius":[["lg",8,"rounded-lg: nút icon, chọn ngôn ngữ"],["xl",12,"rounded-xl: nút chính"],["2xl",16,"rounded-2xl: thẻ đăng nhập, mục sidebar"],["bubble",20,"Bong bóng tin"],["bubble-tip",6,"Góc nhọn của bong bóng (phía người gửi)"],["composer",28,"Ô soạn tin"]],"typography":[["Display/Welcome title","Inter",600,22,1.25,null,"Tiêu đề thẻ đăng nhập"],["Heading/Brand","Plus Jakarta Sans",600,16,"20px","-0.01em","Tên sản phẩm trên sidebar (kèm font-heading)"],["Heading/Chat title","Inter",600,16,1.25,null,"Tên hội thoại trên header"],["Heading/Message heading","Inter",600,15,1.375,null,"Tiêu đề trong câu trả lời"],["Body/Message","Inter",400,15,1.6,null,"Nội dung câu trả lời của bot"],["Body/Bubble","Inter",400,15,1.5,null,"Bong bóng tin của người dùng"],["Body/Input","Inter",400,15,1.45,null,"Ô soạn tin"],["Label/Button","Inter",600,15,"20px",null,"Chữ nút chính"],["Body/Small","Inter",400,13,"18px",null,"Xem trước tin, tab lọc, chân thẻ đăng nhập, tên người gửi"],["Body/Sidebar touch","Inter",400,15,"20px",null,"Chữ trong sidebar trên màn hình cảm ứng (thay text-small khi pointer-coarse)"]],"shadow":[["Shadow/Composer",[["#0b1f44",0.08,0,4,16,0]],"Ô soạn tin"],["Shadow/Bot bubble",[["#0b1f44",0.05,0,1,2,0],["#0b1f44",0.05,0,6,16,0]],"Bóng tin của bot"],["Shadow/Floating button",[["#0b1f44",0.08,0,2,8,0]],"Nút cuộn lên/xuống"],["Shadow/Login card",[["#061634",0.35,0,24,60,0]],"Thẻ đăng nhập trên nền xanh"],["Shadow/Drawer",[["#0b1f44",0.18,8,0,32,0]],"Ngăn kéo danh sách trên điện thoại"]]};
// </token-data>
// Bảng token sinh từ tokens/geoagent.tokens.json (npm run tokens). Bản tối: SEMANTIC_DARK.
const PRIMITIVES = TOKEN_DATA.primitives; // [tên, hex, alpha?]
const SEMANTIC_TO_PRIMITIVE = Object.fromEntries(TOKEN_DATA.semantic.map((s) => [s.name, s.light]));
const SEMANTIC_DARK = Object.fromEntries(TOKEN_DATA.semantic.map((s) => [s.name, s.dark]));
const SEMANTIC_INFO = Object.fromEntries(TOKEN_DATA.semantic.map((s) => [s.name, s]));
const rgbOf = (hex, a) => { const h = hex.replace("#", ""); return { r: parseInt(h.slice(0, 2), 16) / 255, g: parseInt(h.slice(2, 4), 16) / 255, b: parseInt(h.slice(4, 6), 16) / 255, a: a == null ? 1 : a }; };
const hexStr = (c) => "#" + [c.r, c.g, c.b].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
// Giá trị cuối cùng của một biến màu, đi theo chuỗi alias
async function resolveColor(v) {
  let val = Object.values(v.valuesByMode)[0], guard = 0;
  while (val && val.type === "VARIABLE_ALIAS" && guard++ < 10) {
    const next = await figma.variables.getVariableByIdAsync(val.id);
    val = next ? Object.values(next.valuesByMode)[0] : null;
  }
  return val;
}

// Màu (rgb 0–1) của một alias ở giao diện sáng hoặc tối, đọc từ bảng token. Dùng cho gradient (không gắn biến được).
const aliasRgb = (alias, scheme = "light") => {
  const info = SEMANTIC_INFO[alias];
  const row = info && PRIMITIVES.find((p) => p[0] === info[scheme]);
  return row ? rgbOf(row[1]) : { r: 0, g: 0, b: 0, a: 1 };
};
// Trạng thái mode Dark, dùng cho mẫu ghép, tự kiểm tra và xuất file
const DARK_STATUS = { collection: null, modeId: null, error: null };

// 3 tầng biến màu. Tìm bộ biến theo tên mới hoặc tên cũ, rồi đổi sang tên mới (giữ nguyên ID nên không đứt liên kết).
const COL = {
  global: { name: "GeoAgent / Global", old: ["GeoAgent / Primitives"] },
  alias: { name: "GeoAgent / Alias", old: ["GeoAgent / Semantic", "GeoAgent / Color"] },
  component: { name: "GeoAgent / Component", old: [] },
};
const findCol = (cols, tier, rename = false) => {
  const c = cols.find((x) => x.name === COL[tier].name || COL[tier].old.indexOf(x.name) >= 0);
  if (c && rename && c.name !== COL[tier].name) c.name = COL[tier].name;
  return c || null;
};

async function prepareTokens(V, vars) {
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const sem = findCol(cols, "alias", true);
  if (sem.modes[0].name !== "Light") sem.renameMode(sem.modes[0].modeId, "Light");
  let prim = findCol(cols, "global", true);
  if (!prim) { prim = figma.variables.createVariableCollection(COL.global.name); prim.renameMode(prim.modes[0].modeId, "Value"); log.push("+ bộ Global"); }
  const pm = prim.modes[0].modeId;
  const P = {};
  for (const v of vars) if (v.variableCollectionId === prim.id) P[v.name] = v;
  for (const [name, hex, a] of PRIMITIVES) {
    let v = P[name];
    if (!v) { v = figma.variables.createVariable(name, prim, "COLOR"); P[name] = v; vars.push(v); }
    v.setValueForMode(pm, rgbOf(hex, a));
    v.scopes = []; // ẩn khỏi bộ chọn màu: component chỉ gắn vào tầng Semantic
    v.description = "Tầng 1 (primitive): chỉ sửa ở đây khi đổi màu cho dự án khác." + (/^(night|ember)\//.test(name) ? " Dùng cho giao diện tối." : "");
    v.setVariableCodeSyntax("WEB", "var(--" + name.replace("/", "-") + ")");
  }
  // Primitive đã bỏ khỏi file token (vd. night/*, ember/* sau khi đổi bảng màu tối): xóa khỏi Figma.
  // Không node nào gắn thẳng vào primitive (tự kiểm tra có mục này), và alias được trỏ lại ngay sau đó trong tiers().
  {
    const keepPrim = new Set(PRIMITIVES.map(([name]) => name));
    const stalePrim = Object.keys(P).filter((n) => !keepPrim.has(n));
    // Bỏ khỏi danh sách trước khi xóa: đọc tên của biến đã xóa sẽ lỗi
    const staleIds = new Set(stalePrim.map((n) => P[n].id));
    for (let i = vars.length - 1; i >= 0; i--) if (staleIds.has(vars[i].id)) vars.splice(i, 1);
    for (const n of stalePrim) { if (V[n] === P[n]) delete V[n]; P[n].remove(); delete P[n]; }
    if (stalePrim.length) log.push("- " + stalePrim.length + " màu gốc cũ (" + stalePrim.join(", ") + ")");
  }
  // Mode Dark. Gói Figma giới hạn số mode mỗi bộ biến: không thêm được thì bản tối chỉ có trong code và file xuất.
  let dark = sem.modes.find((m) => m.name === "Dark");
  if (!dark) {
    try { sem.addMode("Dark"); dark = sem.modes.find((m) => m.name === "Dark"); log.push("+ mode Dark"); }
    catch (e) { DARK_STATUS.error = e && e.message ? e.message : String(e); }
  }
  DARK_STATUS.collection = sem;
  DARK_STATUS.modeId = dark ? dark.modeId : null;
  // Màu vai trò mới trong file token (vd. sidebar/on-frame-active, thanh cuộn): tạo và trỏ thẳng về màu gốc
  const sm = sem.modes[0].modeId;
  for (const info of TOKEN_DATA.semantic) {
    if (V[info.name]) continue;
    const v = figma.variables.createVariable(info.name, sem, "COLOR");
    v.scopes = /on-frame-active$|(^text\/)|-fg$|ink/.test(info.name) ? ["TEXT_FILL"] : ["FRAME_FILL", "SHAPE_FILL"];
    v.description = info.desc;
    v.setVariableCodeSyntax("WEB", "var(" + info.css + ")");
    v.setValueForMode(sm, { type: "VARIABLE_ALIAS", id: P[info.light].id });
    V[info.name] = v; vars.push(v);
    log.push("+ biến " + info.name);
  }
  // Tầng 3 · Component: bộ biến riêng, mỗi biến trỏ về một alias (sáng/tối theo mode của bộ Alias).
  // Tên có thể trùng alias (vd. sidebar/divider) nên giữ trong COMP_VARS, không ghi vào V.
  let comp = findCol(cols, "component", true);
  if (!comp) { comp = figma.variables.createVariableCollection(COL.component.name); comp.renameMode(comp.modes[0].modeId, "Value"); log.push("+ bộ Component"); }
  const cm = comp.modes[0].modeId;
  for (const v of vars) if (v.variableCollectionId === comp.id) COMP_VARS[v.name] = v;
  let made = 0;
  for (const info of TOKEN_DATA.component || []) {
    const target = V[info.alias];
    if (!target) continue;
    let v = COMP_VARS[info.name];
    if (!v) { v = figma.variables.createVariable(info.name, comp, "COLOR"); COMP_VARS[info.name] = v; vars.push(v); made++; }
    const part = info.name.split("/")[1];
    v.scopes = /(^|-)bg(-|$)|tile$|scrim|fade|dot|indicator/.test(part) ? ["FRAME_FILL", "SHAPE_FILL"]
      : /(border|divider|ring)/.test(part) ? ["STROKE_COLOR"]
      : ["TEXT_FILL", "SHAPE_FILL"];
    v.description = info.desc + " · trỏ về " + info.alias;
    v.setVariableCodeSyntax("WEB", "var(" + info.css + ")");
    v.setValueForMode(cm, { type: "VARIABLE_ALIAS", id: target.id });
  }
  if (made) log.push("+ " + made + " biến Component");
  // Biến Component đã bỏ khỏi file token (vd. tab/*, composer/icon*, select/bg-hover, chat/header-border): xóa khỏi Figma
  const keep = new Set((TOKEN_DATA.component || []).map((c) => c.name));
  const stale = Object.keys(COMP_VARS).filter((n) => !keep.has(n));
  for (const n of stale) { COMP_VARS[n].remove(); delete COMP_VARS[n]; }
  if (stale.length) log.push("- " + stale.length + " biến Component cũ (" + stale.join(", ") + ")");
}
const COMP_VARS = {};

async function tiers(root, V, vars, paint, T) {
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const sem = findCol(cols, "alias", true);
  const prim = findCol(cols, "global", true); // đã tạo trong prepareTokens
  const pm = prim.modes[0].modeId;
  const P = {};
  for (const v of vars) if (v.variableCollectionId === prim.id) P[v.name] = v; // đã tạo/cập nhật trong prepareTokens
  // Semantic → alias. Kiểm tra trước: giá trị cũ phải trùng mã màu primitive, để màu trên màn hình không đổi.
  const sm = sem.modes[0].modeId;
  const mismatch = [];
  for (const [sName, pName] of Object.entries(SEMANTIC_TO_PRIMITIVE)) {
    const s = V[sName], p = P[pName];
    if (!s) { mismatch.push(sName + " (không có)"); continue; }
    const cur = s.valuesByMode[sm];
    if (cur && cur.type !== "VARIABLE_ALIAS") {
      const target = Object.values(p.valuesByMode)[0];
      const d = Math.max(Math.abs(cur.r - target.r), Math.abs(cur.g - target.g), Math.abs(cur.b - target.b), Math.abs((cur.a == null ? 1 : cur.a) - (target.a == null ? 1 : target.a)));
      if (d > 0.6 / 255) { mismatch.push(sName + " " + hexStr(cur) + " ≠ " + pName + " " + hexStr(target)); continue; }
    }
    s.setValueForMode(sm, { type: "VARIABLE_ALIAS", id: p.id });
  }
  if (mismatch.length) throw new Error("Không đổi sang alias vì lệch màu: " + mismatch.join("; "));
  log.push("~ " + Object.keys(SEMANTIC_TO_PRIMITIVE).length + " biến semantic → alias của " + PRIMITIVES.length + " primitive");
  // Bản tối: mỗi biến vai trò trỏ về màu gốc của giao diện tối
  if (DARK_STATUS.modeId) {
    let n = 0;
    for (const [sName, pName] of Object.entries(SEMANTIC_DARK)) {
      const s = V[sName], p = P[pName];
      if (s && p) { s.setValueForMode(DARK_STATUS.modeId, { type: "VARIABLE_ALIAS", id: p.id }); n++; }
    }
    log.push("~ mode Dark: " + n + " biến");
  }

  // Bảng primitive trên trang (mục 01, đầu tiên): mỗi ô ghi biến semantic nào đang dùng nó
  const colorSec = root.findChild((n) => n.name === "01 Color");
  if (!colorSec) return;
  const old = colorSec.findChild((n) => n.name === "Group primitives"); if (old) old.remove();
  const usedBy = {};
  for (const [s, p] of Object.entries(SEMANTIC_TO_PRIMITIVE)) (usedBy[p] = usedBy[p] || []).push(s.split("/")[1]);
  const AL = (dir, o) => { const f = figma.createFrame(); f.layoutMode = dir; f.primaryAxisSizingMode = "AUTO"; f.counterAxisSizingMode = "AUTO"; f.fills = []; for (const k of Object.keys(o || {})) f[k] = o[k]; return f; };
  const grp = AL("VERTICAL", { name: "Group primitives", itemSpacing: 16 });
  colorSec.insertChild(1, grp); grp.layoutSizingHorizontal = "FILL";
  grp.appendChild(T("Tầng 1 · Global (mã màu gốc)", 16, 24, "Semi Bold"));
  const note = T("Chỉ tầng này chứa mã màu. Tầng 2 · Alias trỏ về đây và có bản Light/Dark; tầng 3 · Component (bộ biến GeoAgent / Component) trỏ về Alias, và code component dùng tầng 3. Làm dự án khác: nhân bản file, sửa mã màu ở tầng 1 (ví dụ blue/700 là màu thương hiệu), mọi màn hình tự đổi theo. Global bị ẩn khỏi bộ chọn màu để không gắn nhầm.", 14, 22, "Regular", "text/ink-2");
  grp.appendChild(note); note.textAutoResize = "HEIGHT"; note.resize(880, note.height);
  const families = [];
  for (const [name] of PRIMITIVES) { const f = name.split("/")[0]; if (families.indexOf(f) < 0) families.push(f); }
  for (const fam of families) {
    const row = AL("HORIZONTAL", { name: "Family " + fam, itemSpacing: 8, counterAxisSpacing: 8, layoutWrap: "WRAP" });
    grp.appendChild(row); row.layoutSizingHorizontal = "FILL";
    for (const [name, hex, a] of PRIMITIVES.filter((x) => x[0].split("/")[0] === fam)) {
      const card = AL("VERTICAL", { name, itemSpacing: 0 }); card.fills = [paint("surface/surface")]; card.cornerRadius = 10; card.clipsContent = true;
      card.strokes = [paint("border/rule")]; card.strokeWeight = 1;
      row.appendChild(card); card.counterAxisSizingMode = "FIXED"; card.resize(148, card.height);
      const sw = figma.createRectangle(); sw.name = "Swatch"; sw.resize(148, 48);
      const bound = figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r: 0, g: 0, b: 0 } }, "color", P[name]);
      sw.fills = a != null && a < 1 ? [paint(name.indexOf("950") > 0 ? "surface/surface" : "sidebar/frame"), bound] : [bound];
      card.appendChild(sw); sw.layoutSizingHorizontal = "FILL";
      const meta = AL("VERTICAL", { name: "Meta", itemSpacing: 1 }); meta.paddingLeft = meta.paddingRight = 8; meta.paddingTop = 6; meta.paddingBottom = 8;
      card.appendChild(meta); meta.layoutSizingHorizontal = "FILL";
      const nm = T(name, 12, 16, "Semi Bold"); meta.appendChild(nm); nm.layoutSizingHorizontal = "FILL"; nm.textAutoResize = "HEIGHT";
      meta.appendChild(T(hex.toUpperCase() + (a != null && a < 1 ? " " + Math.round(a * 100) + "%" : ""), 11, 14, "Regular", "text/ink-2"));
      const u = T(usedBy[name] ? "→ " + usedBy[name].join(", ") : "→ (chưa dùng)", 11, 14, "Regular", "text/ink-2");
      meta.appendChild(u); u.layoutSizingHorizontal = "FILL"; u.textAutoResize = "HEIGHT";
    }
  }
  const t2 = T("Tầng 2 · Alias (vai trò, có Light/Dark)", 16, 24, "Semi Bold"); t2.name = "Tier 2 label";
  const oldT2 = colorSec.findChild((n) => n.name === "Tier 2 label"); if (oldT2) oldT2.remove();
  colorSec.insertChild(2, t2);
}

// ---------- Lệnh "Đồng bộ biến (Sáng + Tối)" ----------
// Chạy được trên file trống: tạo hoặc cập nhật đủ bộ biến theo tokens/geoagent.tokens.json, không cần khung "GeoAgent DS".
//   GeoAgent / Global    mode Value         mã màu gốc (ẩn khỏi bộ chọn màu)
//   GeoAgent / Alias     mode Light + Dark  màu vai trò, mỗi mode trỏ về một màu gốc (giống light-dark() trong code)
//   GeoAgent / Component mode Value         bộ phận component, trỏ về Alias: đổi mode Alias trên khung là đổi theo
//   GeoAgent / Size      mode Value         bo góc (radius/*)
// Gói Figma không cho thêm mode Dark: tạo thêm GeoAgent / Alias Dark + Component Dark (cùng tên biến, chỉ bản tối).
const SIZE_COL = "GeoAgent / Size";
const scopesForAlias = (name) => /on-frame-active$|(^text\/)|-fg$|ink/.test(name) ? ["TEXT_FILL"]
  : /(^border\/)|divider|edge|focus/.test(name) ? ["STROKE_COLOR"]
  : ["FRAME_FILL", "SHAPE_FILL"];
const scopesForComponent = (name) => {
  const part = name.split("/")[1];
  return /(^|-)bg(-|$)|tile$|scrim|fade|dot|indicator/.test(part) ? ["FRAME_FILL", "SHAPE_FILL"]
    : /(border|divider|ring)/.test(part) ? ["STROKE_COLOR"]
    : ["TEXT_FILL", "SHAPE_FILL"];
};

async function syncVariables() {
  const out = [];
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const all = await figma.variables.getLocalVariablesAsync();
  const ensure = (tier, firstMode) => {
    let c = findCol(cols, tier, true);
    if (!c) { c = figma.variables.createVariableCollection(COL[tier].name); out.push("+ bộ " + COL[tier].name); }
    if (c.modes[0].name !== firstMode) c.renameMode(c.modes[0].modeId, firstMode);
    return c;
  };
  const inCol = (c) => Object.fromEntries(all.filter((v) => v.variableCollectionId === c.id).map((v) => [v.name, v]));
  const upsert = (map, name, col, type) => {
    let v = map[name];
    if (!v) { v = figma.variables.createVariable(name, col, type); map[name] = v; }
    return v;
  };
  const prune = (map, keep, label) => {
    const stale = Object.keys(map).filter((n) => !keep.has(n));
    for (const n of stale) { map[n].remove(); delete map[n]; }
    if (stale.length) out.push("- " + stale.length + " biến " + label + " cũ (" + stale.join(", ") + ")");
  };

  // Tầng 1 · Global
  const prim = ensure("global", "Value"), pm = prim.modes[0].modeId, P = inCol(prim);
  for (const [name, hex, a] of PRIMITIVES) {
    const v = upsert(P, name, prim, "COLOR");
    v.setValueForMode(pm, rgbOf(hex, a));
    v.scopes = [];
    v.description = "Tầng 1 (primitive): chỉ sửa ở đây khi đổi màu cho dự án khác.";
    v.setVariableCodeSyntax("WEB", "var(--" + name.replace("/", "-") + ")");
  }

  // Tầng 2 · Alias: Light + Dark
  const sem = ensure("alias", "Light"), lm = sem.modes[0].modeId, A = inCol(sem);
  let dark = sem.modes.find((m) => m.name === "Dark");
  if (!dark) {
    try { sem.addMode("Dark"); dark = sem.modes.find((m) => m.name === "Dark"); out.push("+ mode Dark"); }
    catch (e) { DARK_STATUS.error = e && e.message ? e.message : String(e); }
  }
  for (const info of TOKEN_DATA.semantic) {
    const v = upsert(A, info.name, sem, "COLOR");
    v.setValueForMode(lm, { type: "VARIABLE_ALIAS", id: P[info.light].id });
    if (dark) v.setValueForMode(dark.modeId, { type: "VARIABLE_ALIAS", id: P[info.dark].id });
    v.scopes = scopesForAlias(info.name);
    v.description = info.desc;
    v.setVariableCodeSyntax("WEB", "var(" + info.css + ")");
  }

  // Tầng 3 · Component
  const comp = ensure("component", "Value"), cm = comp.modes[0].modeId, C = inCol(comp);
  for (const info of TOKEN_DATA.component || []) {
    if (!A[info.alias]) continue;
    const v = upsert(C, info.name, comp, "COLOR");
    v.setValueForMode(cm, { type: "VARIABLE_ALIAS", id: A[info.alias].id });
    v.scopes = scopesForComponent(info.name);
    v.description = info.desc + " · trỏ về " + info.alias;
    v.setVariableCodeSyntax("WEB", "var(" + info.css + ")");
  }

  // Xóa biến đã bỏ khỏi file token: Component trước (đang trỏ về Alias), rồi Alias, rồi Global
  prune(C, new Set((TOKEN_DATA.component || []).map((x) => x.name)), "Component");
  prune(A, new Set(TOKEN_DATA.semantic.map((x) => x.name)), "Alias");
  prune(P, new Set(PRIMITIVES.map(([n]) => n)), "Global");

  // Bo góc
  let size = cols.find((c) => c.name === SIZE_COL);
  if (!size) { size = figma.variables.createVariableCollection(SIZE_COL); size.renameMode(size.modes[0].modeId, "Value"); out.push("+ bộ " + SIZE_COL); }
  const zm = size.modes[0].modeId, Z = inCol(size);
  if (Z["radius/sm"] && !Z["radius/bubble-tip"]) { Z["radius/sm"].name = "radius/bubble-tip"; Z["radius/bubble-tip"] = Z["radius/sm"]; delete Z["radius/sm"]; }
  const radii = [...(TOKEN_DATA.radius || []), ["full", 9999, "rounded-full"]];
  for (const [k, px, desc] of radii) {
    const v = upsert(Z, "radius/" + k, size, "FLOAT");
    v.setValueForMode(zm, px);
    v.scopes = ["CORNER_RADIUS"];
    v.description = desc;
    v.setVariableCodeSyntax("WEB", k === "full" ? "9999px" : "var(--radius-" + k + ")");
  }

  // Không thêm được mode Dark (gói Figma giới hạn số mode): dựng hai bộ bản tối riêng
  if (!dark) await syncDarkCollections();

  const leftover = dark ? cols.filter((c) => Object.values(DARK_COL).includes(c.name)).map((c) => c.name) : [];
  const darkCount = TOKEN_DATA.semantic.filter((x) => x.dark !== x.light).length;
  out.unshift(
    "Đồng bộ biến xong theo tokens/geoagent.tokens.json:",
    "• " + COL.global.name + ": " + PRIMITIVES.length + " màu gốc",
    "• " + COL.alias.name + ": " + TOKEN_DATA.semantic.length + " màu vai trò · " +
      (dark ? "mode Light + Dark (" + darkCount + " màu khác nhau giữa hai mode)" : "chỉ mode Light"),
    "• " + COL.component.name + ": " + (TOKEN_DATA.component || []).length + " biến, trỏ về Alias" + (dark ? " nên đổi theo mode Light/Dark của Alias" : " (bản sáng)"),
    "• " + SIZE_COL + ": " + radii.length + " bo góc",
    dark ? "Đổi giao diện: chọn khung → Appearance → mode của " + COL.alias.name + " (Light / Dark)." +
      (leftover.length ? "\nĐã có mode Dark nên " + leftover.join(" + ") + " (tạo lúc file còn ở gói 1 mode) không cần nữa: chuyển các lớp đang gắn chúng sang mode Dark rồi xóa hai bộ này trong bảng Variables." : "")
      : "Gói Figma không cho thêm mode (" + DARK_STATUS.error + "), nên bản tối nằm ở hai bộ riêng:\n" +
        "• " + DARK_COL.alias + ": " + TOKEN_DATA.semantic.length + " màu vai trò, bản tối\n" +
        "• " + DARK_COL.component + ": " + (TOKEN_DATA.component || []).length + " biến, trỏ về " + DARK_COL.alias + "\n" +
        "Vẽ màn tối: gắn biến cùng tên trong hai bộ Dark. Gói Free (Starter) chỉ cho 1 mode mỗi bộ biến; team nâng lên Professional trở lên thì chạy lại lệnh để có mode Dark trong " + COL.alias.name + ".",
    ""
  );
  return out.join("\n");
}

// ---------- Lệnh "Dùng component của trang Design System" ----------
// Instance trên trang đang mở mà component gốc nằm ở file/thư viện khác (vd. thư viện GeoAgent cũ) hoặc ngoài khung
// "GeoAgent DS": đổi sang component cùng tên trong khung "GeoAgent DS" của file này (swapComponent giữ phần đặt đè
// có tên lớp trùng). Biến thể: cùng tên bộ, chọn biến thể khớp nhiều thuộc tính nhất. Lặp vài lượt để đổi cả instance lồng.
async function relinkComponents() {
  // Khung GeoAgent DS: trang có khung tên DS_FRAME (thường là trang Design System)
  let dsRoot = null;
  for (const p of figma.root.children) {
    await p.loadAsync();
    dsRoot = p.findOne((n) => n.type === "FRAME" && n.name === DS_FRAME);
    if (dsRoot) break;
  }
  if (!dsRoot) throw new Error('Chưa có khung "' + DS_FRAME + '": chạy lệnh Dựng design system trước');
  const page = figma.currentPage;
  if (dsRoot.parent === page) throw new Error("Đang mở trang Design System: mở trang cần đổi (vd. Mobile) rồi chạy lại");
  const norm = (s) => String(s || "").toLowerCase().replace(/\s*([=,/])\s*/g, "$1").replace(/\s+/g, " ").trim();
  const props = (name) => Object.fromEntries(String(name).split(",").map((x) => x.split("=")).filter((x) => x.length === 2).map(([k, v]) => [norm(k), norm(v)]));
  // Chỉ mục component trong khung DS: tên bộ → các biến thể; tên component lẻ → component
  const sets = {}, singles = {};
  for (const s of dsRoot.findAllWithCriteria({ types: ["COMPONENT_SET"] })) (sets[norm(s.name)] ||= []).push(...s.children.filter((c) => c.type === "COMPONENT"));
  for (const c of dsRoot.findAllWithCriteria({ types: ["COMPONENT"] })) if (!c.parent || c.parent.type !== "COMPONENT_SET") singles[norm(c.name)] = c;
  const inDs = (n) => { for (let x = n; x; x = x.parent) if (x === dsRoot) return true; return false; };
  const match = (mc) => {
    const parent = mc.parent;
    if (parent && parent.type === "COMPONENT_SET") {
      const variants = sets[norm(parent.name)]; if (!variants) return null;
      const want = props(mc.name);
      let best = null, score = -1;
      for (const v of variants) {
        const have = props(v.name);
        let sc = 0; for (const [k, val] of Object.entries(want)) if (have[k] === val) sc++;
        if (sc > score) { best = v; score = sc; }
      }
      return best;
    }
    // Component lẻ, hoặc tên kiểu "Bộ/Biến thể"
    return singles[norm(mc.name)] || (sets[norm(mc.name)] || [])[0] || null;
  };
  const swapped = {};
  let missing = {}, total = 0, passes = 0;
  for (; passes < 4; passes++) {
    let changed = 0;
    missing = {}; // chỉ giữ danh sách của lượt cuối
    for (const inst of page.findAllWithCriteria({ types: ["INSTANCE"] })) {
      if (inst.removed) continue;
      let mc;
      try { mc = await inst.getMainComponentAsync(); } catch (e) { mc = null; }
      if (!mc || !mc.name || inDs(mc)) continue;
      const setName = mc.parent && mc.parent.type === "COMPONENT_SET" ? mc.parent.name : null;
      const label = setName ? setName + " / " + mc.name : mc.name;
      const target = match(mc);
      if (!target) { missing[label] = (missing[label] || 0) + 1; continue; }
      try { inst.swapComponent(target); changed++; const k = setName || mc.name; swapped[k] = (swapped[k] || 0) + 1; }
      catch (e) { missing[label + " (lỗi: " + (e.message || e) + ")"] = (missing[label] || 0) + 1; }
    }
    total += changed;
    if (!changed) break;
  }
  const top = (o, k) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, k).map(([n, c]) => n + " ×" + c).join(", ");
  return [
    "Đổi instance trên trang \"" + page.name + "\" sang component của khung " + DS_FRAME + ":",
    "• " + total + " instance đã đổi" + (total ? ": " + top(swapped, 12) : ""),
    Object.keys(missing).length ? "• Không có component cùng tên trong " + DS_FRAME + " (giữ nguyên): " + top(missing, 15) : "• Mọi instance đều đã dùng component của " + DS_FRAME,
    "Sau khi đổi, chạy Chuyển sang giao diện sáng hoặc tối để màu khớp giao diện của trang.",
    "",
  ].join("\n");
}

// ---------- Lệnh "Chuyển sang giao diện sáng / tối" ----------
// Gói Figma 1 mode không chuyển Light/Dark bằng mode được: màu tối nằm ở bộ Alias Dark / Component Dark (cùng tên biến).
// Lệnh này gắn lại mọi màu của vùng chọn (không chọn gì: cả trang) sang biến cùng tên ở bộ đích, kể cả lớp trong instance
// (ghi đè trên instance, component gốc giữ nguyên). Gradient: đổi điểm màu nền giữa màu sáng và tối cùng vai trò.
// Gói có mode Dark trong bộ Alias: đặt mode của bộ Alias trên các khung ngoài cùng.
async function switchTheme(target) {
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const all = await figma.variables.getLocalVariablesAsync();
  const byId = Object.fromEntries(all.map((v) => [v.id, v]));
  const inCol = (c) => c ? Object.fromEntries(all.filter((v) => v.variableCollectionId === c.id).map((v) => [v.name, v])) : {};
  const aliasCol = findCol(cols, "alias"), compCol = findCol(cols, "component");
  const darkAliasCol = cols.find((c) => c.name === DARK_COL.alias), darkCompCol = cols.find((c) => c.name === DARK_COL.component);
  const A = inCol(aliasCol), C = inCol(compCol), AD = inCol(darkAliasCol), CD = inCol(darkCompCol);
  if (!aliasCol) throw new Error("Chưa có bộ biến " + COL.alias.name + ": chạy lệnh Chỉ đồng bộ biến trước");
  const toDark = target === "dark";
  if (toDark && !darkAliasCol && !aliasCol.modes.find((m) => m.name === "Dark")) throw new Error("Chưa có bộ " + DARK_COL.alias + " hay mode Dark: chạy lệnh Chỉ đồng bộ biến trước");
  // Biến nguồn (id) → biến đích cùng tên + tên alias để lấy màu lưu trong lớp tô
  const swap = {};
  const compAlias = Object.fromEntries((TOKEN_DATA.component || []).map((c) => [c.name, c.alias]));
  const pair = (from, to, isComp) => { for (const [n, v] of Object.entries(from)) if (to[n]) swap[v.id] = { v: to[n], alias: isComp ? compAlias[n] : n }; };
  if (toDark) { pair(A, AD, false); pair(C, CD, true); } else { pair(AD, A, false); pair(CD, C, true); }
  const scheme = toDark ? "dark" : "light", other = toDark ? "light" : "dark";
  // Gradient: màu nền theo vai trò (canvas, thẻ, sidebar) đổi giữa hai bộ
  const key = (c) => [c.r, c.g, c.b].map((x) => Math.round(x * 255)).join(",");
  const gradMap = {};
  for (const alias of ["surface/canvas", "surface/surface", "sidebar/frame", "surface/card", "surface/raised"]) {
    if (!SEMANTIC_INFO[alias]) continue;
    const k = key(aliasRgb(alias, other)); if (!(k in gradMap)) gradMap[k] = aliasRgb(alias, scheme);
  }
  const stats = { rebound: 0, gradient: 0, same: 0 };
  const convert = (paints) => {
    if (!Array.isArray(paints)) return null;
    let changed = false;
    const out = paints.map((p) => {
      if (p.type === "SOLID") {
        const s = p.boundVariables?.color?.id && swap[p.boundVariables.color.id];
        if (!s) { if (p.boundVariables?.color?.id) stats.same++; return p; }
        const rgb = s.alias ? aliasRgb(s.alias, scheme) : p.color;
        changed = true; stats.rebound++;
        return figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r: rgb.r, g: rgb.g, b: rgb.b }, opacity: p.opacity == null ? 1 : p.opacity, visible: p.visible !== false, blendMode: p.blendMode || "NORMAL" }, "color", s.v);
      }
      if (p.type && p.type.indexOf("GRADIENT") === 0) {
        let hit = false;
        const stops = p.gradientStops.map((st) => { const d = gradMap[key(st.color)]; if (!d) return st; hit = true; return { position: st.position, color: { r: d.r, g: d.g, b: d.b, a: st.color.a } }; });
        if (!hit) return p;
        changed = true; stats.gradient++;
        return Object.assign({}, p, { gradientStops: stops });
      }
      return p;
    });
    return changed ? out : null;
  };
  const page = figma.currentPage;
  const roots = page.selection.length ? [...page.selection] : [...page.children];
  const nodes = [];
  for (const r of roots) { nodes.push(r); if ("findAll" in r) nodes.push(...r.findAll(() => true)); }
  const fontKeys = new Set();
  for (const t of nodes) if (t.type === "TEXT" && t.characters.length) for (const f of t.getRangeAllFontNames(0, t.characters.length)) {
    const k = f.family + "|" + f.style; if (fontKeys.has(k)) continue; fontKeys.add(k);
    try { await figma.loadFontAsync(f); } catch (e) { /* font thiếu: ô chữ đó giữ nguyên */ }
  }
  let failed = 0;
  for (const n of nodes) {
    try {
      if (n.type === "TEXT" && n.fills === figma.mixed) {
        for (const seg of n.getStyledTextSegments(["fills"])) { const f = convert(seg.fills); if (f) n.setRangeFills(seg.start, seg.end, f); }
      } else if ("fills" in n) { const f = convert(n.fills); if (f) n.fills = f; }
      if ("strokes" in n) { const s = convert(n.strokes); if (s) n.strokes = s; }
    } catch (e) { failed++; }
  }
  // Gói có mode Dark: đặt mode của bộ Alias trên khung ngoài cùng (biến Component theo mode của Alias)
  const mode = aliasCol.modes.find((m) => m.name === (toDark ? "Dark" : "Light"));
  let moded = 0;
  if (mode && aliasCol.modes.length > 1) for (const r of roots) if ("setExplicitVariableModeForCollection" in r) { try { r.setExplicitVariableModeForCollection(aliasCol, mode.modeId); moded++; } catch (e) { failed++; } }
  return [
    "Chuyển " + (page.selection.length ? page.selection.length + " lớp đang chọn" : "trang \"" + page.name + "\"") + " sang giao diện " + (toDark ? "tối" : "sáng") + ":",
    "• " + stats.rebound + " màu gắn sang biến " + (toDark ? "bộ Dark (" + DARK_COL.alias + ", " + DARK_COL.component + ")" : "bộ sáng (" + COL.alias.name + ", " + COL.component.name + ")"),
    "• " + stats.gradient + " gradient đổi điểm màu",
    moded ? "• " + moded + " khung đặt mode " + (toDark ? "Dark" : "Light") + " của " + COL.alias.name : "",
    "• " + stats.same + " màu đã ở giao diện " + (toDark ? "tối" : "sáng") + " hoặc không thuộc bộ màu vai trò, giữ nguyên",
    failed ? "• " + failed + " lớp không đổi được (thiếu font hoặc bị khóa)" : "",
    "Màu tô cứng (chưa gắn biến) không đổi được: chạy lệnh Cập nhật màu trang đang mở trước.",
    "",
  ].filter((l) => l !== "").join("\n") + "\n";
}

// ---------- Lệnh "Cập nhật màu trang đang mở" ----------
// Cho trang vẽ tay (vd. trang Mobile): đồng bộ biến, rồi gắn mọi màu tô cứng vào biến màu đúng vai trò.
// Màu được nhận ra nếu trùng màu hiện tại của một alias, hoặc màu của alias đó ở các phiên bản token cũ (LEGACY_COLORS,
// gồm bảng màu bản thuế). Một mã màu thuộc nhiều vai trò thì chọn theo chỗ dùng: chữ, viền hay nền (nền lớn → sidebar).
// Màu chỉ có ở bản tối → gắn biến bản tối (bộ Alias Dark). Gradient: đổi điểm màu sang màu mới. Màu không nhận ra: giữ nguyên, liệt kê trong báo cáo.
// Gồm cả lớp bên trong instance (màu đặt đè trên instance, vd. icon lồng trong component).
async function recolorPage() {
  await syncVariables();
  const page = figma.currentPage;
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const all = await figma.variables.getLocalVariablesAsync();
  const byId = Object.fromEntries(all.map((v) => [v.id, v]));
  const inCol = (c) => c ? Object.fromEntries(all.filter((v) => v.variableCollectionId === c.id).map((v) => [v.name, v])) : {};
  const A = inCol(findCol(cols, "alias")), AD = inCol(cols.find((c) => c.name === DARK_COL.alias));
  const primIds = new Set(Object.values(inCol(findCol(cols, "global"))).map((v) => v.id));
  const hexOf = (c) => "#" + [c.r, c.g, c.b].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("");
  // Màu hiện tại của alias (sáng / tối), cùng định dạng khóa với LEGACY_COLORS: "#rrggbb" hoặc "#rrggbb@alpha"
  const cur = { light: {}, dark: {} };
  for (const info of TOKEN_DATA.semantic) for (const scheme of ["light", "dark"]) {
    const row = PRIMITIVES.find((p) => p[0] === info[scheme]); if (!row) continue;
    const k = row[1].toLowerCase() + (row[2] != null && row[2] !== 1 ? "@" + Math.round(row[2] * 100) / 100 : "");
    (cur[scheme][k] ||= []).push(info.name);
  }
  const ORDER = {
    text: [/^text\//, /^sidebar\/on-frame/, /-fg$/, /^brand\/mark-glyph$/, /^brand\//, /^state\//],
    stroke: [/^border\//, /^state\/focus$/, /^sidebar\/(frame-edge|divider)$/, /^text\//, /^brand\//],
    fill: [/^surface\//, /^sidebar\/frame/, /^brand\//, /-bg$/, /^avatar\//, /^state\//, /^text\//],
  };
  const candidates = (scheme, key) => {
    const list = [...(cur[scheme][key] || []), ...((LEGACY_COLORS[scheme] || {})[key] || [])];
    return [...new Set(list)].filter((n) => A[n] && SEMANTIC_INFO[n]);
  };
  const NEUTRAL_TEXT = { "#000000": "text/ink", "#1e1e1e": "text/ink", "#333333": "text/ink", "#444444": "text/ink-2", "#5b5b5b": "text/ink-2", "#666666": "text/ink-2" };
  // Màu gần đúng: vẽ tay hay lệch 1–2 đơn vị (vd. #FED11F thay cho #FFD21F). Lấy khóa gần nhất, lệch ≤ 6/255 mỗi kênh, cùng độ trong suốt.
  const TOL = 6;
  const keyRgb = (k) => { const h = k.slice(1, 7); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
  const near = (scheme, key) => {
    if (candidates(scheme, key).length) return key;
    const [want, alpha] = key.split("@"), w = keyRgb(want);
    let best = null, bestD = TOL + 1;
    const pool = new Set([...Object.keys(cur[scheme]), ...Object.keys(LEGACY_COLORS[scheme] || {})]);
    for (const k of pool) {
      if ((k.split("@")[1] || "") !== (alpha || "")) continue;
      const d = Math.max(...keyRgb(k).map((x, i) => Math.abs(x - w[i])));
      if (d < bestD && candidates(scheme, k).length) { best = k; bestD = d; }
    }
    return best;
  };
  // Khung cấp cao nhất là màn tối hay sáng: đếm màu chỉ có ở bản tối / bản sáng (kể cả màu đã gắn biến bộ Dark)
  const schemeOf = new Map();
  const topOf = (n) => { let x = n; while (x.parent && x.parent.type !== "PAGE") x = x.parent; return x; };
  const pick = (hex, opacity, kind, node) => {
    const keys = opacity != null && opacity < 1 ? [hex + "@" + Math.round(opacity * 100) / 100, hex] : [hex];
    const order = node && schemeOf.get(topOf(node).id) === "dark" ? ["dark", "light"] : ["light", "dark"];
    // Khớp đúng trước (cả hai bộ), rồi mới đến gần đúng
    const tries = [];
    for (const exact of [true, false]) for (const scheme of order) for (const k of keys) tries.push([scheme, exact ? (candidates(scheme, k).length ? k : null) : near(scheme, k)]);
    for (const [scheme, key] of tries) {
      if (!key) continue;
      const c = candidates(scheme, key); if (!c.length) continue;
      // Nền lớn cùng màu với nút chính (bản thuế: sidebar và nút cùng đỏ): khối lớn là sidebar, khối nhỏ là thương hiệu
      if (kind === "fill" && c.includes("sidebar/frame") && c.includes("brand/brand") && node) {
        return { name: node.width * node.height >= 200 * 200 ? "sidebar/frame" : "brand/brand", scheme, alpha: key.includes("@") };
      }
      for (const re of ORDER[kind]) { const hit = c.find((n) => re.test(n)); if (hit) return { name: hit, scheme, alpha: key.includes("@") }; }
      return { name: c[0], scheme, alpha: key.includes("@") };
    }
    // Đen/xám mặc định của Figma trên chữ và icon (thanh trạng thái, icon vẽ tay): theo màu chữ để đổi được sáng/tối
    if (kind === "text" && NEUTRAL_TEXT[hex]) return { name: NEUTRAL_TEXT[hex], scheme: node && schemeOf.get(topOf(node).id) === "dark" ? "dark" : "light", alpha: false };
    return null;
  };
  const varFor = (m) => (m.scheme === "dark" && AD[m.name]) || A[m.name];
  // Biến alias (bộ sáng hoặc Dark) → { name, scheme }; biến Component thì theo alias nó trỏ tới
  const darkAliasIds = new Set(Object.values(AD).map((v) => v.id));
  const aliasOfVar = (v) => {
    if (A[v.name] === v) return { name: v.name, scheme: "light" };
    if (darkAliasIds.has(v.id)) return { name: v.name, scheme: "dark" };
    return null;
  };
  // Khối lớn gắn brand/brand (bản thuế vẽ sidebar bằng màu thương hiệu) → sidebar/frame;
  // chữ/icon gắn text/on-brand nằm trong khối sidebar → sidebar/on-frame (on-brand bản tối là chữ tối cho nút xanh sáng)
  const BIG = 200 * 200;
  const sidebarBlocks = new Set();
  const inSidebar = (n) => { for (let x = n.parent; x && x.type !== "PAGE"; x = x.parent) if (sidebarBlocks.has(x.id)) return true; return false; };
  const roleFix = (v, kind, node) => {
    const a = aliasOfVar(v); if (!a || !node) return null;
    let name = null;
    if (a.name === "brand/brand" && kind === "fill" && node.type !== "TEXT" && node.width * node.height >= BIG) { name = "sidebar/frame"; sidebarBlocks.add(node.id); }
    else if (a.name === "sidebar/frame" && kind === "fill" && node.width * node.height >= BIG) { sidebarBlocks.add(node.id); return null; }
    else if (a.name === "text/on-brand" && kind === "text" && inSidebar(node)) name = "sidebar/on-frame";
    if (!name) return null;
    const target = a.scheme === "dark" ? AD[name] : A[name];
    return target ? { name, scheme: a.scheme, v: target } : null;
  };
  const stats = { bound: 0, gradient: 0, kept: 0, already: 0, dark: 0, fixed: 0 }, unknown = {}, used = {};
  const recolor = (paints, kind, node) => {
    if (!Array.isArray(paints)) return null;
    let changed = false;
    const out = paints.map((p) => {
      if (p.type === "SOLID") {
        const bid = p.boundVariables?.color?.id;
        // Đã gắn biến còn tồn tại và không phải màu gốc: giữ (biến đã được cập nhật)
        if (bid && byId[bid] && !primIds.has(bid)) {
          const fix = roleFix(byId[bid], kind, node);
          if (!fix) { stats.already++; return p; }
          changed = true; stats.fixed++; used[fix.name] = (used[fix.name] || 0) + 1;
          return figma.variables.setBoundVariableForPaint({ type: "SOLID", color: (({ r, g, b }) => ({ r, g, b }))(aliasRgb(fix.name, fix.scheme)), opacity: p.opacity == null ? 1 : p.opacity, visible: p.visible !== false, blendMode: p.blendMode || "NORMAL" }, "color", fix.v);
        }
        const m = pick(hexOf(p.color), p.opacity, kind, node);
        if (!m) { const h = hexOf(p.color); unknown[h] = (unknown[h] || 0) + 1; stats.kept++; return p; }
        const v = varFor(m), rgb = aliasRgb(m.name, m.scheme);
        changed = true; stats.bound++; if (m.scheme === "dark") stats.dark++;
        used[m.name] = (used[m.name] || 0) + 1;
        // Màu có sẵn độ trong suốt trong biến (vd. trắng 16%): đặt opacity của lớp tô về 1 để không nhân hai lần
        const base = { type: "SOLID", color: { r: rgb.r, g: rgb.g, b: rgb.b }, opacity: m.alpha ? 1 : (p.opacity == null ? 1 : p.opacity), visible: p.visible !== false, blendMode: p.blendMode || "NORMAL" };
        return figma.variables.setBoundVariableForPaint(base, "color", v);
      }
      if (p.type && p.type.indexOf("GRADIENT") === 0) {
        let hit = false;
        const stops = p.gradientStops.map((st) => {
          const m = pick(hexOf(st.color), null, "fill", null); if (!m) return st;
          const rgb = aliasRgb(m.name, m.scheme); hit = true;
          return { position: st.position, color: { r: rgb.r, g: rgb.g, b: rgb.b, a: st.color.a } };
        });
        if (!hit) return p;
        changed = true; stats.gradient++;
        return Object.assign({}, p, { gradientStops: stops });
      }
      return p;
    });
    return changed ? out : null;
  };
  // Gồm cả lớp bên trong instance: icon lồng trong component hay mang màu cũ đặt đè (override), không theo component gốc
  const nodes = page.findAll((n) => "fills" in n || "strokes" in n);
  {
    const darkIds = new Set(Object.values(AD).map((v) => v.id));
    const tally = new Map();
    const only = (h) => { const l = candidates("light", h).length, d = candidates("dark", h).length; return d && !l ? 1 : l && !d ? -1 : 0; };
    for (const n of nodes) {
      const t = topOf(n), cnt = tally.get(t.id) || 0;
      let add = 0;
      for (const key of ["fills", "strokes"]) {
        const ps = key in n && Array.isArray(n[key]) ? n[key] : [];
        for (const p of ps) if (p.type === "SOLID") {
          const bid = p.boundVariables?.color?.id;
          if (bid) add += darkIds.has(bid) ? 1 : A[byId[bid]?.name] === byId[bid] ? -1 : 0;
          else add += only(hexOf(p.color));
        }
      }
      tally.set(t.id, cnt + add);
    }
    for (const [id, v] of tally) schemeOf.set(id, v > 0 ? "dark" : "light");
  }
  // Đổi màu chữ cần nạp font của ô chữ trước
  const fontKeys = new Set();
  for (const t of nodes) if (t.type === "TEXT" && t.characters.length) for (const f of t.getRangeAllFontNames(0, t.characters.length)) {
    const k = f.family + "|" + f.style; if (fontKeys.has(k)) continue; fontKeys.add(k);
    try { await figma.loadFontAsync(f); } catch (e) { /* font thiếu: ô chữ đó giữ nguyên màu */ }
  }
  // Hình vẽ của icon (vector, nhóm hình) theo màu chữ như trên web (currentColor), không theo màu viền/nền
  const isGlyph = (n) => n.type === "VECTOR" || n.type === "BOOLEAN_OPERATION" || n.type === "STAR" || n.type === "POLYGON";
  let skippedText = 0;
  for (const n of nodes) {
    try {
      if (n.type === "TEXT" && n.fills === figma.mixed) {
        for (const seg of n.getStyledTextSegments(["fills"])) { const f = recolor(seg.fills, "text", n); if (f) n.setRangeFills(seg.start, seg.end, f); }
      } else if ("fills" in n) { const f = recolor(n.fills, n.type === "TEXT" || isGlyph(n) ? "text" : "fill", n); if (f) n.fills = f; }
      if ("strokes" in n) { const s = recolor(n.strokes, isGlyph(n) ? "text" : "stroke", n); if (s) n.strokes = s; }
    } catch (e) { skippedText++; }
  }
  const top = (o, k) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, k).map(([n, c]) => n + " ×" + c).join(", ");
  return [
    "Cập nhật màu trang \"" + page.name + "\" theo tokens/geoagent.tokens.json:",
    "• " + stats.bound + " màu tô cứng → gắn biến" + (stats.dark ? " (" + stats.dark + " màu bản tối → " + DARK_COL.alias + ")" : ""),
    "• " + stats.gradient + " gradient đổi điểm màu",
    stats.fixed ? "• " + stats.fixed + " màu gắn sai vai trò đã sửa (nền sidebar gắn brand/brand → sidebar/frame, chữ trên sidebar → sidebar/on-frame)" : "",
    "• " + stats.already + " màu đã gắn biến (tự theo màu mới)",
    stats.bound ? "• Vai trò dùng nhiều: " + top(used, 10) : "",
    stats.kept ? "• " + stats.kept + " màu không nhận ra, giữ nguyên: " + top(unknown, 12) : "• Không còn màu tô cứng nào không nhận ra",
    skippedText ? "• " + skippedText + " lớp không đổi được (thiếu font hoặc bị khóa)" : "",
    "",
  ].filter((l) => l !== "").join("\n") + "\n";
}

// ---------- Dựng nền từ file trống ----------
// File chưa có khung "GeoAgent DS": dựng phần nền mà lệnh "Dựng design system" cần, rồi chạy tiếp như file có sẵn.
// Nền gồm: trang + khung + mục 01–05, bộ biến (syncVariables), kiểu chữ, đổ bóng, bộ Icon (ICON_ALL),
// và sáu bộ component gốc: Avatar, Bot Avatar, Icon Button, Button / Primary, Round Button, Scroll Button.
// Chỉ tạo phần còn thiếu, nên chạy lại trên file đã dựng không tạo trùng.
const DS_PAGE = "GeoAgent Design System";
const DS_FRAME = "GeoAgent DS";
// Kiểu chữ có trong code nhưng không xuất thành token typography (class Tailwind mặc định)
const EXTRA_TEXT = [
  ["Body/Default", "Inter", 400, 14, "20px", "Chữ thường trong thẻ, menu, hộp thoại"],
  ["Label/Small", "Inter", 500, 13, "18px", "Nhãn nhỏ: tên người gửi, nút phụ"],
  ["Label/List title", "Inter", 500, 14, "20px", "Tên mục trong danh sách"],
  ["Label/List title unread", "Inter", 600, 14, "20px", "Tên mục chưa đọc (code 650, Figma 600)"],
  ["Caption/Default", "Inter", 400, 12, "16px", "Chú thích, giờ gửi"],
  ["Caption/Table head", "Inter", 500, 12, "16px", "Đầu cột bảng"],
];
const fontStyle = (family, weight) => {
  const semi = family === "Inter" ? "Semi Bold" : "SemiBold";
  return { family, style: weight >= 700 ? "Bold" : weight >= 600 ? semi : weight >= 500 ? "Medium" : "Regular" };
};
const lineHeightOf = (lh) => typeof lh === "number" ? { unit: "PERCENT", value: Math.round(lh * 10000) / 100 }
  : /px$/.test(lh) ? { unit: "PIXELS", value: parseFloat(lh) } : { unit: "AUTO" };
const letterSpacingOf = (ls) => !ls ? { unit: "PERCENT", value: 0 }
  : /em$/.test(ls) ? { unit: "PERCENT", value: parseFloat(ls) * 100 } : { unit: "PIXELS", value: parseFloat(ls) };

async function bootstrap() {
  const made = [];
  // Trang: dùng trang tên DS_PAGE nếu có, không thì tạo mới (không đổi tên trang của người dùng)
  let page = figma.root.children.find((p) => p.name === DS_PAGE);
  if (!page) { page = figma.createPage(); page.name = DS_PAGE; made.push("trang " + DS_PAGE); }
  await figma.setCurrentPageAsync(page);

  // Biến: Global / Alias (Light, Dark nếu gói cho phép) / Component / Size
  await syncVariables();
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const all = await figma.variables.getLocalVariablesAsync();
  const inCol = (c) => c ? Object.fromEntries(all.filter((v) => v.variableCollectionId === c.id).map((v) => [v.name, v])) : {};
  const A = inCol(findCol(cols, "alias")), C = inCol(findCol(cols, "component")), Z = inCol(cols.find((c) => c.name === SIZE_COL));
  const paint = (name) => {
    const v = C[name] || A[name];
    if (!v) throw new Error("Thiếu biến " + name);
    return figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r: 0, g: 0, b: 0 } }, "color", v);
  };
  const round = (n, key) => { for (const k of ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"]) n.setBoundVariable(k, Z["radius/" + key]); };

  // Font
  const fonts = [["Inter", "Regular"], ["Inter", "Medium"], ["Inter", "Semi Bold"], ["Inter", "Bold"], ["Plus Jakarta Sans", "SemiBold"], ["Plus Jakarta Sans", "Bold"]];
  for (const [family, style] of fonts) await figma.loadFontAsync({ family, style });

  // Kiểu chữ
  const TS = {};
  for (const s of await figma.getLocalTextStylesAsync()) TS[s.name] = s;
  const textRows = [...(TOKEN_DATA.typography || []).map(([n, f, w, size, lh, ls, d]) => [n, f, w, size, lh, ls, d]),
    ...EXTRA_TEXT.map(([n, f, w, size, lh, d]) => [n, f, w, size, lh, null, d])];
  for (const [name, family, weight, size, lh, ls, desc] of textRows) {
    if (!name || TS[name]) continue;
    const s = figma.createTextStyle(); s.name = name;
    s.fontName = fontStyle(family, weight); s.fontSize = size;
    s.lineHeight = lineHeightOf(lh); s.letterSpacing = letterSpacingOf(ls); s.description = desc;
    TS[name] = s; made.push("kiểu chữ " + name);
  }

  // Đổ bóng
  const FX = {};
  for (const s of await figma.getLocalEffectStylesAsync()) FX[s.name] = s;
  for (const [name, layers, desc] of TOKEN_DATA.shadow || []) {
    if (!name || FX[name]) continue;
    const s = figma.createEffectStyle(); s.name = name; s.description = desc;
    s.effects = layers.map(([hex, a, x, y, blur, spread]) => ({ type: "DROP_SHADOW", color: rgbOf(hex, a), offset: { x, y }, radius: blur, spread, visible: true, blendMode: "NORMAL", showShadowBehindNode: false }));
    FX[name] = s; made.push("đổ bóng " + name);
  }

  // Khung + mục
  const text = (chars, size, lh, style = "Regular", color = "text/ink") => {
    const t = figma.createText(); t.fontName = { family: "Inter", style }; t.characters = chars;
    t.fontSize = size; t.lineHeight = { unit: "PIXELS", value: lh }; t.fills = [paint(color)]; return t;
  };
  const vstack = (name, gap) => {
    const f = figma.createFrame(); f.name = name; f.layoutMode = "VERTICAL"; f.itemSpacing = gap;
    f.primaryAxisSizingMode = "AUTO"; f.counterAxisSizingMode = "AUTO"; f.fills = []; f.clipsContent = false; return f;
  };
  const hwrap = (name, gap) => {
    const f = figma.createFrame(); f.name = name; f.layoutMode = "HORIZONTAL"; f.layoutWrap = "WRAP";
    f.itemSpacing = gap; f.counterAxisSpacing = gap; f.primaryAxisSizingMode = "FIXED"; f.counterAxisSizingMode = "AUTO";
    f.fills = []; f.clipsContent = false; return f;
  };
  let root = page.findOne((n) => n.type === "FRAME" && n.name === DS_FRAME);
  if (!root) {
    root = vstack(DS_FRAME, 96); page.appendChild(root);
    root.counterAxisSizingMode = "FIXED"; root.resize(1440, 100);
    root.paddingLeft = root.paddingRight = 80; root.paddingTop = root.paddingBottom = 80;
    root.fills = [paint("surface/canvas")]; root.clipsContent = true;
    const head = vstack("Header", 12); root.appendChild(head); head.layoutSizingHorizontal = "FILL";
    const logo = figma.createNodeFromSvg(LOGO_SVG); logo.name = "Logo GeoAgent"; logo.fills = []; logo.rescale(56 / 512); head.appendChild(logo);
    head.appendChild(text("GeoAgent Design System", 40, 48, "Semi Bold"));
    const sub = text("Trợ lý AI của Sở Khoa học và Công nghệ Hà Nội. Màu, chữ, bo góc, icon và component theo web (src/improved), token theo tokens/geoagent.tokens.json.", 16, 24, "Regular", "text/ink-2");
    head.appendChild(sub); sub.layoutSizingHorizontal = "FILL"; sub.textAutoResize = "HEIGHT";
    made.push("khung " + DS_FRAME);
  }
  const section = (name, title, note) => {
    let s = root.findChild((n) => n.name === name);
    if (s) return { s, fresh: false };
    s = vstack(name, 32); root.appendChild(s); s.layoutSizingHorizontal = "FILL";
    s.appendChild(text(title, 28, 36, "Semi Bold"));
    if (note) { const t = text(note, 14, 22, "Regular", "text/ink-2"); s.appendChild(t); t.layoutSizingHorizontal = "FILL"; t.textAutoResize = "HEIGHT"; }
    return { s, fresh: true };
  };

  // 01 Màu: tầng 2 (Alias) theo nhóm; tầng 1 do lệnh dựng thêm vào đầu mục
  {
    const { s, fresh } = section("01 Color", "01 · Màu");
    if (fresh) {
      const groups = [...new Set(TOKEN_DATA.semantic.map((x) => x.name.split("/")[0]))];
      for (const g of groups) {
        const grp = vstack("Group " + g, 12); s.appendChild(grp); grp.layoutSizingHorizontal = "FILL";
        grp.appendChild(text(g, 16, 24, "Semi Bold"));
        const row = hwrap("Swatches", 12); grp.appendChild(row); row.layoutSizingHorizontal = "FILL";
        for (const info of TOKEN_DATA.semantic.filter((x) => x.name.split("/")[0] === g)) {
          const card = vstack(info.name, 0); row.appendChild(card);
          card.counterAxisSizingMode = "FIXED"; card.resize(200, card.height);
          card.fills = [paint("surface/surface")]; card.cornerRadius = 12; card.clipsContent = true;
          card.strokes = [paint("border/rule")]; card.strokeWeight = 1; card.strokeAlign = "INSIDE";
          const sw = figma.createRectangle(); sw.name = "Swatch"; sw.resize(200, 56);
          const transparent = (PRIMITIVES.find((p) => p[0] === info.light) || [])[2] != null;
          sw.fills = transparent ? [paint(info.name.startsWith("surface") ? "surface/surface" : "sidebar/frame"), paint(info.name)] : [paint(info.name)];
          card.appendChild(sw); sw.layoutSizingHorizontal = "FILL";
          const meta = vstack("Meta", 2); meta.paddingLeft = meta.paddingRight = 12; meta.paddingTop = 8; meta.paddingBottom = 12;
          card.appendChild(meta); meta.layoutSizingHorizontal = "FILL";
          const lines = [[info.name.split("/")[1], 13, 18, "Semi Bold", "text/ink"],
            ["var(" + info.css + ")\nSáng " + info.light + " · Tối " + info.dark, 11, 16, "Regular", "text/ink-2"],
            [info.desc || "—", 11, 16, "Regular", "text/ink-2"]];
          for (const [chars, size, lh, style, color] of lines) {
            const t = text(chars, size, lh, style, color); meta.appendChild(t); t.layoutSizingHorizontal = "FILL"; t.textAutoResize = "HEIGHT";
          }
        }
      }
    }
  }

  // 02 Kiểu chữ
  {
    const { s, fresh } = section("02 Typography", "02 · Kiểu chữ", "Inter cho giao diện, Plus Jakarta Sans cho tên sản phẩm. Tên kiểu chữ khớp class Tailwind trong code.");
    if (fresh) {
      for (const [name] of textRows) {
        const st = TS[name]; if (!st) continue;
        const row = figma.createFrame(); row.name = name; row.layoutMode = "HORIZONTAL"; row.itemSpacing = 32; row.counterAxisAlignItems = "CENTER";
        row.primaryAxisSizingMode = "FIXED"; row.counterAxisSizingMode = "AUTO"; row.fills = []; row.paddingTop = row.paddingBottom = 12;
        row.strokes = [paint("border/rule")]; row.strokeTopWeight = 0; row.strokeLeftWeight = 0; row.strokeRightWeight = 0; row.strokeBottomWeight = 1;
        s.appendChild(row); row.layoutSizingHorizontal = "FILL";
        const label = text(name, 13, 18, "Medium", "text/ink-2"); row.appendChild(label); label.resize(240, label.height); label.textAutoResize = "HEIGHT";
        const sample = figma.createText(); sample.fontName = st.fontName; sample.fontSize = st.fontSize; sample.lineHeight = st.lineHeight; sample.letterSpacing = st.letterSpacing;
        sample.characters = "Tổng hợp nhiệm vụ KH&CN cấp thành phố năm 2025"; sample.fills = [paint("text/ink")];
        row.appendChild(sample); sample.layoutGrow = 1; sample.textAutoResize = "HEIGHT";
        await sample.setTextStyleIdAsync(st.id);
      }
    }
  }

  // 03 Bo góc và đổ bóng
  {
    const { s, fresh } = section("03 Radius & Shadow", "03 · Bo góc và đổ bóng");
    if (fresh) {
      const r = hwrap("Radius", 24); s.appendChild(r); r.layoutSizingHorizontal = "FILL";
      for (const [k, px] of [...(TOKEN_DATA.radius || []), ["full", 9999]]) {
        const cell = vstack("radius/" + k, 8); r.appendChild(cell);
        const box = figma.createRectangle(); box.name = "Sample"; box.resize(96, 64);
        box.fills = [paint("brand/brand-soft")]; box.strokes = [paint("brand/brand")]; box.strokeWeight = 1; round(box, k);
        cell.appendChild(box); cell.appendChild(text("radius/" + k + " · " + (k === "full" ? "9999" : px) + "px", 12, 16, "Regular", "text/ink-2"));
      }
      const sh = hwrap("Shadow", 40); s.appendChild(sh); sh.layoutSizingHorizontal = "FILL";
      for (const [name] of TOKEN_DATA.shadow || []) {
        const cell = vstack(name, 12); sh.appendChild(cell);
        const box = figma.createRectangle(); box.name = "Sample"; box.resize(160, 96); box.fills = [paint("surface/surface")]; box.cornerRadius = 16;
        cell.appendChild(box); await box.setEffectStyleIdAsync(FX[name].id);
        cell.appendChild(text(name, 12, 16, "Regular", "text/ink-2"));
      }
    }
  }

  // 04 Icon: bộ "Icon" dạng variant (thuộc tính Icon)
  const iconSec = section("04 Icon", "04 · Icon", "Lucide, nét 1.75px, lưới 24. Đổi icon bằng thuộc tính Icon. React: <GeoIcon name=… /> (icons.jsx).").s;
  let iset = page.findOne((n) => n.type === "COMPONENT_SET" && n.name === ICON_SET);
  const icons = {};
  if (!iset) {
    const comps = [];
    for (const [name, svg] of Object.entries(ICON_ALL)) {
      const src = figma.createNodeFromSvg(svg);
      const c = figma.createComponent(); c.name = "Icon=" + name; c.resize(24, 24); c.fills = []; c.clipsContent = false;
      for (const ch of [...src.children]) c.appendChild(ch);
      src.remove();
      for (const n of c.findAll((x) => "strokes" in x && x.strokes.length)) n.strokes = [paint("text/ink")];
      for (const n of c.findAll((x) => "fills" in x && Array.isArray(x.fills) && x.fills.length)) n.fills = [paint("text/ink")];
      iconSec.appendChild(c); comps.push(c);
    }
    iset = figma.combineAsVariants(comps, iconSec);
    iset.name = ICON_SET;
    made.push("bộ Icon (" + comps.length + ")");
  }
  for (const c of iset.children) icons[c.name.replace("Icon=", "")] = c;
  const iconOf = (name) => { if (!icons[name]) throw new Error("Thiếu icon " + name); return icons[name]; };

  // 05 Component: sáu bộ gốc
  const compSec = section("05 Component", "05 · Component", "Mỗi component ghi tên file React tương ứng. Biến thể theo trạng thái trong code (hover, nhấn, focus, tắt).").s;
  const holder = (name) => {
    let h = compSec.findChild((n) => n.name === "Base " + name);
    if (h) return null; // đã có
    h = vstack("Base " + name, 16); compSec.appendChild(h); h.layoutSizingHorizontal = "FILL";
    h.appendChild(text(name, 20, 28, "Semi Bold"));
    return h;
  };
  const hasSet = (name) => !!root.findOne((n) => n.type === "COMPONENT_SET" && n.name === name);
  const comp = (name, w, h) => {
    const c = figma.createComponent(); c.name = name; c.resize(w, h);
    c.layoutMode = "HORIZONTAL"; c.primaryAxisAlignItems = "CENTER"; c.counterAxisAlignItems = "CENTER";
    c.primaryAxisSizingMode = "FIXED"; c.counterAxisSizingMode = "FIXED"; c.fills = []; c.clipsContent = false; return c;
  };
  const iconInst = (name, size, color) => {
    const i = iconOf(name).createInstance(); i.resize(size, size); i.name = "Icon";
    for (const n of i.findAll((x) => "strokes" in x && x.strokes.length)) n.strokes = [paint(color)];
    for (const n of i.findAll((x) => "fills" in x && Array.isArray(x.fills) && x.fills.length && x.type !== "INSTANCE")) n.fills = [paint(color)];
    return i;
  };
  const combine = (h, comps, name, desc, gap = 24) => {
    for (const c of comps) h.appendChild(c);
    const s = figma.combineAsVariants(comps, h); s.name = name; s.description = desc;
    s.layoutMode = "HORIZONTAL"; s.layoutWrap = "WRAP"; s.itemSpacing = gap; s.counterAxisSpacing = gap;
    s.paddingLeft = s.paddingRight = s.paddingTop = s.paddingBottom = 24;
    s.counterAxisAlignItems = "CENTER"; s.cornerRadius = 12;
    s.strokes = [{ type: "SOLID", color: { r: 0.59, g: 0.28, b: 1 } }]; s.dashPattern = [6, 4]; s.strokeWeight = 1;
    s.primaryAxisSizingMode = "AUTO"; s.counterAxisSizingMode = "AUTO";
    made.push(name + " (" + comps.length + ")");
    return s;
  };
  const swapProp = (s, defName) => {
    const key = s.addComponentProperty("Icon", "INSTANCE_SWAP", iconOf(defName).id);
    for (const v of s.children) { const i = v.findOne((n) => n.type === "INSTANCE" && n.name === "Icon"); if (i) i.componentPropertyReferences = { mainComponent: key }; }
  };
  const textProp = (s, prop, def, layerName) => {
    const key = s.addComponentProperty(prop, "TEXT", def);
    for (const v of s.children) { const t = v.findOne((n) => n.type === "TEXT" && n.name === layerName); if (t) t.componentPropertyReferences = { characters: key }; }
  };

  // Avatar: 6 tông × 5 cỡ, thuộc tính Initial (ui.jsx › Avatar)
  if (!hasSet("Avatar")) {
    const h = holder("Avatar");
    const tones = [["Blue", "avatar/blue-bg", "avatar/blue-fg"], ["Amber", "avatar/amber-bg", "avatar/amber-fg"], ["Teal", "avatar/teal-bg", "avatar/teal-fg"],
      ["Violet", "avatar/violet-bg", "avatar/violet-fg"], ["Selected", "avatar/selected-bg", "sidebar/on-frame-active"], ["Frame", "avatar/frame-bg", "sidebar/on-frame"]];
    const comps = [];
    for (const [tone, bg, fg] of tones) for (const size of [22, 28, 32, 36, 40]) {
      const c = comp(`Tone=${tone}, Size=${size}`, size, size); c.fills = [paint(bg)]; c.cornerRadius = size / 2;
      const t = figma.createText(); t.name = "Initial"; t.fontName = { family: "Inter", style: "Semi Bold" }; t.characters = "N";
      t.fontSize = Math.round(size * 0.42); t.fills = [paint(fg)]; c.appendChild(t); comps.push(c);
    }
    const s = combine(h, comps, "Avatar", "ui.jsx › <Avatar name tone size />. Tông màu theo tên; Selected trong mục sidebar đang chọn; Frame trên nền sidebar.", 20); // khoảng cách 20: lệnh dựng xếp mỗi tông một hàng (5 cỡ)
    textProp(s, "Initial", "N", "Initial");
  }
  // Bot Avatar: nền + dấu hiệu do lệnh dựng (dựng lại bên trong mỗi lần chạy)
  if (!hasSet("Bot Avatar")) {
    const h = holder("Bot Avatar");
    const comps = [28, 36].map((size) => { const c = comp("Size=" + size, size, size); c.cornerRadius = size / 2; c.fills = [paint("bot-avatar/bg")]; return c; });
    combine(h, comps, "Bot Avatar", "ui.jsx › <BotAvatar size />: nền Xanh lam KH&CN, dấu hiệu trắng 76%.");
  }
  // Icon Button: Sheet (nền sáng) / Frame (sidebar) × Default, Hover, Pressed; thuộc tính Icon
  if (!hasSet("Icon Button")) {
    const h = holder("Icon Button");
    const spec = { Sheet: { icon: "icon-button/icon", hover: "icon-button/icon-hover", bg: "icon-button/bg-hover", press: "surface/panel-active" },
      Frame: { icon: "sidebar/icon", hover: "sidebar/text", bg: "sidebar/item-bg-hover", press: "sidebar/item-bg-hover" } };
    const comps = [];
    for (const tone of ["Sheet", "Frame"]) for (const state of ["Default", "Hover", "Pressed"]) {
      const t = spec[tone], c = comp(`Tone=${tone}, State=${state}`, 36, 36); c.cornerRadius = 18;
      if (state !== "Default") c.fills = [paint(state === "Hover" ? t.bg : t.press)];
      c.appendChild(iconInst("more", 20, state === "Default" ? t.icon : t.hover)); comps.push(c);
    }
    swapProp(combine(h, comps, "Icon Button", "ui.jsx › <IconButton label tone>: 36×36 (cảm ứng 40), icon 20, bo tròn. Tone=Frame trên sidebar."), "more");
  }
  // Button / Primary: nút chính (đăng nhập)
  if (!hasSet("Button / Primary")) {
    const h = holder("Button / Primary");
    const comps = [];
    for (const state of ["Default", "Hover", "Pressed", "Focus"]) {
      const c = comp("State=" + state, 320, 44); c.itemSpacing = 8; round(c, "xl");
      c.fills = [paint(state === "Hover" ? "button-primary/bg-hover" : state === "Pressed" ? "button-primary/bg-pressed" : "button-primary/bg")];
      if (state === "Focus") { c.strokes = [paint("focus/ring")]; c.strokeWeight = 2; c.strokeAlign = "OUTSIDE"; }
      c.appendChild(iconInst("sign-in", 18, "button-primary/label"));
      const t = figma.createText(); t.name = "Label"; t.fontName = { family: "Inter", style: "Semi Bold" }; t.characters = "Đăng nhập";
      t.fontSize = 15; t.lineHeight = { unit: "PIXELS", value: 20 }; t.fills = [paint("button-primary/label")]; c.appendChild(t);
      await t.setTextStyleIdAsync(TS["Label/Button"].id);
      comps.push(c);
    }
    textProp(combine(h, comps, "Button / Primary", "Welcome.jsx › nút Đăng nhập: cao 44, bo rounded-xl, chữ Label/Button."), "Label", "Đăng nhập", "Label");
  }
  // Round Button: nút tròn trong ô soạn tin (đính kèm, micro, gửi)
  if (!hasSet("Round Button")) {
    const h = holder("Round Button");
    const comps = [];
    for (const type of ["Ghost", "Send"]) for (const state of ["Default", "Hover", "Pressed"]) {
      const c = comp(`Type=${type}, State=${state}`, 40, 40); c.cornerRadius = 20;
      if (type === "Ghost") { if (state !== "Default") c.fills = [paint(state === "Hover" ? "composer/icon-bg-hover" : "surface/panel-active")]; }
      else c.fills = [paint(state === "Default" ? "composer/send-bg" : state === "Hover" ? "composer/send-bg-hover" : "button-primary/bg-pressed")];
      c.appendChild(iconInst(type === "Send" ? "send" : "attach", 20, type === "Send" ? "composer/send-icon" : state === "Default" ? "composer/icon" : "composer/icon-hover"));
      comps.push(c);
    }
    swapProp(combine(h, comps, "Round Button", "Composer.jsx › nút tròn 40: Ghost (đính kèm, micro), Send (nút gửi, hiện khi đã gõ)."), "attach");
  }
  // Scroll Button: nút "Lên đầu hội thoại"
  if (!hasSet("Scroll Button")) {
    const h = holder("Scroll Button");
    const comps = [];
    for (const state of ["Default", "Hover", "Focus", "Disabled"]) {
      const c = comp("State=" + state, 36, 36); c.cornerRadius = 18; c.fills = [paint("scroll-button/bg")];
      c.strokes = [paint("scroll-button/border")]; c.strokeWeight = 1; c.strokeAlign = "INSIDE";
      if (state === "Focus") { c.strokes = [paint("focus/ring")]; c.strokeWeight = 2; c.strokeAlign = "OUTSIDE"; }
      if (state === "Disabled") c.opacity = 0.4;
      await c.setEffectStyleIdAsync(FX["Shadow/Floating button"].id);
      c.appendChild(iconInst("chevron-up", 18, state === "Hover" ? "scroll-button/icon-hover" : "scroll-button/icon")); comps.push(c);
    }
    combine(h, comps, "Scroll Button", "ChatPane.jsx › <ScrollButton>: 36 tròn, viền 3:1, bóng nổi; mờ khi đã ở đầu hội thoại.");
  }
  return made;
}

// ---------- Tự kiểm tra ----------
// ---------- Bản tối của cả design system, cùng trang ----------
// Gói Figma chỉ cho 1 mode mỗi bộ biến, nên không chuyển Light/Dark bằng mode được. Thay vào đó:
//  1. Hai bộ biến riêng "GeoAgent / Alias Dark" và "GeoAgent / Component Dark" (cùng tên biến với bản sáng),
//     trỏ về màu gốc bản tối theo file token (giống light-dark() trong src/tokens.css).
//  2. Khung "GeoAgent DS · Dark" = bản sao của "GeoAgent DS", đặt bên phải. Mọi component trong bản sao được thay bằng
//     instance của component gốc: thư viện không bị nhân đôi, sửa component gốc thì bản tối cập nhật theo.
//  3. Mọi màu gắn biến trong bản sao (kể cả bên trong instance) được gắn lại sang biến bản tối cùng tên.
// Chạy lại mỗi lần: khung cũ bị xóa và dựng lại từ bản sáng mới nhất.
const DARK_FRAME = "GeoAgent DS · Dark";
const DARK_COL = { alias: "GeoAgent / Alias Dark", component: "GeoAgent / Component Dark" };

// Hai bộ biến bản tối (Alias Dark, Component Dark), cùng tên biến với bản sáng. Dùng cho khung bản tối,
// và thay cho mode Dark khi gói Figma không cho thêm mode.
async function syncDarkCollections() {
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const all = await figma.variables.getLocalVariablesAsync();
  const inCol = (c) => (c ? Object.fromEntries(all.filter((v) => v.variableCollectionId === c.id).map((v) => [v.name, v])) : {});
  const P = inCol(findCol(cols, "global")), A = inCol(findCol(cols, "alias")), C = inCol(findCol(cols, "component"));
  const ensureCol = (name) => {
    let c = cols.find((x) => x.name === name);
    if (!c) { c = figma.variables.createVariableCollection(name); c.renameMode(c.modes[0].modeId, "Dark"); log.push("+ bộ " + name); }
    return c;
  };
  const ad = ensureCol(DARK_COL.alias), cd = ensureCol(DARK_COL.component);
  const AD = inCol(ad), CD = inCol(cd);
  const adm = ad.modes[0].modeId, cdm = cd.modes[0].modeId;
  const darkColor = {}; // tên alias → màu tối (để lưu trong paint, phòng khi liên kết biến không phân giải)
  for (const info of TOKEN_DATA.semantic) {
    const p = P[info.dark];
    if (!p) continue;
    let v = AD[info.name];
    if (!v) { v = figma.variables.createVariable(info.name, ad, "COLOR"); AD[info.name] = v; }
    v.setValueForMode(adm, { type: "VARIABLE_ALIAS", id: p.id });
    v.scopes = A[info.name] ? A[info.name].scopes : ["ALL_FILLS"];
    v.description = info.desc + " · bản tối → " + info.dark + ". Dùng cho khung " + DARK_FRAME + ".";
    v.setVariableCodeSyntax("WEB", "var(" + info.css + ")");
    const row = PRIMITIVES.find((r) => r[0] === info.dark);
    if (row) darkColor[info.name] = rgbOf(row[1]);
  }
  for (const info of TOKEN_DATA.component || []) {
    const target = AD[info.alias];
    if (!target) continue;
    let v = CD[info.name];
    if (!v) { v = figma.variables.createVariable(info.name, cd, "COLOR"); CD[info.name] = v; }
    v.setValueForMode(cdm, { type: "VARIABLE_ALIAS", id: target.id });
    v.scopes = C[info.name] ? C[info.name].scopes : ["ALL_FILLS"];
    v.description = info.desc + " · bản tối, trỏ về " + info.alias + " (" + DARK_COL.alias + ").";
    v.setVariableCodeSyntax("WEB", "var(" + info.css + ")");
  }
  // Biến tối đã bỏ khỏi file token
  const keepA = new Set(TOKEN_DATA.semantic.map((s) => s.name)), keepC = new Set((TOKEN_DATA.component || []).map((c) => c.name));
  for (const [n, v] of Object.entries(AD)) if (!keepA.has(n)) { v.remove(); delete AD[n]; }
  for (const [n, v] of Object.entries(CD)) if (!keepC.has(n)) { v.remove(); delete CD[n]; }
  return { A, C, AD, CD, darkColor };
}

async function buildDarkCopy(page, root) {
  // 1. Bộ biến tối
  const { A, C, AD, CD, darkColor } = await syncDarkCollections();
  // Biến sáng (id) → biến tối cùng tên + màu tối
  const swap = {};
  for (const [n, v] of Object.entries(A)) if (AD[n]) swap[v.id] = { v: AD[n], c: darkColor[n] };
  for (const [n, v] of Object.entries(C)) {
    const alias = (TOKEN_DATA.component || []).find((c) => c.name === n)?.alias;
    if (CD[n]) swap[v.id] = { v: CD[n], c: darkColor[alias] };
  }

  // 2. Bản sao (xóa bản cũ trước)
  for (const old of page.children.filter((n) => n.name === DARK_FRAME)) old.remove();
  const mains = (r) => r.findAll((n) => n.type === "COMPONENT_SET" || (n.type === "COMPONENT" && n.parent.type !== "COMPONENT_SET"));
  const origComps = mains(root);
  const copy = root.clone();
  copy.name = DARK_FRAME;
  copy.x = root.x + root.width + 400;
  copy.y = root.y;
  const copyComps = mains(copy);
  if (copyComps.length !== origComps.length) throw new Error("Bản tối: số component sao chép (" + copyComps.length + ") khác bản gốc (" + origComps.length + ")");
  const toOrig = new Map(); // component trong bản sao → component gốc (cả biến thể)
  copyComps.forEach((c, i) => {
    const o = origComps[i];
    toOrig.set(c.id, o);
    if (c.type === "COMPONENT_SET") c.children.forEach((v, j) => { if (o.children[j]) toOrig.set(v.id, o.children[j]); });
  });
  // Instance ngoài component (mẫu ghép, ô tài liệu) mà trỏ vào component bản sao: trỏ lại về component gốc
  // Lọc ra instance cấp ngoài TRƯỚC khi đổi: đổi một instance thì lớp bên trong nó được dựng lại,
  // node con đã lấy từ trước không còn tồn tại (lỗi "in get_parent … does not exist").
  const insideMainOrInstance = (n) => { for (let p = n.parent; p && p !== copy; p = p.parent) if (p.type === "INSTANCE" || p.type === "COMPONENT" || p.type === "COMPONENT_SET") return true; return false; };
  const topInstances = copy.findAllWithCriteria({ types: ["INSTANCE"] }).filter((i) => !insideMainOrInstance(i));
  for (const inst of topInstances) {
    if (inst.removed) continue;
    const mc = await inst.getMainComponentAsync();
    const o = mc && toOrig.get(mc.id);
    if (o) inst.swapComponent(o);
  }
  // Thay component bản sao bằng instance của component gốc, giữ đúng chỗ
  let replaced = 0;
  for (let i = 0; i < copyComps.length; i++) {
    const c = copyComps[i], o = origComps[i];
    if (c.removed) continue;
    const parent = c.parent, idx = parent.children.indexOf(c);
    let rep;
    if (c.type === "COMPONENT_SET") {
      rep = figma.createFrame();
      rep.name = c.name; rep.fills = []; rep.clipsContent = false;
      rep.resize(Math.max(1, c.width), Math.max(1, c.height));
      c.children.forEach((v, j) => {
        if (!o.children[j]) return;
        const inst = o.children[j].createInstance();
        rep.appendChild(inst);
        inst.x = v.x; inst.y = v.y;
      });
    } else {
      rep = o.createInstance();
    }
    parent.insertChild(idx, rep);
    const auto = "layoutMode" in parent && parent.layoutMode !== "NONE";
    if (!auto) { rep.x = c.x; rep.y = c.y; }
    else if (c.layoutPositioning === "ABSOLUTE") { rep.layoutPositioning = "ABSOLUTE"; rep.x = c.x; rep.y = c.y; }
    else {
      try { if (c.layoutSizingHorizontal === "FILL") rep.layoutSizingHorizontal = "FILL"; } catch (e) {}
      try { if (c.layoutSizingVertical === "FILL") rep.layoutSizingVertical = "FILL"; } catch (e) {}
    }
    c.remove();
    replaced++;
  }

  // 3. Gắn lại màu sang biến bản tối
  const texts = copy.findAllWithCriteria({ types: ["TEXT"] });
  const fontKeys = new Set(), fonts = [];
  for (const t of texts) {
    if (!t.characters.length) continue;
    for (const f of t.getRangeAllFontNames(0, t.characters.length)) { const k = f.family + "|" + f.style; if (!fontKeys.has(k)) { fontKeys.add(k); fonts.push(f); } }
  }
  const missingFonts = new Set();
  for (const f of fonts) { try { await figma.loadFontAsync(f); } catch (e) { missingFonts.add(f.family + "|" + f.style); } }
  let rebound = 0;
  // Gradient: điểm dừng trùng màu sáng của một vai trò nền thì đổi sang màu tối của vai trò đó
  const key = (c) => [c.r, c.g, c.b].map((x) => Math.round(x * 255)).join(",");
  const gradMap = {};
  for (const alias of ["surface/canvas", "surface/surface", "sidebar/frame"]) {
    const k = key(aliasRgb(alias)); if (!(k in gradMap)) gradMap[k] = aliasRgb(alias, "dark");
  }
  const darkGradient = (p) => {
    let hit = false;
    const stops = p.gradientStops.map((st) => { const d = gradMap[key(st.color)]; if (!d) return st; hit = true; return { position: st.position, color: { r: d.r, g: d.g, b: d.b, a: st.color.a } }; });
    return hit ? Object.assign({}, p, { gradientStops: stops }) : null;
  };
  const darken = (paints) => {
    if (!Array.isArray(paints)) return null;
    let changed = false;
    const out = paints.map((p) => {
      if (p.type && p.type.indexOf("GRADIENT") === 0) { const g = darkGradient(p); if (g) { changed = true; rebound++; return g; } return p; }
      const s = p.boundVariables?.color?.id && swap[p.boundVariables.color.id];
      if (!s) return p;
      changed = true; rebound++;
      const base = { type: "SOLID", color: s.c ? { r: s.c.r, g: s.c.g, b: s.c.b } : p.color, opacity: p.opacity == null ? 1 : p.opacity, visible: p.visible !== false };
      return figma.variables.setBoundVariableForPaint(base, "color", s.v);
    });
    return changed ? out : null;
  };
  for (const n of [copy, ...copy.findAll(() => true)]) {
    if (n.type === "TEXT" && n.fills === figma.mixed) {
      if (n.getRangeAllFontNames(0, n.characters.length).some((f) => missingFonts.has(f.family + "|" + f.style))) continue;
      for (const seg of n.getStyledTextSegments(["fills"])) { const f = darken(seg.fills); if (f) n.setRangeFills(seg.start, seg.end, f); }
    } else if ("fills" in n) {
      const f = darken(n.fills); if (f) n.fills = f;
    }
    if ("strokes" in n) { const s = darken(n.strokes); if (s) n.strokes = s; }
  }
  // Nền khung ngoài cùng là nền trang tối (#1C1210), kể cả khi khung gốc dùng màu chưa gắn biến
  const canvas = AD["surface/canvas"];
  if (canvas) {
    const c = darkColor["surface/canvas"] || { r: 0, g: 0, b: 0 };
    copy.fills = [figma.variables.setBoundVariableForPaint({ type: "SOLID", color: { r: c.r, g: c.g, b: c.b } }, "color", canvas)];
  }
  // Màu chưa gắn biến (dựng tay/MCP từ trước) không tự đổi sang tối được: đếm để biết còn bao nhiêu chỗ cần gắn biến
  let raw = 0;
  for (const n of copy.findAll(() => true)) {
    for (const key of ["fills", "strokes"]) {
      const ps = key in n ? n[key] : null;
      if (Array.isArray(ps)) raw += ps.filter((p) => p.type === "SOLID" && p.visible !== false && !p.boundVariables?.color).length;
    }
  }
  log.push("+ " + DARK_FRAME + ": " + replaced + " component → instance, " + rebound + " màu gắn biến tối" + (raw ? ", " + raw + " màu chưa gắn biến giữ nguyên" : ""));
}

async function qa(page, root, vars) {
  const out = [];
  const fail = (group, msg) => out.push("✗ [" + group + "] " + msg);
  const pass = (group, msg) => out.push("✓ [" + group + "] " + msg);
  const path = (n) => { const p = []; let x = n; while (x && x !== root && p.length < 5) { p.unshift(x.name); x = x.parent; } return p.join(" › "); };
  const byId = {};
  for (const v of vars) byId[v.id] = v;

  // 1. Đủ thành phần
  const cols = await figma.variables.getLocalVariableCollectionsAsync();
  const colN = (n) => { const c = cols.find((x) => x.name === n); return c ? c.variableIds.length : 0; };
  const semCol = findCol(cols, "alias"), primCol = findCol(cols, "global"), compCol = findCol(cols, "component");
  (colN(COL.global.name) === PRIMITIVES.length ? pass : fail)("Token", "Tầng 1 Global: " + colN(COL.global.name) + " màu (cần " + PRIMITIVES.length + ")");
  (colN(COL.alias.name) === Object.keys(SEMANTIC_TO_PRIMITIVE).length ? pass : fail)("Token", "Tầng 2 Alias: " + colN(COL.alias.name) + " biến (cần " + Object.keys(SEMANTIC_TO_PRIMITIVE).length + ")");
  const compNeed = (TOKEN_DATA.component || []).length;
  (colN(COL.component.name) === compNeed ? pass : fail)("Token", "Tầng 3 Component: " + colN(COL.component.name) + " biến (cần " + compNeed + ")");
  const aliasIds = new Set(semCol ? semCol.variableIds : []);
  const compBad = vars.filter((v) => compCol && v.variableCollectionId === compCol.id).filter((v) => { const x = Object.values(v.valuesByMode)[0]; return !(x && x.type === "VARIABLE_ALIAS" && aliasIds.has(x.id)); });
  (compBad.length ? fail : pass)("Token", compBad.length ? "Component chưa trỏ về alias: " + compBad.map((v) => v.name).slice(0, 6).join(", ") : "Mọi biến Component đều trỏ về Alias");
  { const need = ["full", ...(TOKEN_DATA.radius || []).map((r) => r[0])]; const have = new Set(vars.filter((v) => v.name.indexOf("radius/") === 0).map((v) => v.name.slice(7)));
    const miss = need.filter((k) => !have.has(k)); (miss.length ? fail : pass)("Token", "Bo góc: " + (need.length - miss.length) + "/" + need.length + " biến" + (miss.length ? " (thiếu " + miss.join(", ") + ")" : "")); }
  const primIds = new Set(primCol ? primCol.variableIds : []);
  const notAlias = vars.filter((v) => semCol && v.variableCollectionId === semCol.id && v.resolvedType === "COLOR").filter((v) => { const x = Object.values(v.valuesByMode)[0]; return !(x && x.type === "VARIABLE_ALIAS" && primIds.has(x.id)); });
  (notAlias.length ? fail : pass)("Token", notAlias.length ? "Semantic còn mã màu cứng: " + notAlias.map((v) => v.name).slice(0, 8).join(", ") : "Mọi biến semantic đều là alias của primitive");
  const visibleP = vars.filter((v) => primIds.has(v.id) && v.scopes.length);
  (visibleP.length ? fail : pass)("Token", visibleP.length ? "Primitive chưa ẩn khỏi bộ chọn: " + visibleP.map((v) => v.name).join(", ") : "Primitive đã ẩn khỏi bộ chọn màu");
  let direct = 0;
  for (const n of root.findAll((x) => "fills" in x || "strokes" in x)) {
    if (n.parent && n.parent.name && /^Family /.test(n.parent.name)) continue;
    if (n.name === "Swatch" && n.parent && n.parent.parent && /^Family /.test(n.parent.parent.name)) continue; // ô mẫu của bảng primitive
    for (const key of ["fills", "strokes"]) {
      const arr = Array.isArray(n[key]) ? n[key] : [];
      for (const p of arr) if (p.boundVariables && p.boundVariables.color && primIds.has(p.boundVariables.color.id)) { direct++; if (direct <= 5) fail("Token", "Gắn thẳng vào primitive: " + path(n)); }
    }
  }
  if (!direct) pass("Token", "Không node nào gắn thẳng vào primitive (chỉ qua semantic)");
  // Mode Dark
  if (DARK_STATUS.modeId) {
    const sem2 = findCol(cols, "alias");
    const darkId = DARK_STATUS.modeId;
    const missing = vars.filter((v) => sem2 && v.variableCollectionId === sem2.id && v.resolvedType === "COLOR").filter((v) => { const x = v.valuesByMode[darkId]; return !(x && x.type === "VARIABLE_ALIAS" && primIds.has(x.id)); });
    (missing.length ? fail : pass)("Token", missing.length ? "Mode Dark còn biến chưa trỏ về màu gốc: " + missing.map((v) => v.name).slice(0, 6).join(", ") : "Mode Dark: mọi biến vai trò trỏ về màu gốc của giao diện tối");
  } else {
    out.push("• [Token] Chưa có mode Dark trong Figma" + (DARK_STATUS.error ? " (" + DARK_STATUS.error + ")" : "") + ". Bản tối vẫn có trong code và trong tokens.json xuất từ plugin.");
  }
  if (DARK_STATUS.error && DARK_STATUS.modeId) out.push("• [Token] " + DARK_STATUS.error);
  const fb = vars.find((v) => v.name === "avatar/frame-bg" && semCol && v.variableCollectionId === semCol.id); const fbv = fb && (await resolveColor(fb));
  (fbv && Math.abs(fbv.a - 0.16) < 0.01 ? pass : fail)("Nền tảng", "avatar/frame-bg giữ độ trong suốt 16%" + (fbv ? " (a=" + fbv.a.toFixed(2) + ")" : ""));
  const nTs = (await figma.getLocalTextStylesAsync()).length; (nTs >= 14 ? pass : fail)("Nền tảng", nTs + " kiểu chữ (cần 14)");
  const nFx = (await figma.getLocalEffectStylesAsync()).length; (nFx >= 5 ? pass : fail)("Nền tảng", nFx + " đổ bóng (cần 5, gồm bóng ngăn kéo)");
  const iconSets = root.findAll((n) => n.type === "COMPONENT_SET" && n.name === ICON_SET);
  const nIcons = iconSets.length === 1 ? iconSets[0].children.filter((n) => n.name.indexOf("Icon=") === 0).length : 0;
  const iconNames = iconSets.length === 1 ? new Set(iconSets[0].children.map((n) => n.name.replace("Icon=", ""))) : new Set();
  const iconMissing = Object.keys(ICON_ALL).filter((n) => !iconNames.has(n));
  (iconSets.length === 1 ? pass : fail)("Icon", "Bộ icon " + ICON_SET + ": " + iconSets.length + " bộ trong khung GeoAgent DS (cần 1)");
  (iconMissing.length ? fail : pass)("Icon", nIcons + " icon là biến thể" + (iconMissing.length ? ", thiếu " + iconMissing.length + " icon của web: " + iconMissing.slice(0, 8).join(", ") : ", đủ " + Object.keys(ICON_ALL).length + " icon của web"));
  const looseIcons = root.findAll((n) => n.type === "COMPONENT" && n.name.indexOf("Icon/") === 0).length;
  (looseIcons === 0 ? pass : fail)("Icon", looseIcons ? looseIcons + " icon còn là component lẻ, chưa vào bộ" : "Không còn icon lẻ ngoài bộ");
  // Bot Avatar: nền gắn brand/brand-mark, bên trong đúng một instance Icon=assistant đang hiện, màu gold
  for (const ba of root.findAll((n) => n.type === "COMPONENT_SET" && n.name === "Bot Avatar")) {
    const bad = [];
    let okInfo = "";
    for (const v of ba.children) {
      const bgId = v.fills?.[0]?.boundVariables?.color?.id;
      const inst = v.findOne((n) => n.type === "INSTANCE");
      const mc = inst && (await inst.getMainComponentAsync());
      const glyph = inst && inst.findOne((n) => ("fills" in n && n.fills.length) || ("strokes" in n && n.strokes.length));
      const paintOf = glyph && ((glyph.fills && glyph.fills[0]) || (glyph.strokes && glyph.strokes[0]));
      const glyphId = paintOf?.boundVariables?.color?.id;
      const why = [];
      const hex = (c) => c && typeof c === "object" && "r" in c ? hexStr(c) : String(c && c.type ? c.type : c);
      // Màu Figma thật sự dùng cho nút này (theo mode đang áp), và màu lưu trong paint (hiện khi liên kết hỏng)
      let shown = null;
      try { shown = byId[bgId] ? byId[bgId].resolveForConsumer(v).value : null; } catch (e) { shown = "lỗi phân giải: " + e.message; }
      const stored = v.fills?.[0]?.color;
      const col = byId[bgId] ? (cols.find((c) => c.id === byId[bgId].variableCollectionId)?.name || "bộ đã xóa") : "";
      if (!["bot-avatar/bg", "brand/brand-mark"].includes(byId[bgId]?.name)) why.push("nền " + (byId[bgId]?.name || "không gắn biến"));
      else if (shown && typeof shown === "object" && shown.r < 0.1 && shown.g < 0.1 && shown.b < 0.1) why.push("nền " + byId[bgId].name + " (" + col + ") phân giải ra " + hex(shown) + ", màu lưu " + hex(stored));
      if (!inst || !inst.visible) why.push("không có dấu hiệu");
      else if (mc?.name !== "Icon=assistant") why.push("dấu hiệu là " + (mc ? mc.name : "instance mất component gốc"));
      if (inst && !["bot-avatar/icon", "brand/mark-glyph"].includes(byId[glyphId]?.name)) why.push("màu dấu hiệu " + (byId[glyphId]?.name || "không gắn biến"));
      if (why.length) bad.push(v.name + ": " + why.join(", "));
      else okInfo = byId[bgId].name + " → " + hex(shown);
    }
    (bad.length ? fail : pass)("Component", bad.length ? "Bot Avatar lỗi: " + bad.join("; ") : "Bot Avatar: nền " + okInfo + ", dấu hiệu Icon=assistant màu trắng");
  }
  const EXPECT = { "Icon Button": 6, "Button / Primary": 4, "Round Button": 6, "Scroll Button": 4, "Avatar": 30, "Bot Avatar": 2, "Conversation Item": 6, "Search Field": 3, "Menu Item": 4, "Chat Header": 2, "Composer": 5, "Status Message": 2, "Dialog": 2 };
  for (const gone of ["Filter Tab", "Language Select"]) {
    const k = root.findAll((n) => n.type === "COMPONENT_SET" && n.name === gone).length;
    (k === 0 ? pass : fail)("Component", gone + (k ? ": vẫn còn, cần xóa (app không dùng nữa)" : ": đã bỏ (app không dùng nữa)"));
  }
  for (const name of Object.keys(EXPECT)) {
    const sets = root.findAll((n) => n.type === "COMPONENT_SET" && n.name === name);
    if (sets.length !== 1) { fail("Component", name + ": có " + sets.length + " bộ (cần 1)"); continue; }
    const k = sets[0].children.length;
    (k === EXPECT[name] ? pass : fail)("Component", name + ": " + k + " biến thể (cần " + EXPECT[name] + ")");
  }
  for (const name of ["Message / User", "Message / Bot", "Typing Indicator", "Data Table", "Filter Bar", "Menu / Filter", "Menu / Conversation", "Menu / Account", "Answer Footer", "Empty State"]) {
    const k = root.findAll((n) => n.type === "COMPONENT" && n.name === name).length;
    (k === 1 ? pass : fail)("Component", name + ": " + k + " (cần 1)");
  }
  for (const name of ["Đăng nhập", "Sidebar", "Màn chat (máy tính)"]) {
    (root.findOne((n) => n.name === name) ? pass : fail)("Mẫu ghép", name);
  }
  // Điện thoại: đủ 3 màn, rộng 375, không phần tử nào tràn ngang (trừ lớp phủ/ngăn kéo cố ý nằm trên)
  for (const name of ["Mobile / Login", "Mobile / Chat", "Mobile / Drawer open"]) {
    const f = root.findOne((n) => n.type === "FRAME" && n.name === name);
    if (!f) { fail("Điện thoại", "Thiếu " + name); continue; }
    const fb = f.absoluteBoundingBox; let wide = 0;
    // Chỉ xét node thật sự hiện: bỏ cả node nằm trong khung đang ẩn (vd. đoạn trích khi Reply = false;
    // khung ẩn không được auto layout co lại nên chữ bên trong giữ bề rộng cũ, không phải lỗi hiển thị)
    const shown = (x) => { for (let p = x; p && p !== f; p = p.parent) if (!p.visible) return false; return true; };
    for (const n of f.findAll(shown)) {
      const b = n.absoluteBoundingBox; if (!b) continue;
      if (b.x < fb.x - 1 || b.x + b.width > fb.x + fb.width + 1) { wide++; if (wide <= 3) fail("Điện thoại", name + ": tràn ngang " + path(n)); }
    }
    if (!wide) pass("Điện thoại", name + ": " + Math.round(f.width) + " × " + Math.round(f.height) + ", không tràn ngang");
  }

  // 2. Node lẻ ngoài khung chính
  const strays = page.children.filter((n) => n !== root && n.name !== DARK_FRAME);

  // 3a. Bản tối: có đủ, không chứa component gốc (chỉ instance), không còn màu gắn biến bản sáng
  const darks = page.children.filter((n) => n.name === DARK_FRAME);
  if (darks.length !== 1) fail("Bản tối", "Có " + darks.length + " khung " + DARK_FRAME + " (cần 1)");
  else {
    const d = darks[0];
    const comps = d.findAllWithCriteria({ types: ["COMPONENT", "COMPONENT_SET"] }).length;
    const lightCols = new Set(cols.filter((c) => c.name === COL.alias.name || c.name === COL.component.name).map((c) => c.id));
    let lightLeft = 0;
    const seen = (paints) => { if (Array.isArray(paints)) for (const p of paints) { const id = p.boundVariables?.color?.id; if (id && byId[id] && lightCols.has(byId[id].variableCollectionId)) lightLeft++; } };
    for (const n of [d, ...d.findAll(() => true)]) { if ("fills" in n) seen(n.fills); if ("strokes" in n) seen(n.strokes); }
    (comps === 0 ? pass : fail)("Bản tối", comps ? comps + " component gốc bị nhân đôi trong bản tối" : "Bản tối chỉ dùng instance của component gốc (không nhân đôi thư viện)");
    (lightLeft === 0 ? pass : fail)("Bản tối", lightLeft ? lightLeft + " màu trong bản tối còn gắn biến bản sáng" : "Mọi màu gắn biến trong bản tối đều trỏ về bộ " + DARK_COL.alias + " / " + DARK_COL.component);
  }
  (strays.length === 0 ? pass : fail)("Trang", strays.length ? "Node nằm ngoài khung GeoAgent DS: " + strays.map((n) => n.type + " " + n.name).slice(0, 8).join(", ") : "Không có node lẻ");

  // 3. Biến thể chồng lên nhau trong bộ
  let overlaps = 0;
  for (const s of root.findAll((n) => n.type === "COMPONENT_SET")) {
    const ch = s.children;
    for (let i = 0; i < ch.length; i++) for (let j = i + 1; j < ch.length; j++) {
      const a = ch[i], b = ch[j];
      if (a.x < b.x + b.width - 1 && b.x < a.x + a.width - 1 && a.y < b.y + b.height - 1 && b.y < a.y + a.height - 1) { overlaps++; if (overlaps <= 5) fail("Bố cục", "Chồng nhau: " + s.name + " › " + a.name + " / " + b.name); }
    }
  }
  if (!overlaps) pass("Bố cục", "Không có biến thể chồng nhau");

  // 4. Chữ tràn khỏi khung cha
  const texts = root.findAll((n) => n.type === "TEXT" && n.visible);
  let overflow = 0;
  for (const t of texts) {
    const p = t.parent; const a = t.absoluteBoundingBox, b = p && p.absoluteBoundingBox;
    if (!a || !b || p.type === "GROUP") continue;
    if (a.x < b.x - 1 || a.y < b.y - 1 || a.x + a.width > b.x + b.width + 1 || a.y + a.height > b.y + b.height + 1) { overflow++; if (overflow <= 8) fail("Chữ", "Tràn khung: " + path(t) + " \"" + t.characters.slice(0, 30) + "\""); }
  }
  if (!overflow) pass("Chữ", texts.length + " ô chữ, không ô nào tràn khung");

  // 5. Tương phản chữ (WCAG: 4.5:1 chữ thường, 3:1 chữ lớn)
  const solid = async (p) => {
    if (!p || p.type !== "SOLID" || p.visible === false) return null;
    let c = p.color;
    if (p.boundVariables && p.boundVariables.color) {
      const v = byId[p.boundVariables.color.id] || (await figma.variables.getVariableByIdAsync(p.boundVariables.color.id));
      if (v) c = await resolveColor(v);
    }
    // Độ trong suốt có thể nằm ở lớp tô (opacity) hoặc trong giá trị biến (kênh a)
    return { c: { r: c.r, g: c.g, b: c.b }, o: (p.opacity == null ? 1 : p.opacity) * (c.a == null ? 1 : c.a) };
  };
  const lum = (c) => { const f = (x) => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const mix = (fg, bg, o) => ({ r: fg.r * o + bg.r * (1 - o), g: fg.g * o + bg.g * (1 - o), b: fg.b * o + bg.b * (1 - o) });
  const bgOf = async (t) => {
    const tb = t.absoluteBoundingBox; let x = t.parent; let over = null;
    while (x && x.type !== "PAGE") {
      const fills = "fills" in x && Array.isArray(x.fills) ? x.fills.filter((f) => f.visible !== false) : [];
      const top = fills[fills.length - 1];
      if (top && top.type === "GRADIENT_LINEAR" && top.gradientStops.length === 4) {
        const bb = x.absoluteBoundingBox; const rel = (tb.y + tb.height / 2 - bb.y) / bb.height;
        const base = rel < top.gradientStops[1].position ? top.gradientStops[0].color : top.gradientStops[3].color;
        return over ? mix(over.c, base, over.o) : base;
      }
      if (top && top.type === "SOLID") {
        const s = await solid(top);
        if (s.o >= 0.99) return over ? mix(over.c, s.c, over.o) : s.c;
        if (!over) over = s; // lớp bán trong suốt: trộn với nền bên dưới
      }
      x = x.parent;
    }
    return { r: 1, g: 1, b: 1 };
  };
  let low = 0, checked = 0;
  for (const t of texts) {
    if (!t.characters.trim() || t.fills === figma.mixed) continue;
    const f = await solid(t.fills[0]); if (!f) continue;
    const bg = await bgOf(t); const fg = f.o < 1 ? mix(f.c, bg, f.o) : f.c;
    const L1 = lum(fg), L2 = lum(bg); const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const size = t.fontSize === figma.mixed ? 14 : t.fontSize;
    const bold = t.fontName !== figma.mixed && /Bold|Semi/.test(t.fontName.style);
    const need = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
    checked++;
    if (ratio < need - 0.01) { low++; if (low <= 8) fail("Tương phản", ratio.toFixed(2) + ":1 < " + need + " — " + path(t) + " \"" + t.characters.slice(0, 24) + "\""); }
  }
  if (!low) pass("Tương phản", checked + " ô chữ đạt 4.5:1 (chữ lớn 3:1)");

  // 6. Màu chưa gắn biến trong component
  let raw = 0;
  for (const n of root.findAll((x) => (x.type === "COMPONENT" || x.type === "INSTANCE" || x.type === "FRAME" || x.type === "TEXT" || x.type === "VECTOR" || x.type === "ELLIPSE" || x.type === "RECTANGLE") && !!x.parent && (x.parent.type === "COMPONENT" || x.parent.type === "COMPONENT_SET" || (x.parent.parent && (x.parent.parent.type === "COMPONENT")) ))) {
    const fills = Array.isArray(n.fills) ? n.fills : [];
    for (const p of fills) if (p.type === "SOLID" && p.visible !== false && !(p.boundVariables && p.boundVariables.color)) { raw++; if (raw <= 6) fail("Biến", "Màu cứng: " + path(n)); }
  }
  if (!raw) pass("Biến", "Màu trong component đều gắn biến");

  // 7. Kiểu chữ chưa gắn (chữ trong component)
  const unstyled = root.findAll((n) => n.type === "TEXT" && n.textStyleId === "" && !!n.parent && (n.parent.type === "COMPONENT" || (n.parent.parent && n.parent.parent.type === "COMPONENT"))).length;
  out.push((unstyled ? "• " : "✓ ") + "[Chữ] " + unstyled + " ô chữ trong component dùng cỡ chữ riêng, không gắn kiểu chữ (Avatar, menu, chân câu trả lời: cố ý theo code)");

  const bad = out.filter((l) => l[0] === "✗").length;
  out.unshift("GeoAgent DS — tự kiểm tra: " + (bad ? bad + " lỗi" : "đạt tất cả") + "\n" + log.join(" · ") + "\n");
  return out.join("\n");
}

const showReport = (text, tokens) => {
  const esc = text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const tokenJs = JSON.stringify(tokens || "").replace(/</g, "\\u003c");
  figma.showUI(
    `<style>body{font:12px/1.5 Inter,system-ui,sans-serif;margin:0;padding:12px;color:#1d1416}
     textarea{width:100%;height:330px;box-sizing:border-box;font:12px/1.5 ui-monospace,Consolas,monospace;border:1px solid #d9cdc8;border-radius:8px;padding:8px}
     .row{display:flex;gap:8px;margin-top:10px}button{font:600 13px Inter,system-ui;border-radius:8px;padding:8px 14px;border:1px solid #958884;background:#fff;cursor:pointer}
     button.p{background:#0b4fa8;border-color:#0b4fa8;color:#fff}button:focus-visible{outline:2px solid #1a5fd6;outline-offset:2px}</style>
     <textarea id="r" readonly>${esc}</textarea>
     <div class="row"><button class="p" id="c">Sao chép báo cáo</button><button id="t" ${tokens ? "" : "disabled"}>Tải tokens.json</button><button id="x">Đóng</button><span id="s" role="status"></span></div>
     <script>
       const r=document.getElementById('r');
       const TOKENS=${tokenJs};
       document.getElementById('t').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([TOKENS],{type:'application/json'}));a.download='geoagent.tokens.json';document.body.appendChild(a);a.click();a.remove();document.getElementById('s').textContent='Chép đè vào tokens/geoagent.tokens.json rồi chạy npm run tokens';};
       document.getElementById('c').onclick=()=>{r.select();document.execCommand('copy');document.getElementById('s').textContent='Đã sao chép';};
       document.getElementById('x').onclick=()=>parent.postMessage({pluginMessage:'close'},'*');
     </script>`,
    { width: 560, height: 420, title: "Sở KH&CN DS — báo cáo" }
  );
  figma.ui.onmessage = (m) => { if (m === "close") figma.closePlugin(); };
};

const errText = (e) => (e && e.message ? e.message : String(e));
const runSync = () => syncVariables()
  .then(async (text) => showReport(text, await exportTokens()))
  .catch((e) => showReport("Lỗi: " + errText(e)));

// Có khung "GeoAgent DS" (trang "GeoAgent Design System", hoặc trang đầu) thì dựng tiếp trên đó
async function hasDsFrame() {
  const page = figma.root.children.find((p) => p.name === DS_PAGE) || figma.root.children[0];
  await page.loadAsync();
  return !!page.findOne((n) => n.type === "FRAME" && n.name === DS_FRAME);
}

(async () => {
  if (figma.command === "variables") return runSync();
  if (figma.command === "relink") return relinkComponents().then((text) => showReport(text)).catch((e) => showReport("Lỗi: " + errText(e)));
  if (figma.command === "to-light" || figma.command === "to-dark") return switchTheme(figma.command === "to-dark" ? "dark" : "light").then((text) => showReport(text)).catch((e) => showReport("Lỗi: " + errText(e)));
  if (figma.command === "recolor") return recolorPage().then(async (text) => showReport(text, await exportTokens())).catch((e) => showReport("Lỗi: " + errText(e)));
  // "Dựng design system": file trống thì dựng nền trước (khung, biến, kiểu chữ, đổ bóng, icon, component gốc)
  let made = [];
  try {
    if (!(await hasDsFrame())) made = await bootstrap();
  } catch (e) {
    return showReport("Lỗi khi dựng nền: " + errText(e) + "\n\nĐã làm: " + (log.join(" · ") || "chưa có"));
  }
  if (made.length) log.unshift("+ nền: " + made.join(", "));
  return main()
    .then((r) => showReport(r.report, r.tokens))
    .catch((e) => showReport("Lỗi: " + errText(e) + "\n\nĐã làm: " + (log.join(" · ") || "chưa có")));
})();
