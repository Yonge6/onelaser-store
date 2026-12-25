# 新版商店上线步骤

用在新版正式上线那一天。上线要先问老板或负责人点头，这份清单只写怎么做。

## 上线前

1. [上线前清单](pre-launch-list.md)里的条目全部处理完：改好、确认不用改，或者已经拍板放行。
2. 最近一次改动跑过上线前审查（gpt-review），没有拦截项。
3. 运行 `node scripts/check-launch.mjs`，检查草稿店（待上线版本，194680389666）用不带参数的网址打开：
   - 商品页、购物车、圣诞活动页要打 ✓，说明旧页面已经接上新页头和页脚。
   - 首页、各分类和销售咨询页这时打 ·，说明还没切换，属于正常情况。

## 发布前在草稿店里做

4. 首页：把 `templates/index.json` 现在的内容另存成 `templates/index.legacy.json` 作为备份，再把 `templates/index.os26.json` 的内容写进 `templates/index.json`。改之前先看 `index.json` 的最后修改时间，如果老板改过，先跟他确认。
5. 分类页和销售咨询页这时还不能换：`collection.os26` 和 `page.os26` 只在草稿主题里，后台的模板下拉框列不出来。发布前用 `?view=os26` 在草稿店验收这些页面：
   - 从首页点进分类、商品、购物车，一直走到结账页。
   - 在销售咨询页和首页的预约弹窗里各走一遍预约。
   - 手机和电脑尺寸各看一次。
6. 记下 `src/shopify/shop.js` 里 `COLLECTION_URL` 列出的每个分类，现在用的是哪个模板，回退时要用。单独的页面原来用什么模板，见下面"页面模板对照表"（2026-12-20 读自正式店，发布前再核一遍）。
7. 发布前，把没改过的文件和正式店逐个对比（大小和校验码），确认没有被旧副本覆盖。

## 发布

8. 由你在 Shopify 后台手动发布草稿主题，不用工具代发。发布后到第 9 步做完之前，分类页和咨询页还是旧版页面，只是换上了新页头和页脚，可以正常买东西。
9. 发布后马上在后台改模板：第 6 步记下的每个分类改成 `collection.os26`，其他页面按"页面模板对照表"改成新模板。第 6 步没列出的分类、对照表没列出的页面不动。
   政策类页面和帮助中心不用改模板，草稿发布后自动是新版。
10. 运行 `node scripts/check-launch.mjs --live --launched`：每个网址都要打 ✓，而且要停在原地址、显示对应类型的页面。跳到首页也算失败。
11. 用内置浏览器打开正式店，不带 `?view=`：
    - 从首页点到分类、商品、购物车和结账页。
    - 点开预约弹窗。
    - 地址栏里不能出现 `view=os26`。

## XRF Gen2 商品页（发布前先定，要你确认）

"看得到"和"买得到"是两件事，分开定：

- **看得到（现在的做法）**：首页"台式"分类第一张卡片、初代 XRF 页和 XT 页顶部的切换条都会把顾客带到 XRF Gen2 页（用户 12-22 要求）。商品是"不公开列出"，知道地址就能打开，所以这些入口点得进去，页面和卡片都写 Coming soon，不能买。**照这样发布，不用再做任何事。**
- **买得到**：决定开售那天，按下面"开售"一段做。开售前不做。

如果发布时想完全不提 XRF Gen2，下面每一处都要一起拿掉，只拿掉一处会留下入口：

