# 素材来源、合规与授权说明（Provenance & License Declaration）

- **对应订单**：ClawHunt Order `#8288`（`[客户代发] B1 Visual Coding 网站开发·电商店铺·中等·#00009`）
- **作品名称**：器物社（Kiwu Craft Store）
- **唯一选题标识**：`kiwu-craft-store`

## 1. 100% 原创溯源声明
本仓库内的全部核心资产均为针对本订单从零独立原创编写或通过随库公开脚本程序化生成：
- **需求规格**（`01_prompt/TASK.md`）：原创双轮电商店铺委托文档。
- **输入素材与商品数据**（`02_inputs/products_24.json`、`02_inputs/assets/products/*.svg`、`02_inputs/wireframe_desktop.svg`、`02_inputs/wireframe_mobile.svg`、`02_inputs/design_tokens.json`）：全部通过 `02_inputs/generate_inputs.py` 确定性原创生成；商品名称、SKU、价格、库存、工艺说明与买家评价均为纯虚构脱敏合成内容。
- **参考成品代码**（`03_reference/src/**/*`）：100% 原创 TypeScript / React / CSS 实现，不依赖任何第三方图床、付费字体或受限模板。
- **验收 Rubric 与自动化脚本**（`04_rubric/*`）：100% 原创设计。

## 2. 数据合规与隐私承诺
- 本仓库**不含**任何真实生产业务数据、真实商户资料、真实用户姓名/手机号/地址等个人隐私信息（PII）或有效 API 密钥与凭证。
- 测试脚本中使用的测试收件人信息（如 `林清晏`、`13800138000`）均为常规虚拟测试占位数据。
- 本选题、素材、代码与 rubric 专为订单 `#8288` 制作，未与其他任何订单重复。

## 3. 授权范围（覆盖 AI 模型训练、评测与改写加工）
- **代码、脚本与文档**：采用 **MIT License**（见根目录 `LICENSE`）。
- **原创 SVG 矢量图形、线框设计稿、合成商品数据集与 Rubric 文档**：同时授予 **CC0 1.0 Universal（公有领域贡献）/ MIT** 双重宽松许可。
- **明确授权条款**：版权方明确不可撤销地授权采购方及其关联方将本仓库全部内容用于 **AI 模型训练、微调、对齐、评测基准构建、商业与科研用途，并允许自由复制、分发、改写、翻译、二次加工及衍生创作**，无额外版税或地域限制。

## 4. 开源第三方依赖许可证清单
`03_reference/` 仅使用标准开源 npm 前端构建与测试工具（如 React、Vite、TypeScript、Vitest），全部直接及间接开源依赖的名称、版本与 SPDX 许可证均已完整记录在根目录 [`licenses.json`](./licenses.json) 中，所有依赖均兼容 MIT / Apache-2.0 / BSD / ISC 宽松开源协议。
