# 器物社（Kiwu Craft Store）— Visual Coding 电商店铺评测题与参考成品

- **ClawHunt 订单编号**：`#8288`（`#00009`）
- **场景与题型**：`B1 Visual Coding · 网站开发 · 电商店铺 · 中等`
- **唯一选题标识**：`kiwu-craft-store`
- **授权协议**：MIT License + CC0（明确覆盖 AI 模型训练、评测及改写加工，详见 [`PROVENANCE_AND_LICENSE.md`](./PROVENANCE_AND_LICENSE.md)）

## 仓库四部分结构

```text
kiwu-craft-store-8288/
├── 01_prompt/
│   └── TASK.md                     # Round 1 初始委托 + Round 2 运营反馈演进完整需求
├── 02_inputs/
│   ├── products_24.json            # 24 款原创手工陶瓷/木作/亚麻商品（含 53 个多 SKU、售罄与低库存样例）
│   ├── design_tokens.json          # 完整视觉色彩、排版、间距与计价/优惠码规则 Token
│   ├── wireframe_desktop.svg       # 1440×900 桌面端布局参考线框
│   ├── wireframe_mobile.svg        # 390×844 移动端布局参考线框
│   ├── generate_inputs.py          # 确定性素材与数据生成脚本
│   └── assets/products/*.svg       # 53 张原创工作室风格器物矢量 SVG 商品图
├── 03_reference/                   # React 18 + Vite 5 + TypeScript 5 完整参考成品
│   ├── package.json & package-lock.json
│   ├── src/store/pricing.ts        # 纯整数分（cents）计价、库存上限、优惠码互斥与筛选排序引擎
│   ├── src/store/pricing.test.ts   # Vitest 核心单元测试套件
│   ├── src/components/             # 商品详情弹窗、侧滑购物袋、愿望清单、模拟结账组件
│   └── src/App.tsx & src/styles.css
├── 04_rubric/
│   ├── RUBRIC.md                   # 26 条可判定（是/否）视觉/功能/定量验收标准说明
│   ├── rubric.json                 # 结构化 26 条验收标准 JSON
│   ├── verify_store.mjs            # Playwright 自动化端到端视觉/功能/定量核验与截图脚本
│   └── verify_manifest.mjs         # 订单 #8288 场景校验与全仓库 SHA-256 防重指纹校验脚本
├── evidence/                       # 干净环境实测验证报告与 4 张桌面/移动/购物袋/结账高清截图
├── MANIFEST.json                   # 订单绑定元数据与全部源文件 SHA-256 指纹清单
├── PROVENANCE_AND_LICENSE.md       # 100% 原创溯源、脱敏无隐私承诺与 AI 训练改写授权声明
├── licenses.json                   # 全部开源 npm 依赖版本与 SPDX 许可证清单
└── LICENSE                         # MIT License
```

## 干净环境快速启动与验证

环境要求：Node.js `20 LTS` / `24 LTS`，npm `10+`（无需任何外部数据库、云账号或外网资源）。

### 1. 安装依赖、运行单元测试并构建参考成品
```bash
npm --prefix 03_reference ci
npm --prefix 03_reference run test
npm --prefix 03_reference run build
```

### 2. 启动本地开发/预览服务器
```bash
npm --prefix 03_reference run dev
# 访问 http://127.0.0.1:4173
```

### 3. 运行 Playwright 自动化 Rubric 核验（桌面 1440×900 + 移动 390×844）
```bash
# 如本机尚未安装 playwright，可先执行 npm install -D playwright && npx playwright install chromium
node 04_rubric/verify_store.mjs
```

### 4. 运行订单绑定与 SHA-256 防重指纹校验
```bash
node 04_rubric/verify_manifest.mjs
```
