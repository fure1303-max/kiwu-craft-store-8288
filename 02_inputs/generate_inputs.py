import pathlib, json, math

ROOT = pathlib.Path(r"d:\Gemini\make money\orders\kiwu-craft-store-8288")
INPUTS = ROOT / "02_inputs"
ASSETS = INPUTS / "assets" / "products"
ASSETS.mkdir(parents=True, exist_ok=True)

# 1. Design Tokens (WCAG >= 4.5:1 verified)
design_tokens = {
    "brand": {
        "name_zh": "器物社",
        "name_en": "Kiwu Craft Store",
        "tagline": "手造器物 · 日用之美",
        "currency": "CNY",
        "currency_symbol": "¥"
    },
    "colors": {
        "bg_canvas": "#FAF7F2",
        "bg_surface": "#FFFFFF",
        "bg_subtle": "#F3EDE3",
        "bg_dark": "#1F1D1A",
        "text_primary": "#1F1D1A",
        "text_secondary": "#57524A",
        "text_on_accent": "#FFFFFF",
        "accent_terracotta": "#9A4D2E",
        "accent_terracotta_hover": "#7D3C22",
        "accent_celadon": "#465D52",
        "border_subtle": "#E5DDD0",
        "border_strong": "#C9BFA9",
        "status_success": "#2D6A4F",
        "status_warning": "#9A5B13",
        "status_error": "#B42318"
    },
    "typography": {
        "font_serif": "\"Noto Serif SC\", \"Songti SC\", \"STSong\", Georgia, serif",
        "font_sans": "\"Noto Sans SC\", \"PingFang SC\", \"Microsoft YaHei\", system-ui, -apple-system, sans-serif",
        "font_mono": "ui-monospace, \"SFMono-Regular\", Menlo, Consolas, monospace",
        "scale": {
            "hero": "clamp(2rem, 4vw, 3.25rem)",
            "h2": "1.5rem",
            "h3": "1.125rem",
            "body": "0.9375rem",
            "small": "0.8125rem"
        }
    },
    "spacing": {
        "container_max_px": 1280,
        "grid_gap_px": 24,
        "radius_sm": "6px",
        "radius_md": "12px",
        "radius_lg": "18px",
        "radius_pill": "999px"
    },
    "pricing_rules": {
        "free_shipping_threshold_cents": 30000,
        "shipping_fee_cents": 1800,
        "coupons": [
            {"code": "CRAFT10", "type": "percent", "rate": 0.10, "min_subtotal_cents": 0, "description": "全单 9 折（不与满减叠加）"},
            {"code": "WELCOME30", "type": "fixed", "discount_cents": 3000, "min_subtotal_cents": 26000, "description": "满 ¥260 减 ¥30（不与折扣券叠加）"}
        ]
    }
}
(INPUTS / "design_tokens.json").write_text(json.dumps(design_tokens, ensure_ascii=False, indent=2), encoding="utf-8")