| 入口 | 位置 |
|---|---|
| 首页"台式"分类的卡片和那行说明（"XRF Gen2 also comes in 70W"） | `src/data/site.js` 的 `homeTabs`（五种语言的说明一起改） |
| 首页给卡片准备的商品数据 | `shopify-theme/snippets/os26-data.liquid` 里 "XRF Gen2 is in no collection yet" 那一行 |
| 助手的回答和链接、首页卡片、机器对比 | `src/data/site.js` 的 `HIDDEN` 里加上它的地址。加上后除了它自己的商品页，别处都不再出现，助手也不给链接和价格。加不加，自动检查都能通过 |
| 初代 XRF 页的切换条 | `theme-patches/product.xrf-model.json`（切换条在 `scripts/pdp-plans.py` 里定） |
| XT 页的切换条 | `theme-patches/product.xt-model.json` |
| 对应的检查 | `scripts/check-pdp.mjs`（切换条三格）、`scripts/check-home-media.mjs`（首页卡片） |

页面用的是团队按设计稿做好的商品模板 `product.demo-host-detail`，Gen2 草稿商品已经设成这个模板，不用改。真实功率计算器和 RF 光源说明已加进这个模板（也加进了 Gen1 的 `product.xrf-model`），改动记录见 `theme-patches/README.md`。

上线前预览：`/products/xrf-gen2-desktop-laser-38w-70w-rf-metal-tube?preview_theme_id=194680389666`。Gen2 商品 2026-12-11 起是"不公开列出"（Unlisted）：搜索、分类、站点地图里没有，网页带 noindex，但知道地址的人能打开。

**开售。** 2026-12-22 起草稿里不能买，按钮写 Coming soon（用户要求）。决定开售时先做：从 `src/data/site.js` 的 `COMING_SOON` 里去掉它，重新生成并上传草稿。下面两步也是开售那天做，开售之前不做。2026-12-22 用户同意后，后台也设成了不能购买（正式网站显示 Sold out）。**开售时先在后台恢复：** 38W 和 70W 都改回"缺货时继续销售"；ONELASER HQ USA 仓把 38W 的 1 台从"安全库存"移回"可售"。不恢复的话，去掉 `COMING_SOON` 后页面会显示售罄。 **新版已经是正式主题之后再开售：** 只更新草稿不够，重新生成的文件要上传到当时的正式主题（动正式主题要用户同意），再在正式网站上把 38W 和 70W 各加一次购物车，都能加进去才算开售。

1. 后台把 XRF Gen2 商品（handle `xrf-gen2-desktop-laser-38w-70w-rf-metal-tube`）状态从"不公开列出"改成"上架"（Active），并加进 X 系列和激光机分类；模板保持 `product.demo-host-detail`。
2. 打开 `/products/xrf-gen2-desktop-laser-38w-70w-rf-metal-tube`：价格要和后台一致，选 38W / 70W 加购物车，购物车里是对应规格；点购买区的 "See real power" 要跳到计算器，38W 显示 33.4–34.2 W 和 47.3–56.4 W。

## Cobra Galvo 商品页（开售前先定）

购买页在草稿里做好了（12-24）：商品 `cobra-galvo-fiber-laser-marking-machine`，状态是"草稿"，外面看不到；模板 `product.cobra-galvo`；按钮写 Coming soon。价格填好之前，草稿里的价格、省多少、月供、发货天数写成 `$x,xxx`、`xx`（用户 12-24 定的占位；`snippets/os26-pdp.liquid` 的 `os26_draft`，正式主题里永远不出现，填了价格就自动消失，`check-soon.mjs` 守着）。方形宣传图、横幅和卖点合集是 ChatGPT 出底图、代码排字（`3d-models/cobra-galvo/promo/`，不在公开仓库里）。白底图、360° 和短片用的是 Codex 交的渲染，跟着 F30 / M60 切换。首页 Cobra 分页有它的卡片，不写价格：草稿里点开的是商品预览（地址在店铺字段 `os26.galvo_preview`），正式店里要等商品"上架"后卡片才出现。导航里 Cobra 的型号、Cobra 8/10/14 页的切换条已经有它（草稿里通向预览）；商品页末尾有 F30 和 M60 的对比；全站的机器对比里还没有它。

开售前：

