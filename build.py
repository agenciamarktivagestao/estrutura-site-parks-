"""Monta o site em dist/ a partir de src/ e public/.

    python3 build.py

dist/index.html   site completo, pronto para hospedar (Netlify ou qualquer servidor estático)
dist/artifact.html mesma página sem <head>, usada só para a prévia no Claude
dist/img, dist/video, netlify.toml, _headers  copiados de public/
dist/robots.txt, dist/sitemap.xml  gerados aqui, com o SITE_URL
"""
import datetime, pathlib, re, shutil

# Endereço oficial do site: usado no canonical, nas tags de compartilhamento (WhatsApp, LinkedIn etc.),
# nos dados estruturados, no robots.txt e no sitemap.xml. Cópias em outros endereços apontam para ele.
SITE_URL = "https://www.parksdatacenters.com.br"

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
head = re.sub(r'<meta name="claude:[^>]*>\n?', "", head).replace("%SITE_URL%", SITE_URL)
desc = re.search(r'<meta name="description" content="([^"]*)"', head).group(1)
title = re.search(r'data-title="([^"]*)"', pages).group(1)  # título da página inicial
social = (
    '<link rel="icon" type="image/png" href="img/favicon.png">\n'
    '<meta name="robots" content="index, follow, max-image-preview:large">\n'
    '<link rel="canonical" href="' + SITE_URL + '/">\n'
    '<meta property="og:type" content="website">\n'
    '<meta property="og:locale" content="pt_BR">\n'
    '<meta property="og:site_name" content="PARKS DATA CENTERS">\n'
    '<meta property="og:title" content="' + title + '">\n'
    '<meta property="og:description" content="' + desc + '">\n'
    '<meta property="og:image" content="' + SITE_URL + '/img/og.jpg">\n'
    '<meta property="og:image:width" content="1200">\n'
    '<meta property="og:image:height" content="630">\n'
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

# Mecanismos de busca: robots.txt libera tudo e indica o sitemap; o sitemap lista o endereço oficial.
hoje = datetime.date.today().isoformat()
(dist / "robots.txt").write_text("User-agent: *\nAllow: /\n\nSitemap: " + SITE_URL + "/sitemap.xml\n", encoding="utf-8")
(dist / "sitemap.xml").write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n'
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    "  <url><loc>" + SITE_URL + "/</loc><lastmod>" + hoje + "</lastmod></url>\n"
    "</urlset>\n", encoding="utf-8")