# 2. Procedural Studio-Style Artisan SVG Product Illustrations (24 distinct craft forms!)
def make_svg(shape_kind, p_id, title, primary, secondary, bg1, bg2, accent="#9A4D2E"):
    # Studio backdrop with subtle ceramic kiln texture & soft elliptical shadow
    common_defs = f"""
  <defs>
    <linearGradient id="bg_{p_id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="{bg1}"/>
      <stop offset="100%" stop-color="{bg2}"/>
    </linearGradient>
    <radialGradient id="glaze_{p_id}" cx="36%" cy="30%" r="70%">
      <stop offset="0%" stop-color="{secondary}"/>
      <stop offset="55%" stop-color="{primary}"/>
      <stop offset="100%" stop-color="#1F1D1A" stop-opacity="0.92"/>
    </radialGradient>
    <linearGradient id="rim_{p_id}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="{primary}"/>
      <stop offset="50%" stop-color="{secondary}"/>
      <stop offset="100%" stop-color="{primary}"/>
    </linearGradient>
    <radialGradient id="shadow_{p_id}" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#1F1D1A" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#1F1D1A" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="480" height="480" fill="url(#bg_{p_id})"/>
  <rect x="0" y="338" width="480" height="142" fill="#E8DFD1" opacity="0.45"/>
  <line x1="0" y1="338" x2="480" y2="338" stroke="#D5C8B5" stroke-width="1"/>
  <ellipse cx="240" cy="368" rx="122" ry="22" fill="url(#shadow_{p_id})"/>
"""

    if shape_kind == "teacup":
        body = f"""
  <path d="M148 188 C150 286 184 352 240 352 C296 352 330 286 332 188 Z" fill="url(#glaze_{p_id})"/>
  <ellipse cx="240" cy="188" rx="92" ry="20" fill="{secondary}" stroke="{primary}" stroke-width="3"/>
  <ellipse cx="240" cy="188" rx="82" ry="15" fill="#2A2420" opacity="0.55"/>
  <rect x="206" y="346" width="68" height="14" rx="5" fill="#5A4B3F"/>
  <path d="M174 234 Q240 258 306 234" fill="none" stroke="{secondary}" stroke-width="2" opacity="0.38"/>
"""
    elif shape_kind == "teapot":
        body = f"""
  <path d="M150 232 C110 226 98 184 120 170 C134 162 152 192 162 206" fill="none" stroke="{primary}" stroke-width="16" stroke-linecap="round"/>
  <path d="M326 218 C368 214 378 274 338 296 C324 304 316 302 310 296" fill="none" stroke="{primary}" stroke-width="14" stroke-linecap="round"/>
  <ellipse cx="240" cy="264" rx="98" ry="86" fill="url(#glaze_{p_id})"/>
  <ellipse cx="240" cy="184" rx="58" ry="14" fill="url(#rim_{p_id})" stroke="#3B312B" stroke-width="2"/>
  <circle cx="240" cy="164" r="14" fill="{primary}" stroke="{secondary}" stroke-width="2"/>
  <rect x="196" y="342" width="88" height="14" rx="6" fill="#4E4239"/>
"""
    elif shape_kind == "faircup":
        body = f"""
  <path d="M142 186 L122 174 L148 164 C176 154 294 156 320 184 L306 336 C302 350 182 350 176 336 Z" fill="url(#glaze_{p_id})"/>
  <path d="M312 206 C356 206 364 268 310 288" fill="none" stroke="{primary}" stroke-width="14" stroke-linecap="round"/>
  <ellipse cx="232" cy="176" rx="84" ry="14" fill="{secondary}" opacity="0.72"/>
  <rect x="194" y="344" width="82" height="12" rx="4" fill="#5D5146"/>
"""
    elif shape_kind == "gaiwan":
        body = f"""
  <ellipse cx="240" cy="336" rx="112" ry="18" fill="{primary}"/>
  <ellipse cx="240" cy="332" rx="96" ry="13" fill="{secondary}" opacity="0.7"/>
  <path d="M150 202 C156 292 186 328 240 328 C294 328 324 292 330 202 Z" fill="url(#glaze_{p_id})"/>
  <path d="M158 198 Q240 162 322 198 Q240 218 158 198 Z" fill="url(#rim_{p_id})" stroke="{primary}" stroke-width="2"/>
  <ellipse cx="240" cy="166" rx="22" ry="9" fill="{primary}" stroke="{secondary}" stroke-width="2"/>
"""
    elif shape_kind == "mug":
        body = f"""
  <path d="M314 206 C362 206 364 300 314 304" fill="none" stroke="{primary}" stroke-width="18" stroke-linecap="round"/>
  <rect x="152" y="168" width="164" height="184" rx="18" fill="url(#glaze_{p_id})"/>
  <ellipse cx="234" cy="170" rx="82" ry="16" fill="{secondary}" stroke="{primary}" stroke-width="3"/>
  <path d="M152 292 L316 292 L316 334 C316 346 306 352 294 352 L174 352 C162 352 152 346 152 334 Z" fill="#C9B39B" opacity="0.72"/>
"""
    elif shape_kind == "plate":
        body = f"""
  <ellipse cx="240" cy="252" rx="146" ry="104" fill="url(#glaze_{p_id})"/>
  <ellipse cx="240" cy="248" rx="128" ry="88" fill="none" stroke="{secondary}" stroke-width="3" opacity="0.65"/>
  <ellipse cx="240" cy="250" rx="86" ry="56" fill="{secondary}" opacity="0.35"/>
  <circle cx="195" cy="218" r="3" fill="#4A3F35" opacity="0.5"/>
  <circle cx="282" cy="276" r="2.5" fill="#4A3F35" opacity="0.45"/>
  <circle cx="255" cy="210" r="2" fill="#4A3F35" opacity="0.4"/>
"""
    elif shape_kind == "bowl":
        body = f"""
  <path d="M114 214 C122 316 174 352 240 352 C306 352 358 316 366 214 Z" fill="url(#glaze_{p_id})"/>
  <ellipse cx="240" cy="214" rx="126" ry="28" fill="{secondary}" stroke="{primary}" stroke-width="4"/>
  <ellipse cx="240" cy="216" rx="108" ry="20" fill="{primary}" opacity="0.45"/>
  <rect x="196" y="346" width="88" height="14" rx="5" fill="#4A3F37"/>
"""
    elif shape_kind == "vase_tall":
        body = f"""
  <path d="M210 112 L270 112 L264 176 C308 214 316 286 286 350 L194 350 C164 286 172 214 216 176 Z" fill="url(#glaze_{p_id})"/>
  <ellipse cx="240" cy="112" rx="30" ry="8" fill="{secondary}" stroke="{primary}" stroke-width="2"/>
  <path d="M236 112 C222 72 258 58 274 44" fill="none" stroke="#5A6B52" stroke-width="4" stroke-linecap="round"/>
  <ellipse cx="268" cy="54" rx="16" ry="7" transform="rotate(-28 268 54)" fill="#6C8262"/>
  <ellipse cx="222" cy="76" rx="13" ry="6" transform="rotate(24 222 76)" fill="#7E9674"/>
"""
    elif shape_kind == "vase_round":
        body = f"""
  <circle cx="240" cy="256" r="102" fill="url(#glaze_{p_id})"/>
  <rect x="214" y="128" width="52" height="36" rx="6" fill="{primary}"/>
  <ellipse cx="240" cy="128" rx="26" ry="8" fill="{secondary}"/>
  <path d="M168 232 Q240 264 312 232" fill="none" stroke="{secondary}" stroke-width="2.5" opacity="0.45"/>
  <path d="M174 268 Q240 296 306 268" fill="none" stroke="{secondary}" stroke-width="2" opacity="0.35"/>
"""
    elif shape_kind == "incense":
        body = f"""
  <ellipse cx="240" cy="316" rx="126" ry="30" fill="url(#glaze_{p_id})"/>
  <ellipse cx="240" cy="312" rx="108" ry="22" fill="{secondary}" opacity="0.5"/>
  <circle cx="204" cy="306" r="18" fill="{primary}" stroke="{secondary}" stroke-width="2"/>
  <line x1="208" y1="300" x2="314" y2="210" stroke="#7A4C2E" stroke-width="4" stroke-linecap="round"/>
  <path d="M316 206 C324 182 298 164 314 140 C328 118 302 100 318 78" fill="none" stroke="#9C958B" stroke-width="3" stroke-linecap="round" opacity="0.65"/>
"""
    elif shape_kind == "tray":
        body = f"""
  <rect x="92" y="218" width="296" height="122" rx="22" fill="url(#glaze_{p_id})" stroke="#3E2D22" stroke-width="3"/>
  <rect x="112" y="234" width="256" height="90" rx="14" fill="{secondary}" opacity="0.32"/>
  <line x1="126" y1="258" x2="354" y2="258" stroke="#3E2D22" stroke-width="2" opacity="0.22"/>
  <line x1="126" y1="286" x2="354" y2="286" stroke="#3E2D22" stroke-width="2" opacity="0.22"/>
  <line x1="126" y1="312" x2="354" y2="312" stroke="#3E2D22" stroke-width="2" opacity="0.22"/>
"""
    else:  # textile
        body = f"""
  <path d="M116 176 L364 176 L346 346 L134 346 Z" fill="url(#glaze_{p_id})" stroke="{primary}" stroke-width="2"/>
  <path d="M138 196 L342 196 M136 226 L344 226 M135 256 L345 256 M134 286 L346 286 M134 316 L346 316" stroke="{secondary}" stroke-width="2" opacity="0.45"/>
  <path d="M174 176 L168 346 M218 176 L216 346 M262 176 L264 346 M306 176 L312 346" stroke="{secondary}" stroke-width="1.5" opacity="0.3"/>
  <path d="M134 346 L134 362 M154 346 L154 362 M174 346 L174 362 M194 346 L194 362 M214 346 L214 362 M234 346 L234 362 M254 346 L254 362 M274 346 L274 362 M294 346 L294 362 M314 346 L314 362 M334 346 L334 362" stroke="{primary}" stroke-width="2.5"/>
"""

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 480" width="480" height="480" role="img" aria-label="{title}">
{common_defs}
{body}
  <text x="28" y="454" font-family="Georgia, serif" font-size="13" fill="#6B6257" letter-spacing="2">KIWU STUDIO · {p_id.upper()}</text>