- [ ] 团队给出：两个型号的价格和 SKU、运费、发货时间、整机尺寸和重量、电压和功耗、箱子里有什么（护目镜、脚踏带不带）、质保条款、能配的旋转轴型号、宣传册。
- [ ] 拿量产样机核对渲染图：外壳颜色、丝印、按键、背面接口、铭牌。Codex 的背面渲染带着样品铭牌（Class 2、CE、AC 110 V，和资料表的 Class 4 对不上），图库背面图和接口图上已经擦掉（`3d-models/cobra-galvo/work/plate.py`）；拿到真实铭牌后再补。两个型号的 360° 背面几帧和短片也要一起核对。
- [ ] 成品图（彩色金属、杯子、吊牌等）和场景图是 ChatGPT 出的，有实拍后换掉。
- [ ] 清掉草稿主题里没人用的 `assets/os26-tmp-galvo-*`（18 个，在后台的代码编辑器里删）。
- [ ] 质保条款写进质保政策页和 `scripts/pdp-plans.py` 的 `WARRANTY["galvo"]`（同时从 `WARRANTY_OPEN` 里拿掉 galvo），再去掉 `snippets/os26-pdp.liquid` 里"条款稍后公布"的两句（`check-pdp.mjs` 会提醒），购物车的质保标记（`scripts/cart-drawer-snippets.mjs`）一起改。
- [ ] 问答里的"什么时候能买"换掉；购买区加回运费和发货时间（方案里的 `delivery=`，现在是占位的 xx）。
- [ ] 从 `src/data/site.js` 的 `COMING_SOON` 里去掉它，再决定放进哪个菜单、分类和对比。
  商品一上架，Cobra 8/10/14 页的切换条（`theme-patches/product-list-nav.liquid`）和导航里 Cobra 的型号会自动出现它；同时在后台把它加进 Cobra 系列和激光机分类，否则从 `COMING_SOON` 拿掉后导航里会不见。
- [ ] 购物车里只有它时，推荐的只有 LightBurn 和培训，没有板材（`DRAWER_MATERIALS.galvo`）。团队确认它能打哪些材料、配哪个旋转轴后再加。
- [ ] 参数里"Machine & electrical"的尺寸、重量、电压、功耗现在写 `xx`（`scripts/pdp-plans.py` 的 `spec_table`，用 `owed(...)` 写的四行）：拿到真数字后改成普通的一行（去掉 `owed`）。用 `owed` 写的行在模板里带"数字还没确认"的勾，正式主题不显示带勾的行；机器一开售，`check-soon.mjs` 不让带勾的行留着，也不让写着 x 却没打勾的行过。
- [ ] 参数表组件（`sections/Product-specs-accordion.liquid`）和 Galvo 的商品模板（`templates/product.cobra-galvo.json`）要一起发到正式主题：新组件配旧模板，四行 x 会原样显示出来。
- [ ] 有宣传册表单后，把两处"See All Specs"/"Book A Free Call"换成 Download Brochure（`button`、`tiles`）；PDF 报价和快捷付款从 `COMING_SOON` 拿掉后自动出现。
- [ ] 视频模块、"What owners say"和页面导航里的"Reviews"先一起隐藏（12-24 用户定：还没有 Cobra Galvo 自己的用户内容）。有了自己的用户视频或评价后，删掉 `scripts/pdp-plans.py` 里 Galvo 的 `owners_later` 那一行，三处一起回来；评价区要显示本机评价，还得在 `src/data/site.js` 的 `reviewSeries` 和 `reviewSets` 里加上 Galvo，否则出来的仍是其他机型的评价。发布时 `sections/os26-pdp-highlights.liquid` 和 Galvo 的商品模板要一起发，旧组件不认得隐藏开关。视频模块第一张是自己的影片，后五张还是其他机器的用户，到时换掉。
- [ ] 随手买的六样是我们先选的，一次三样，可以换一批（`src/data/site.js` 的 `OWN_PICKS`：PiBurn Galvo Grip 旋转轴、LightBurn、FiltraBox Micro、Compact X 和它们的滤芯）。请团队确认 Galvo Grip 装得上这台机器；配件应用里给它配好推荐后，页面自动换成应用的那一组。
- [ ] 宣传图上的说法逐条核对：10,000 mm/s（振镜厂家的最高定位速度）、6.9 × 6.9 in、风冷、BSL 和 LightBurn、脚踏启动。
- [ ] 重新生成购买页模板和主题文件，跑一遍全部检查，再传进草稿。
- [ ] 后台核对 F30 和 M60 各自的 SKU 和价格，两个型号都要填价格（有一个是 0，商品页就不显示价格）。
- [ ] 在草稿里打开商品页核对：F30 和 M60 的价格都对，按钮不再写 Coming soon，助手点 "When can I order one?" 报的是新价格。商品还是"草稿"状态时加不进购物车，这一步先不测。

