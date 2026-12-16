"""Monta o site em dist/ a partir de src/ e public/.

    python3 build.py

dist/index.html   site completo, pronto para hospedar (Netlify ou qualquer servidor estático)
dist/artifact.html mesma página sem <head>, usada só para a prévia no Claude
dist/img, dist/video, netlify.toml, _headers  copiados de public/
"""
import pathlib, re, shutil

# Endereço público do site: usado nas tags de compartilhamento (WhatsApp, LinkedIn etc.).
# Trocar quando o domínio definitivo estiver no ar.
SITE_URL = "https://parksdatacenters.netlify.app"

root = pathlib.Path(__file__).parent
src, public, dist = root / "src", root / "public", root / "dist"

# Ordem das páginas no arquivo final (cada uma é um <section class="page" id="...">).
ORDER = ["inicio", "data-center", "disponibilidade", "colocation", "parks-cloud", "protecao", "sobre", "parceiros", "contato"]
# Ordem dos scripts: as funções de core.js são usadas por todos; pages.js dá a partida.
JS_FILES = ["mapdata.js", "core.js", "tech.js", "intro.js", "map.js", "tier.js", "power.js", "pages.js"]

pages = "\n".join((src / "pages" / f"{name}.html").read_text(encoding="utf-8") for name in ORDER)
css = (src / "style.css").read_text(encoding="utf-8")
js = "\n".join((src / "js" / f).read_text(encoding="utf-8") for f in JS_FILES)
shell = (src / "shell.html").read_text(encoding="utf-8")
style, script = "<style>\n" + css + "\n</style>", "<script>\n" + js + "\n</script>"

# Arquivos estáticos. Esvazia dist/ sem apagar a pasta, para o serve.py continuar funcionando entre builds.
dist.mkdir(exist_ok=True)
for item in dist.iterdir():
    shutil.rmtree(item) if item.is_dir() else item.unlink()
shutil.copytree(public, dist, dirs_exist_ok=True)

# Prévia no Claude (fragmento, sem <html>/<head>)
artifact = shell.replace("<!--STYLE-->", style).replace("<!--PAGES-->", pages).replace("<!--SCRIPT-->", script)
(dist / "artifact.html").write_text(artifact, encoding="utf-8")

# Site completo: tudo o que está antes de <!--STYLE--> em shell.html vai para o <head>
head, body = shell.split("<!--STYLE-->", 1)
head = re.sub(r'<meta name="claude:[^>]*>\n?', "", head)
desc = re.search(r'<meta name="description" content="([^"]*)"', head).group(1)
title = re.search(r'data-title="([^"]*)"', pages).group(1)  # título da página inicial
social = (
    '<link rel="icon" type="image/png" href="img/favicon.png">\n'
    '<link rel="canonical" href="' + SITE_URL + '/">\n'
    '<meta property="og:type" content="website">\n'
    '<meta property="og:locale" content="pt_BR">\n'
    '<meta property="og:site_name" content="PARKS Data Centers">\n'
    '<meta property="og:title" content="' + title + '">\n'
    '<meta property="og:description" content="' + desc + '">\n'
    '<meta property="og:image" content="' + SITE_URL + '/img/og.jpg">\n'
    '<meta property="og:url" content="' + SITE_URL + '/">\n'
    '<meta name="twitter:card" content="summary_large_image">\n'
)
base = ('<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
        '<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}'
        'body{margin:0}img{max-width:100%}[hidden]{display:none!important}</style>\n')
head = re.sub(r"<title>.*?</title>", lambda m: "<title>" + title + "</title>", head, count=1)
body = body.replace("<!--PAGES-->", pages).replace("<!--SCRIPT-->", script)
full = ('<!doctype html>\n<html lang="pt-BR">\n<head>\n' + base + head.strip() + "\n" + social + style
        + "\n</head>\n<body>\n" + body.strip() + "\n</body>\n</html>\n")
(dist / "index.html").write_text(full, encoding="utf-8")
print("dist/index.html", len(full) // 1024, "KB")
