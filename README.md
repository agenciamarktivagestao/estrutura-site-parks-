# PARKS Data Centers · site institucional

Site estático, sem framework e sem dependências: HTML, CSS e JavaScript puros.
Todas as páginas ficam num único `index.html`. A navegação é feita por âncora: `#data-center`, `#colocation` etc.

Publicado hoje em https://parksdatacenters.netlify.app

## Como rodar

Só precisa de Python 3, que já vem no macOS e no Linux.

```bash
python3 build.py              # monta a pasta dist/
python3 serve.py 8080 dist    # servidor local em http://localhost:8080
```

Use o `serve.py` em vez de abrir o arquivo direto. Ele aceita requisições parciais (Range), sem as quais os vídeos não pulam de trecho.
Depois de editar qualquer arquivo em `src/`, rode `python3 build.py` de novo.

## Pastas

```
src/
  shell.html        <head> (título, descrição, dados estruturados), menu, rodapé, ícones (sprite SVG)
  style.css         todo o visual; variáveis de cor e fonte no topo (:root)
  pages/*.html      uma seção por página, na ordem definida em build.py
  js/
    core.js         utilitários, rotas por âncora, troca de página, contadores, vídeos, formulários
    intro.js        entrada (logo + zoom), animação da frase "O data center do Sul do Brasil"
    tech.js         WhatsApp, relógio, efeitos de grade e circuito, diagrama de operação
    map.js          mapa do Sul e comparador de imagens
    mapdata.js      contorno dos estados do mapa
    tier.js         simulador da página Infraestrutura e disponibilidade
    power.js        diagrama de energia animado da home
    pages.js        inicialização de cada página e partida do site (boot)
public/             copiado como está para dist/: img/, video/, netlify.toml, _headers
assets-src/         imagens originais em alta e arquivos que não estão em uso
build.py            junta tudo em dist/index.html
serve.py            servidor local de teste
dist/               gerado pelo build; não editar à mão
```

## Onde mexer

| Quero mudar | Arquivo |
|---|---|
| Textos de uma página | `src/pages/<página>.html` |
| Menu, rodapé, ícones | `src/shell.html` |
| Cores, fontes, espaçamentos | `src/style.css` (variáveis em `:root`) |
| Título e descrição de cada página no Google | atributos `data-title` e `data-desc` na 1ª linha de cada `src/pages/*.html` |
| Descrição da home, dados da empresa (JSON-LD) | `src/shell.html` |
| Domínio usado nas tags de compartilhamento | `SITE_URL` no topo de `build.py` |
| Número do WhatsApp | `WHATSAPP.numero` em `src/js/tech.js` (formato `5551999999999`) |
| Tempo da entrada (logo parado, zoom) | `INTRO` no topo de `src/js/intro.js` (`hold: 1100`, `zoom: 1800`, em ms) |
| Imagens e vídeos | `public/img`, `public/video` (webp para imagens; vídeos com versão `-m` para celular) |

Nova página: crie `src/pages/nome.html` com `<section class="page" id="nome" data-title="..." data-desc="..." hidden>`. Depois inclua `nome` em `ORDER` (build.py) e em `ROUTES` (src/js/core.js). O link fica `href="#nome"`. Para cair numa seção dentro da página, acrescente `data-section="id-da-seção"`.

Ícones: são `<symbol>` no topo de `src/shell.html`, usados com `<svg><use href="#i-nome"/></svg>`. Padrão: grade 24×24, traço 1,5, cantos retos (`stroke-linecap="square"`, `stroke-linejoin="miter"`). O detalhe de destaque usa `style="fill:var(--ic-ac,currentColor)"`, que fica azul em fundo claro e amarelo em fundo escuro.

## Publicar na Netlify

`dist/` já é a pasta pronta para publicar, com `netlify.toml` e `_headers` dentro. Há duas formas:

- Pelo painel: no projeto, em **Deploys**, arraste a pasta `dist` para a área de upload.
- Pela linha de comando:
  ```bash
  netlify deploy --prod --dir=dist
  ```

Ao mudar para o domínio definitivo, troque `SITE_URL` em `build.py` e rode o build.

## Pendências

- **Formulários** (Contato e Parceiros): hoje só validam os campos e mostram uma mensagem. Falta ligar ao destino real, por exemplo Netlify Forms, e-mail ou o CRM da Parks. Ver `setupForms` em `src/js/core.js` (atributo `data-demo-form`).
- **WhatsApp**: falta o número comercial. Sem ele, o botão leva para a página de Contato.
- **Vídeo da primeira tela**: será substituído pelo vídeo da produtora. Arquivos: `public/video/projeto-hero.mp4` (computador), `projeto-hero-m.mp4` (celular) e a imagem de capa `public/img/poster-projeto.webp`. Mantenha os mesmos nomes, ou troque em `src/pages/inicio.html`.
- **SEO**: cada página já tem título e descrição próprios. Mas, como tudo é um arquivo só com rotas `#`, o Google indexa uma página única. Para indexar cada aba separada, é preciso gerar uma URL por página (`/colocation/` etc.) e um `sitemap.xml`.
- **A validar com a Parks**: e-mail de contato, status oficial da certificação Tier III, autorização de uso das imagens do projeto (DCR Arquitetura) e a oferta de diagnóstico gratuito.

## Regras de conteúdo combinadas com o cliente

- O data center está em obras. Falar sempre em projeção: "projetado para o padrão Tier III", "inauguração prevista para o fim de 2026", "capacidade planejada". Nunca como se já estivesse operando.
- A comunicação é centrada no data center, sem falar das outras divisões do Grupo Parks.
- Sem emoji. Visual técnico e sóbrio: sem texto em degradê, brilhos ou selos girando.
- Público: empresas que faturam mais de R$ 50 milhões por ano. A home gera valor; as páginas internas são consultivas e levam para uma conversa com um especialista.