上面都通过了，才在后台把商品改成"上架"，并确认它发布到了"在线商店"渠道。分两种情况：

- **新版还没发布：** 商品先保持"草稿"，和新版一起上。新版发布后马上改成"上架"，再做下面的核对。
- **新版已经是正式主题：** 只更新草稿不够，正式店还会写 Coming soon、加不进购物车。先征得用户同意，把这次重新生成的文件传进当时的正式主题，再把商品改成"上架"。

两种情况最后都要在**正式店**核对，都通过才算开售：

- [ ] 首页卡片带上价格，点开是商品页。
- [ ] F30 和 M60 各加一次购物车，都能加进去，价格和型号对。加不进去就先把商品改回"草稿"再查。

## 博客（发布后做）

**已提前单独上线（2026-12-14，Trung 要求）。** 没有发布整个草稿：用 Shopify 命令行把 134 个新版文件（全部 `os26-*`，外加 `templates/blog.os26.json` 和 `templates/page.os26-topic.json`）推进正式主题，只加不删（`shopify theme push --nodelete`），正式店原有文件一个没改；然后把博客模板换成 `os26`、6 个分类页去掉 `seo.hidden`。下面第 12–14 步已在正式店核对通过，第 15 步交给 Trung。以后博客代码再改，要同时推到正式主题（同样只推改动的 `os26-*` 文件），否则正式店和草稿会不一致。

12. 博客首页：在后台把博客 "Blogs"（topic）的模板改成 `blog.os26`，不带参数打开 `/blogs/topic` 确认是新版。
13. 6 个分类页（buyer-guide、business-ideas、user-story、inspiration、how-to、news）：模板已经设成 `page.os26-topic`，发布后自动生效。逐个去掉"不让搜索引擎收录"：后台页面里取消"隐藏此页面"（字段 `seo.hidden`），然后打开 `/pages/inspiration` 看源代码，确认没有 `noindex`。
14. 打开 `/blogs/topic/tagged/inspiration`，源代码里的 canonical 要指向 `/pages/inspiration`。再打开 `/blogs/topic/tagged/inspiration?page=2`，canonical 要是它自己，页面上是 9 篇文章。
15. 让 Trung 用谷歌的结构化数据测试看一遍博客首页、一个分类页、一篇文章：每种数据只出现一次。
    - 文章里的机器卡片随草稿一起生效（用户 12-23 定，不提前单独上）。先确认 `/pages/help-me-choose` 已换成 `page.os26-finder`，再打开 `/blogs/topic/laser-engraving-projects`：有 3 张卡片，价格对，点 Find my laser 弹出选机，新标签页打开也进得去选机页。

## 回退

