# Checklist do site — o que todo site precisa (adaptado ao ClassWars)

Pesquisa feita em 21/12/2026. Contexto: público a partir de 13 anos (menores de idade), Brasil, LGPD e ECA Digital, site de jogos, hospedado no Lovable.

Legenda: ✅ feito · ⏳ falta · ❌ não se aplica (com o motivo)

## Fontes consultadas

- Front-End Checklist (GitHub, thedaviddias) — https://github.com/thedaviddias/Front-End-Checklist e https://frontendchecklist.io
- Web launch checklist (GitHub) — https://github.com/hungrysandwichclub/web-launch-checklist
- Smashing Magazine, "15 Essential Checks Before Launching Your Website" — https://www.smashingmagazine.com/2009/04/15-essential-checks-before-launching-your-website/
- Listas de lançamento (Shopify, WebsiteSetup, Semrush) — https://www.shopify.com/blog/website-checklist · https://websitesetup.org/website-launch-checklist/
- LGPD art. 14 comentado — https://www.aurum.com.br/blog/lgpd-comentada/art-14-lgpd/ · Serpro — https://serpro.gov.br/lgpd/noticias/criancas-adolescentes-lgpd-lei-geral-protecao-de-dados-pessoais
- Enunciado CD/ANPD nº 1/2023 (bases legais para dados de crianças e adolescentes) — https://www.gov.br/participamaisbrasil/enunciado-criancas-e-adolescentes
- ECA Digital (Lei 15.211/2025), em vigor desde 17/03/2026 — https://www12.senado.leg.br/noticias/materias/2026/03/17/eca-digital-para-protecao-on-line-de-criancas-e-adolescentes-entra-em-vigor · https://canaltech.com.br/internet/pontos-para-entender-o-eca-digital-que-entra-em-vigor-nesta-terca-17/
- Selo do Lovable — https://lovable.dev/faq/projects/settings/hide-lovable-badge (forma oficial) e código público no GitHub que usa o seletor `#lovable-badge`
- Referências de interface de sites de jogos populares com jovens: chess.com e Duolingo (botão "físico" com borda inferior que afunda ao clicar), lichess (simplicidade, sem anúncio, créditos de código aberto).

## 1. Conteúdo e páginas

| Item | Status | Observação |
|---|---|---|
| Página inicial curta, com proposta clara e um botão principal | ✅ | `/` refeita: frase, placar de exemplo, "Entrar com Google", 6 jogos, linha de confiança |
| Página Sobre | ✅ | `/sobre`: como funciona, segurança, escolas, contato, créditos |
| FAQ com perguntas reais | ✅ | `/faq`: grátis, idade, autorização da escola, nome abreviado, telefone, escola fora da lista, troca, apagar conta, cookies, assédio |
| Termos de Uso e Privacidade | ✅/⏳ | Existem (provisórios). **Revisão por advogado antes do lançamento** |
| Canal de contato | ⏳ | Logado: Suporte. Sem conta: falta um e-mail público (constante `CONTACT_EMAIL` em `src/routes/sobre.tsx`, vazia até o dono criar) |
| Página 404 própria | ✅ | Placar "404" em dígitos de 7 segmentos, links para início e FAQ, status HTTP 404 |
| Página de erro própria | ✅ | "Travou aqui." com tentar de novo (erro dentro do app). O fallback de erro fatal do servidor (`src/lib/error-page.ts`) é do Lovable e não foi mexido |
| Créditos de código aberto (Stockfish GPLv3) | ✅ | Em `/sobre#creditos`, com link do código-fonte. A dúvida jurídica da GPL continua para o advogado |
| Canal de denúncia externo (SaferNet) | ✅ | Link em `/sobre` |
| Verificação do sorteio | ✅ | Link "Verificar sorteio" no rodapé |

## 2. SEO e compartilhamento

| Item | Status | Observação |
|---|---|---|
| `<title>` e description únicos por página | ✅ | Helper `pageHead()` em `src/components/landing/seo.ts` |
| Open Graph + Twitter card | ✅ | og:title, description, url, image (1200×630), site_name, locale |
| Imagem OG | ✅ | `public/og.png` (gerada a partir de HTML, mesma tipografia do site) |
| URL canônica | ✅ | Usa `https://classwars.lovable.app` — **trocar `SITE_URL` quando o domínio próprio estiver no ar** |
| robots.txt | ✅ | Libera páginas públicas, bloqueia telas logadas e `/u/`, `/desafio/` (perfis de menores não devem ir para o Google) |
| sitemap.xml | ✅ | `public/sitemap.xml` com as páginas públicas |
| Dados estruturados | ✅ | FAQPage (JSON-LD) em `/faq` |
| Cadastrar no Google Search Console | ⏳ | Precisa do domínio final e da conta do dono |
| `lang` do HTML | ✅ | `pt-BR`; troca para `en` junto com o seletor de idioma |

## 3. Ícones e PWA

| Item | Status | Observação |
|---|---|---|
| Favicon SVG | ✅ | Já existia |
| apple-touch-icon | ✅ | Já existia (192 px). Ideal: 180×180 dedicado (⏳) |
| manifest.json | ✅ | Ganhou `id`, `scope`, descrição, categorias e ícone *maskable* próprio (`icon-maskable-512.png`) |
| theme-color | ✅ | `#0A0A0A` |
| Service worker / offline | ⏳ | Aviso de "sem conexão" já existe; cache offline fica para a fase da Play Store (TWA) |

## 4. Acessibilidade