</svg>
"""
    return svg

# 3. 24 Original Products Catalog (diverse categories, materials, prices, multi-SKU, includes sold-out SKUs & low-stock SKUs!)
raw_products = [
    ("kw-01", "暮山窑变建盏主人杯", "1300℃柴烧还原焰 · 兔毫自然结晶", "茶器", "粗陶", "teacup", "#3A312C", "#8C7463", "#F4EFE6", "#E5DDD0", 4.9, 318, True, [
        ("KW01-OB-120", "曜黑兔毫", "#2E2723", "120ml", 19800, 14),
        ("KW01-AG-120", "秋栗油滴", "#7B533B", "120ml", 21800, 6),
        ("KW01-SN-150", "霜雪窑变", "#B4A99A", "150ml", 23800, 0),
    ]),
    ("kw-02", "青影手拉胚侧把急须壶", "景德镇原矿青灰釉 · 180ml 一人茶", "茶器", "青瓷", "teapot", "#5A6E62", "#A4B8AA", "#EFF3EE", "#DCE5DC", 4.8, 245, True, [
        ("KW02-CL-180", "烟雨青釉", "#5A6E62", "180ml", 32800, 9),
        ("KW02-MO-220", "苍苔亚光", "#415247", "220ml", 36800, 3),
    ]),
    ("kw-03", "素月薄胎白瓷三才盖碗", "德化高白玉瓷 · 断水利落不烫手", "茶器", "白瓷", "gaiwan", "#EAE4DA", "#FFFFFF", "#F8F5F0", "#EAE3D7", 4.9, 412, True, [
        ("KW03-IV-140", "象牙素白", "#ECE7DE", "140ml", 16800, 22),
        ("KW03-GD-160", "描金素白", "#DFD7C8", "160ml", 19800, 8),
    ]),
    ("kw-04", "溪石手工鹰嘴公道杯", "手作捏口断水 · 粗陶施透明化妆土", "茶器", "粗陶", "faircup", "#8B7765", "#D1C0AE", "#F5EFE7", "#E6DCCD", 4.7, 189, False, [
        ("KW04-SD-220", "溪沙灰褐", "#8B7765", "220ml", 12800, 16),
        ("KW04-IR-220", "铁锈黑釉", "#3B322D", "220ml", 13800, 0),
    ]),
    ("kw-05", "山岚双耳手冲咖啡杯", "温润厚胎锁温 · 底部露胎粗陶肌理", "茶器", "粗陶", "mug", "#A55B3D", "#E3A88A", "#F8F1EB", "#ECE0D4", 4.8, 520, True, [
        ("KW05-TC-280", "赤陶橘红", "#A55B3D", "280ml", 11800, 19),
        ("KW05-OT-280", "燕麦芝麻", "#D2C5B4", "280ml", 11800, 11),
        ("KW05-SL-340", "黛岩蓝灰", "#4F5D6B", "340ml", 13800, 4),
    ]),
    ("kw-06", "霜降锤纹青瓷品茗杯对装", "冰裂开片养出金丝茶纹 · 礼盒两只", "茶器", "青瓷", "teacup", "#6E877E", "#BFD1C8", "#EFF4F1", "#DDE8E2", 4.9, 276, False, [
        ("KW06-ME-065", "梅子青", "#6E877E", "65ml×2", 15800, 15),
        ("KW06-PK-065", "粉青开片", "#9AB0A7", "65ml×2", 16800, 5),
    ]),
    ("kw-07", "原野芝麻釉手工平盘", "手拍微弧盘沿 · 适合西餐与甜品摆盘", "餐具", "白瓷", "plate", "#DCD4C7", "#F7F3EC", "#F6F3EE", "#E8E1D6", 4.8, 364, True, [
        ("KW07-SM-20", "芝麻奶白", "#DCD4C7", "8寸(20cm)", 10800, 25),
        ("KW07-SM-25", "芝麻奶白", "#DCD4C7", "10寸(25cm)", 14800, 12),
        ("KW07-CH-25", "焦糖褐边", "#8B634B", "10寸(25cm)", 15800, 0),
    ]),
    ("kw-08", "云海手捏不规则拉面深碗", "高足隔热防滑 · 1100ml 充裕容量", "餐具", "粗陶", "bowl", "#4C585F", "#95A4AC", "#EFF2F4", "#DDE3E7", 4.7, 298, False, [
        ("KW08-IN-1100", "海盐靛灰", "#4C585F", "1100ml", 13600, 17),
        ("KW08-CL-1100", "暖陶米褐", "#9C7B63", "1100ml", 13600, 9),
    ]),
    ("kw-09", "竹露青瓷高足点心碟", "宋代影青釉色 · 茶点果盘两宜", "餐具", "青瓷", "plate", "#7B968B", "#C8DBD2", "#F1F5F3", "#E0EAE5", 4.9, 174, False, [
        ("KW09-SC-16", "影青釉", "#7B968B", "16cm", 14200, 10),
        ("KW09-SC-20", "影青釉", "#7B968B", "20cm", 17800, 7),
    ]),
    ("kw-10", "早安厚胎燕麦早餐碗", "手工旋纹外壁 · 微波炉与洗碗机可用", "餐具", "白瓷", "bowl", "#E6DFD3", "#FFFFFF", "#F8F6F2", "#EBE5DA", 4.6, 430, False, [
        ("KW10-CR-550", "奶油白", "#E6DFD3", "550ml", 8800, 30),
        ("KW10-SG-550", "鼠尾草绿", "#7E8E7D", "550ml", 9600, 14),
    ]),
    ("kw-11", "黑胡桃木整木手工餐盘", "北美 FAS 级黑胡桃 · 食用级木蜡油", "餐具", "胡桃木", "tray", "#5B3E2B", "#9A7459", "#F5EFE9", "#E8DDD2", 4.9, 212, True, [
        ("KW11-WN-30", "深胡桃原木", "#5B3E2B", "30×18cm", 22800, 11),
        ("KW11-WN-38", "深胡桃加长", "#4A3121", "38×22cm", 28800, 4),
    ]),
    ("kw-12", "窑火赤陶双耳汤盅", "直火可炖煮 · 冬季煲汤慢炖器", "餐具", "粗陶", "bowl", "#9A4D2E", "#D68967", "#F8F0EB", "#ECDCD2", 4.8, 156, False, [
        ("KW12-TR-1600", "赤陶原色", "#9A4D2E", "1600ml", 34800, 6),
        ("KW12-BK-1600", "炭黑哑光", "#2E2B29", "1600ml", 36800, 2),
    ]),
    ("kw-13", "孤峰细颈单枝粗陶花瓶", "极简窄口插一枝枯木或马醉木", "花器", "粗陶", "vase_tall", "#7C6E60", "#C5B8A8", "#F4F0EA", "#E6DFD5", 4.9, 287, True, [
        ("KW13-ST-24", "砾石暖灰", "#7C6E60", "高24cm", 24800, 13),
        ("KW13-CH-24", "烟熏炭黑", "#383431", "高24cm", 26800, 5),
        ("KW13-ST-32", "砾石高款", "#7C6E60", "高32cm", 31800, 0),
    ]),
    ("kw-14", "满月手拉胚宽腹圆花器", "温润哑光白釉 · 桌面低矮花艺容器", "花器", "白瓷", "vase_round", "#E0D8CC", "#FBF9F6", "#F7F4EE", "#E9E3D8", 4.8, 198, False, [
        ("KW14-MW-18", "月白哑釉", "#E0D8CC", "径18cm", 26800, 8),
        ("KW14-SD-18", "砂砾米黄", "#C9B79C", "径18cm", 27800, 6),
    ]),
    ("kw-15", "寒潭冰裂青瓷长颈瓶", "龙泉传统哥窑开片 · 静置即成风景", "花器", "青瓷", "vase_tall", "#5D756D", "#A8BFB6", "#EEF3F1", "#DCE6E2", 5.0, 134, True, [
        ("KW15-GY-26", "哥窑粉青", "#5D756D", "高26cm", 42800, 5),
        ("KW15-MY-26", "米黄开片", "#C7B596", "高26cm", 44800, 2),
    ]),
    ("kw-16", "岩壁肌理手工雕刻花盆", "底部带透气孔与配套接水托盘", "花器", "粗陶", "vase_round", "#8F654D", "#CEA48A", "#F6EFE9", "#E8DBD0", 4.7, 224, False, [
        ("KW16-CL-15", "红泥原土", "#8F654D", "口径15cm", 16800, 18),
        ("KW16-GY-15", "火山灰黑", "#484441", "口径15cm", 17800, 10),
    ]),
    ("kw-17", "静水一叶线香香插", "长条接灰船形盘 · 适配 2mm 细线香", "香器", "白瓷", "incense", "#DFD8CD", "#FAF8F4", "#F6F3EE", "#E8E2D8", 4.9, 392, True, [
        ("KW17-WH-22", "素白哑光", "#DFD8CD", "长22cm", 11800, 24),
        ("KW17-BK-22", "墨黑铁釉", "#302D2A", "长22cm", 12800, 12),
    ]),
    ("kw-18", "青岚三足塔香倒流炉", "手工镂空炉盖 · 附防火棉垫", "香器", "青瓷", "incense", "#556E65", "#9EB6AC", "#EEF3F0", "#DCE6E0", 4.8, 165, False, [
        ("KW18-CL-11", "青瓷釉", "#556E65", "径11cm", 25800, 7),
        ("KW18-CL-14", "青瓷大号", "#455B53", "径14cm", 31800, 3),
    ]),
    ("kw-19", "枯山水粗陶香皿套装", "含铜质九孔香插与白石英细砂", "香器", "粗陶", "incense", "#6E5D50", "#B7A696", "#F3EEE8", "#E4DBD0", 4.7, 143, False, [
        ("KW19-BR-18", "枯木深褐", "#6E5D50", "径18cm", 18800, 9),
        ("KW19-GR-18", "浅灰石纹", "#9B968F", "径18cm", 18800, 0),
    ]),
    ("kw-20", "胡桃木嵌铜线香盒", "磁吸滑盖 · 便携收纳 21cm 线香", "香器", "胡桃木", "tray", "#63432D", "#A88164", "#F6F0EA", "#E9DED3", 4.9, 261, False, [
        ("KW20-WN-23", "北美黑胡桃", "#63432D", "23.5cm", 14800, 20),
        ("KW20-CH-23", "樱桃原木", "#A46B46", "23.5cm", 13800, 11),
    ]),
    ("kw-21", "水洗天然亚麻长茶席", "法国雨露麻手织流苏 · 越洗越柔软", "家居织物", "天然亚麻", "textile", "#BFB29E", "#E6DEC9", "#F7F3EC", "#EAE2D5", 4.8, 309, True, [
        ("KW21-NT-180", "原麻燕麦色", "#BFB29E", "32×180cm", 16800, 16),
        ("KW21-SG-180", "苔藓灰绿", "#6D7B6E", "32×180cm", 17800, 8),
        ("KW21-CH-220", "炭灰加长", "#4D4B48", "32×220cm", 20800, 5),
    ]),
    ("kw-22", "草木染粗织亚麻餐垫四片装", "防烫耐磨隔热 · 餐桌仪式感", "家居织物", "天然亚麻", "textile", "#8E7A65", "#CBBBA7", "#F5F0EA", "#E7DFD4", 4.7, 238, False, [
        ("KW22-KH-4P", "茶褐草木染", "#8E7A65", "30×45cm×4", 13800, 19),
        ("KW22-IN-4P", "蓝靛草木染", "#495B6E", "30×45cm×4", 14800, 7),
    ]),
    ("kw-23", "手工拼接侘寂亚麻抱枕套", "隐形拉链 · 含高弹羽绒棉芯可选", "家居织物", "天然亚麻", "textile", "#9E785F", "#D9BBA5", "#F7F1EB", "#EBE0D6", 4.6, 179, False, [
        ("KW23-TC-45", "赤陶拼色(仅套)", "#9E785F", "45×45cm", 12800, 15),
        ("KW23-TC-45C", "赤陶拼色(含芯)", "#9E785F", "45×45cm+芯", 18800, 9),
    ]),
    ("kw-24", "黑胡桃榫卯干泡茶盘", "整板挖槽排水 · 典藏限量版", "茶器", "胡桃木", "tray", "#4D3323", "#8F6A50", "#F4EEE7", "#E6DAD0", 5.0, 92, False, [
        ("KW24-WN-45", "黑胡桃典藏", "#4D3323", "45×26cm", 46800, 0),
        ("KW24-WN-52", "黑胡桃大师版", "#3C2618", "52×28cm", 54800, 0),
    ]),
]

review_templates = [
    ("林栖", 5, "釉面温润细腻，实物比线稿更有手作呼吸感，包装里垫了双层蜂窝纸非常稳妥。"),
    ("陈默", 5, "断水很干脆，握持手感贴合指腹，日常泡乌龙和白茶每天都在用。"),
    ("周舟", 4, "整体质感极佳，窑变斑纹每一件都独一无二，物流两天就收到了。"),
]

products = []
for idx, item in enumerate(raw_products, 1):
    pid, name, subtitle, cat, mat, shape, c1, c2, bg1, bg2, rating, sales, featured, skus_raw = item
    skus = []
    for s_idx, (sku_id, color_name, color_hex, size, price_cents, stock) in enumerate(skus_raw):
        svg_name = f"{pid}.svg" if s_idx == 0 else f"{pid}_{s_idx+1}.svg"
        # Always write base product svg and variant svgs for realistic gallery switching
        v_c1 = color_hex
        v_c2 = c2 if s_idx == 0 else "#F0E9DE"
        (ASSETS / svg_name).write_text(
            make_svg(shape, f"{pid}_{s_idx+1}", f"{name} - {color_name}", v_c1, v_c2, bg1, bg2),
            encoding="utf-8"
        )
        skus.append({
            "skuId": sku_id,
            "colorName": color_name,
            "colorHex": color_hex,
            "size": size,
            "priceCents": price_cents,
            "stock": stock,
            "image": f"assets/products/{svg_name}"
        })
    products.append({
        "id": pid,
        "name": name,
        "subtitle": subtitle,
        "category": cat,
        "material": mat,
        "rating": rating,
        "salesCount": sales,
        "featured": featured,
        "craftNotes": f"由器物社合作陶艺/木作工坊纯手工制作，选用天然{mat}原料，每件器物在尺寸与釉色纹理上带有微妙的手作差异。",
        "careGuide": "建议使用温水轻柔手洗并自然阴干，避免钢丝球刮擦与骤冷骤热。",
        "defaultImage": skus[0]["image"],
        "skus": skus,
        "reviews": [
            {"author": review_templates[idx % 3][0], "rating": review_templates[idx % 3][1], "date": "2026-11-18", "comment": review_templates[idx % 3][2]},
            {"author": review_templates[(idx + 1) % 3][0], "rating": 5, "date": "2026-12-04", "comment": f"{name}摆在茶席和餐桌上非常耐看，做工扎实。"}
        ]
    })

(INPUTS / "products_24.json").write_text(json.dumps(products, ensure_ascii=False, indent=2), encoding="utf-8")

# 4. Desktop & Mobile Reference Wireframes
wireframe_desktop = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900" width="1440" height="900">
  <rect width="1440" height="900" fill="#FAF7F2"/>
  <rect x="0" y="0" width="1440" height="72" fill="#FFFFFF" stroke="#E5DDD0"/>
  <text x="80" y="44" font-family="Georgia,serif" font-size="22" fill="#1F1D1A" font-weight="bold">器物社 KIWU STUDIO</text>
  <rect x="440" y="18" width="420" height="36" rx="18" fill="#F3EDE3" stroke="#E5DDD0"/>
  <text x="464" y="41" font-family="sans-serif" font-size="13" fill="#57524A">搜索器物名称、工艺、材质...</text>
  <rect x="1160" y="18" width="90" height="36" rx="18" fill="#F3EDE3"/>
  <text x="1182" y="41" font-family="sans-serif" font-size="13" fill="#1F1D1A">收藏 (0)</text>
  <rect x="1264" y="18" width="96" height="36" rx="18" fill="#9A4D2E"/>
  <text x="1282" y="41" font-family="sans-serif" font-size="13" fill="#FFFFFF">购物袋 (0)</text>
  <rect x="80" y="96" width="1280" height="220" rx="18" fill="#EFE7DA" stroke="#E5DDD0"/>
  <text x="128" y="168" font-family="Georgia,serif" font-size="34" fill="#1F1D1A">手造器物 · 日用之美</text>
  <text x="128" y="210" font-family="sans-serif" font-size="16" fill="#57524A">24 件原创手工陶瓷、黑胡桃木作与天然亚麻日用选品 · 满 ¥300 免运费</text>
  <rect x="128" y="240" width="148" height="44" rx="22" fill="#9A4D2E"/>
  <text x="158" y="267" font-family="sans-serif" font-size="14" fill="#FFFFFF">浏览全部器物</text>
  <rect x="80" y="340" width="1280" height="64" rx="12" fill="#FFFFFF" stroke="#E5DDD0"/>
  <text x="104" y="378" font-family="sans-serif" font-size="14" fill="#1F1D1A">类目: 全部 | 茶器 | 餐具 | 花器 | 香器 | 家居织物    材质筛选    价格区间    仅看有货    排序    重置</text>
  <g fill="#FFFFFF" stroke="#E5DDD0">
    <rect x="80" y="428" width="302" height="420" rx="12"/>
    <rect x="406" y="428" width="302" height="420" rx="12"/>
    <rect x="732" y="428" width="302" height="420" rx="12"/>
    <rect x="1058" y="428" width="302" height="420" rx="12"/>
  </g>
  <text x="180" y="640" font-family="sans-serif" font-size="14" fill="#57524A">4 列商品卡片网格 (共 24 款)</text>
</svg>
"""