- XRF Gen2 要重新停售：把它放回 `COMING_SOON` 并上传，商品改回"不公开列出"、移出 X 系列和激光机分类，38W 和 70W 改成"缺货时停止销售"，38W 和 70W 在**每个能发货的仓库**里可售的库存都移到"安全库存"（两种功率都要看，补过货的 70W 也算）。做完用一个停售前就放了 38W 和 70W 的旧购物车试一次：两种都结不了账才算停住。
- 首页：把 `index.legacy.json` 的内容写回 `index.json`。
- 分类页：把模板改回第 6 步记下的原值。
- 单独的页面：**换回旧主题不会自动换回页面模板**，要按"页面模板对照表"逐个改回原模板。改完打开 /pages/onelaser-loan-form，确认贷款申请表单显示出来、能填；再打开 /pages/financing 和 /pages/contact-us 各看一眼。
- 博客：把博客模板改回默认；分类页重新勾上"隐藏此页面"。文章的分类标签、摘要、主分类字段不用退（旧版页面不显示它们）。
- 整个主题：在后台重新发布上一个正式主题（194429550626）。

## 页面模板对照表

| 页面 | 新模板 | 原模板（回退用） |
|---|---|---|
| /pages/sales-consultation | `page.os26` | `page.sale` |
| /pages/financing | `page.os26-financing` | `page.financing-v3` |
| /pages/payment-methods | `page.os26-payment` | `page.payment-methods` |
| /pages/about-us | `page.os26-about` | `page.about-us-v2` |
| /pages/onelaser-loan-form | `page.os26-loan` | `page.ascentium-loan-form` |
| /pages/contact-us | `page.os26-contact` | `page.contact` |
| /pages/after-sales-service | `page.os26-ticket` | `page.after-sales-service` |
| /pages/laser-engraving-community | `page.os26-community` | `page.community` |
| /pages/testimonials | `page.os26-stories` | `page.user-testimonial` |
| /pages/onelaser-rewards | `page.os26-rewards` | `page.onelaser-loyalty-program` |
| /pages/partners | `page.os26-partners` | `page.partner` |
| /pages/help-me-choose | `page.os26-finder` | `page.finder`（模板不存在，旧页是空的） |
| /pages/reviews | `page.os26-reviews` | `page.reviews`（模板不存在，旧页是空的） |

「全部分类」（`templates/list-collections.json`）、搜索（`search.json`）、404（`404.json`）直接写在草稿主题的默认模板里，发布主题就生效，不用在后台换；旧内容备份在 `theme-patches/before/`。

## 激光参数页（发布后做，要你确认）

新版页面用模板 `page.os26-settings`（只在草稿主题里），地址不变：`/pages/laser-cutter-engraving-settings-for-different-materials`。上线前预览：在这个地址后加 `?view=os26-settings&preview_theme_id=194680389666`。

1. 发布草稿主题后，在后台把这个页面的模板改成 `page.os26-settings`。先记下它现在用的模板，回退时改回去。
2. 打开这个地址（不带参数）：手机和电脑各看一次，换功率、搜索材料、点分类都要有反应。
3. 参数全部来自旧页面，逐格核对过（`node scripts/check-laser-settings.mjs --live`）。以后旧页面改了参数：先跑 `node scripts/fetch-live-settings.mjs`，看改动，再重新构建上传。

## 预订改用备注（随草稿主题一起生效）

- 草稿主题里，缺货机器加购时写一行备注 "Pre-order: Ships within 30 business days"，不再带预订应用（syncX）的方案，购物车才会出现真实的快捷支付。正式店上线前仍带方案。
- 上线前告诉处理订单的同事：上线后的预订单看商品下面的 "Pre-order" 备注识别，预订应用不再统计这些订单。
- syncX 的活动不要停：哪些机器在预订、几天发货，都从它读。一台机器挂着几个活动时，已结束的不算，其余取最新的（`snippets/os26-preorder-plan.liquid`，跟主题一起生效）；换活动时把旧的结束掉。
- 回退：把 `snippets/preorder-selling-plan-guard.liquid` 换回上一个正式主题里的版本，并回退 `src/shopify/preorder.js` 的对应改动。