| Item | Status | Observação |
|---|---|---|
| Link "pular para o conteúdo" | ✅ | Escondido até receber foco (primeiro Tab) |
| Foco visível de alto contraste | ✅ | Contorno de 3 px: limão no escuro, preto no claro |
| Contraste de cores | ✅ | Texto principal branco/preto; limão só com texto preto em cima |
| `prefers-reduced-motion` | ✅ | Todas as animações novas desligam; interruptor troca na hora; placar fica parado |
| Interruptor de tema acessível | ✅ | `role="switch"`, `aria-checked`, Enter/Espaço, título descritivo |
| Alvos de toque ≥ 44 px | ✅ | Botões, links do rodapé (36–44 px), FAQ |
| Placar animado não incomoda leitor de tela | ✅ | `role="img"` com descrição fixa; números internos ficam ocultos para leitores |
| Teste com leitor de tela real (TalkBack/VoiceOver) | ⏳ | Fazer com aparelho |

## 5. Desempenho

| Item | Status | Observação |
|---|---|---|
| Fontes com `display=swap` | ✅ | Google Fonts com `display=swap`; removida a fonte Instrument Serif (não usada) e o preload de `.ttf` que baixava a fonte duas vezes |
| Sem layout shift no topo | ✅ | Placar com tamanho fixo; nenhuma imagem acima da dobra |
| Página pública sem chamadas ao banco | ✅ | Nada do Supabase é buscado na `/` |
| Hospedar as fontes no próprio site | ⏳ | Tira a dependência do Google Fonts (melhor para privacidade/LGPD e velocidade). Exige baixar os `.woff2` para `public/fonts` |
| Imagens em WebP/AVIF com tamanho certo | ⏳ | Fotos ainda não existem (dono vai gerar) |

## 6. Segurança

| Item | Status | Observação |
|---|---|---|
| Content-Security-Policy | ✅ | Em `src/server.ts`. Libera Lovable Cloud/Supabase (HTTPS + WebSocket), login pelo broker do Lovable, Google Fonts, Stockfish em WebAssembly (`'wasm-unsafe-eval'`, testado: o motor respondeu `bestmove`) e o editor do Lovable como moldura |
| `script-src` sem `'unsafe-inline'` | ⏳ | O TanStack Start injeta scripts inline de hidratação; dá para trocar por *nonce* depois |
| X-Content-Type-Options, Referrer-Policy, Permissions-Policy | ✅ | Câmera liberada só para o próprio site (leitor de QR) |
| Proteção contra o site ser embutido por terceiros | ✅ | `frame-ancestors` (só o próprio site e o editor do Lovable). Não usei `X-Frame-Options: DENY` porque quebraria a pré-visualização do Lovable |
| HSTS | ✅ | Enviado quando a página vem por HTTPS |
| Redirecionamento aberto | ✅ | `/entrar?voltar=` só aceita caminhos internos (`/…`, nunca `//…`) |
| Segredos fora do código | ✅ | Só a chave pública do Supabase no `.env` (normal) |
| COOP (Cross-Origin-Opener-Policy) | ❌ | Não ativado: quebraria a janela de login do Google, que conversa com o site por `postMessage` |

## 7. Privacidade, LGPD e ECA Digital (menores de idade)

| Item | Status | Observação |
|---|---|---|
| Idade mínima declarada e bloqueio | ✅ | 13+, bloqueio no cadastro (já existia) |
| Mínimo de dados públicos | ✅ | Só nome abreviado; explicado na home, Sobre e FAQ |
| Aviso de cookies | ❌ hoje | Só usamos armazenamento essencial (sessão, tema, idioma). Sem cookies de propaganda/rastreamento, banner não é exigido; isso está explicado no FAQ. **Quando entrar o AdSense, vira obrigatório** um banner de consentimento — e, para menores, anúncios personalizados devem ficar desligados |
| Apagar conta | ✅ | Já existe em Configurações; explicado no FAQ |
| Melhor interesse da criança/adolescente (LGPD art. 14) | ✅/⏳ | Princípio seguido no desenho; precisa constar na Política de Privacidade revisada |
| Consentimento dos pais | ⏳ | Pela LGPD é exigido para **crianças** (até 12). Como o mínimo é 13, não se aplica diretamente, mas a ANPD aceita outras bases legais para adolescentes — **confirmar com o advogado** |
| ECA Digital: verificação de idade confiável (não só autodeclaração) | ⏳ | A lei (em vigor desde 17/03/2026) pede mecanismos de verificação de idade e de supervisão parental em jogos acessíveis a menores; a regulamentação da ANPD define os métodos. **Ponto de atenção para o advogado e para o roadmap** |
| ECA Digital: ferramentas de supervisão parental | ⏳ | Não existe hoje. Ideia: página/convite para o responsável ver tempo de jogo e configurações de chat |
| Nada de "loot box"/compra para ganhar | ✅ | Prêmios só virtuais e gratuitos |
| Encarregado (DPO) e identificação do responsável | ⏳ | Precisa constar nos Termos/Política revisados |

## 8. Marca e hospedagem

| Item | Status | Observação |
|---|---|---|
| Esconder selo "Edit with Lovable" | ✅ (via CSS) | `#lovable-badge`, `#lovable-badge-close` e links com `utm_source=lovable-badge` escondidos em `src/styles.css`. **A forma oficial é a opção "Hide Lovable badge" do plano pago, ou publicar em outra hospedagem/domínio próprio. Esconder por CSS no plano gratuito pode ir contra os termos do Lovable** |
| Domínio próprio | ⏳ | `classwarsapp.com` (compra pendente pelo dono) |
| E-mail no domínio | ⏳ | Ex.: contato@ e privacidade@ |
