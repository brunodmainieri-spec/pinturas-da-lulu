# Monta dist/index.html: arquivo unico, fontes embutidas, funciona offline.
import base64
from pathlib import Path

H = Path(__file__).parent
fonts = [
    ("Fraunces", "normal", "500", "Fraunces-normal-500.woff2"),
    ("Fraunces", "italic", "500", "Fraunces-italic-500.woff2"),
    ("Nunito", "normal", "400", "Nunito-normal-400.woff2"),
    ("Nunito", "normal", "600", "Nunito-normal-600.woff2"),
    ("Nunito", "normal", "800", "Nunito-normal-800.woff2"),
]
css = "\n".join(
    f"@font-face{{font-family:'{f}';font-style:{s};font-weight:{w};font-display:swap;"
    f"src:url(data:font/woff2;base64,{base64.b64encode((H/'fonts'/fn).read_bytes()).decode()}) format('woff2')}}"
    for f, s, w, fn in fonts
)
t = (H / "src/template.html").read_text(encoding="utf-8")
t = (t.replace("/*FONTS*/", css)
      .replace("<!--GUIDE-->", (H / "src/guide.html").read_text(encoding="utf-8"))
      .replace("/*SPECTRAL*/", (H / "spectral.js").read_text(encoding="utf-8"))
      .replace("/*SOLVER*/", (H / "src/solver.js").read_text(encoding="utf-8")))
out = H / "dist/index.html"
out.parent.mkdir(exist_ok=True)
out.write_text(t, encoding="utf-8")
print(out, round(out.stat().st_size / 1024), "KB")
