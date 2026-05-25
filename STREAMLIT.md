# Streamlit 部署说明

这个版本把 Vite 构建后的前端打包成 `streamlit_static/demo.html`，再由 `streamlit_app.py` 嵌入展示。访问者只需要打开 Streamlit 页面，不需要安装 Node、npm 或本项目依赖。

## 本地预览

```bash
npm run export:streamlit
python -m pip install -r requirements.txt
python -m streamlit run streamlit_app.py
```

## Streamlit Community Cloud

1. 把仓库推到 GitHub。
2. 在 Streamlit Community Cloud 新建 app。
3. Main file path 填：

```text
streamlit_app.py
```

4. 确认仓库里包含：

```text
requirements.txt
streamlit_app.py
streamlit_static/demo.html
```

之后分享 Streamlit 生成的链接即可。

## 前端改动后的更新方式

每次修改 React/Vite 代码后，重新生成 Streamlit 静态文件：

```bash
npm run export:streamlit
```

然后提交更新后的 `streamlit_static/demo.html`。

