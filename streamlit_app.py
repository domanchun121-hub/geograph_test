from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components


APP_DIR = Path(__file__).parent
DEMO_COMPONENT_HTML = APP_DIR / "streamlit_static" / "component.html"


st.set_page_config(
    page_title="China Province Drag Map Demo",
    layout="wide",
    initial_sidebar_state="collapsed",
)

st.markdown(
    """
    <style>
      .block-container {
        max-width: 1500px;
        padding: 0.75rem 1rem 1rem;
      }

      [data-testid="stToolbar"],
      [data-testid="stDecoration"],
      [data-testid="stStatusWidget"] {
        display: none;
      }

      iframe {
        border-radius: 12px;
      }
    </style>
    """,
    unsafe_allow_html=True,
)

if not DEMO_COMPONENT_HTML.exists():
    st.error("Missing streamlit_static/component.html. Run `npm run export:streamlit` first.")
    st.stop()

components.html(
    DEMO_COMPONENT_HTML.read_text(encoding="utf-8"),
    height=980,
    scrolling=True,
)