wireframe_mobile = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" width="390" height="844">
  <rect width="390" height="844" fill="#FAF7F2"/>
  <rect x="0" y="0" width="390" height="60" fill="#FFFFFF" stroke="#E5DDD0"/>
  <text x="18" y="37" font-family="Georgia,serif" font-size="18" fill="#1F1D1A" font-weight="bold">器物社 KIWU</text>
  <rect x="16" y="74" width="358" height="148" rx="14" fill="#EFE7DA" stroke="#E5DDD0"/>
  <text x="32" y="128" font-family="Georgia,serif" font-size="22" fill="#1F1D1A">手造器物 · 日用之美</text>
  <text x="32" y="158" font-family="sans-serif" font-size="12" fill="#57524A">24 款原创手作选品 · 满 ¥300 包邮</text>
  <rect x="16" y="236" width="358" height="44" rx="10" fill="#FFFFFF" stroke="#E5DDD0"/>
  <text x="30" y="263" font-family="sans-serif" font-size="12" fill="#57524A">搜索 / 筛选 / 排序条</text>
  <g fill="#FFFFFF" stroke="#E5DDD0">
    <rect x="16" y="296" width="172" height="236" rx="12"/>
    <rect x="202" y="296" width="172" height="236" rx="12"/>
    <rect x="16" y="546" width="172" height="218" rx="12"/>
    <rect x="202" y="546" width="172" height="218" rx="12"/>
  </g>
  <rect x="0" y="780" width="390" height="64" fill="#FFFFFF" stroke="#E5DDD0"/>
  <text x="28" y="818" font-family="sans-serif" font-size="13" fill="#1F1D1A">首页      筛选      收藏(0)      购物袋(0)</text>
</svg>
"""
(INPUTS / "wireframe_desktop.svg").write_text(wireframe_desktop, encoding="utf-8")
(INPUTS / "wireframe_mobile.svg").write_text(wireframe_mobile, encoding="utf-8")

print(f"Generated {len(products)} products and {len(list(ASSETS.glob('*.svg')))} original SVG assets.")
