# 初中地理中国省份拖拽填图 Demo

这是一个面向初中地理练习的最小可运行 Demo。学生把省级行政区名称拖拽到中国地图对应区域，系统即时判断正确或错误，并记录分数和错题。

当前目标是验证核心交互，不是正式教学平台。

## 功能范围

已包含：

- 中国省级地图可视化
- 34 个省级行政区名称标签
- 拖拽标签到地图区域
- 点击标签后双击地图区域完成放置
- 地图放大、缩小和重置
- 地图省名显示 / 隐藏切换
- 正确 / 错误判断
- 正确区域绿色高亮
- 错误区域短暂红色提示
- 分数统计
- 简单错题列表
- 重新开始练习
- 本地保存练习状态
- Streamlit 页面嵌入版本，方便分享给没有前端环境的人使用

明确不包含：

- 登录和账号系统
- 后端服务
- 世界地图
- 省会、山脉、水系等扩展内容
- 复杂关卡系统
- 排行榜
- AI 答疑
- 移动端深度适配

## 技术栈

- React
- TypeScript
- Vite
- dnd-kit
- SVG 矢量地图
- localStorage
- Streamlit

## 项目结构

```text
.
├── src/
│   ├── App.tsx              # 练习主界面和拖拽逻辑
│   ├── App.css              # 页面和地图状态样式
│   ├── main.tsx             # React 入口
│   └── data/
│       └── provinces.ts     # 省级矢量路径数据
├── scripts/
│   └── export-streamlit.mjs # 将 Vite 构建结果导出为 Streamlit 可嵌入 HTML
├── streamlit_static/
│   ├── component.html       # Streamlit 当前使用的嵌入文件
│   └── demo.html            # 独立静态 HTML 版本
├── streamlit_app.py         # Streamlit 入口
├── requirements.txt         # Streamlit Python 依赖
├── package.json             # 前端依赖和脚本
└── README.md
```

## 本地前端开发

第一次运行：

```bash
npm install
npm run dev
```

然后打开 Vite 提示的本地地址，通常是：

```text
http://127.0.0.1:5173/
```

构建检查：

```bash
npm run build
```

类型检查：

```bash
npm run typecheck
```

## Streamlit 本地运行

如果要用 Streamlit 方式给别人演示，先导出静态文件：

```bash
npm run export:streamlit
```

安装 Python 依赖：

```bash
python -m pip install -r requirements.txt
```

启动 Streamlit：

```bash
python -m streamlit run streamlit_app.py
```

启动后浏览器会打开本地页面，通常是：

```text
http://localhost:8501/
```

## 部署到 Streamlit Community Cloud

1. 把项目推送到 GitHub 仓库。
2. 打开 Streamlit Community Cloud 并新建 App。
3. 选择这个 GitHub 仓库和分支。
4. Main file path 填写：

```text
streamlit_app.py
```

5. 确认仓库中包含这些文件：

```text
requirements.txt
streamlit_app.py
streamlit_static/component.html
streamlit_static/demo.html
```

部署完成后，把 Streamlit 生成的网页链接发给别人即可。访问者不需要安装 Node、npm、Vite 或 Python 环境。

## 修改后如何更新发布版本

每次修改 `src/` 里的 React/Vite 代码后，都需要重新生成 Streamlit 静态文件：

```bash
npm run export:streamlit
```

然后提交更新后的文件，尤其是：

```text
streamlit_static/component.html
streamlit_static/demo.html
```

如果只改了 `streamlit_app.py` 或说明文档，不需要重新执行导出命令。

## 地图数据说明

当前版本优先保证 Demo 交互跑通。省级区域已经使用 SVG path 作为拖拽投放目标，但地图数据仍应视为演示级素材。

如果要正式公开发布或用于长期教学分发，建议替换为自然资源部标准地图服务提供的官方标准地图矢量素材，并核对审图号、南海诸岛、断续线、台湾、海南、香港、澳门等必要地图要素。

## 给使用者的说明

打开页面后直接进入练习：

1. 从“待填省级行政区”中拖动一个名称标签。
2. 把标签放到地图上对应省份区域。
3. 也可以先点击一个名称标签，再双击地图上的目标区域。
4. 放对后区域变绿色，分数增加。
5. 放错后目标区域短暂变红，并加入错题列表。
6. 点击“重新开始”可以清空当前练习记录。
