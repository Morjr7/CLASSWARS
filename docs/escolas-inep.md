# Escolas (INEP) e municípios (IBGE)

## Situação em 21/12/2026

- **Pronto:** estrutura no banco (migração `0003_escolas_inep_busca`), busca nova de escolas e de cidades, gerador do SQL (`scripts/escolas/gerar_sql.py`) testado com uma amostra fictícia e validado num Postgres em memória.
- **Falta:** gerar o SQL com os dados reais. O download do INEP **não foi possível** nesta sessão: o servidor `download.inep.gov.br` envia o certificado TLS **sem o certificado intermediário** ("RNP ICPEdu GR46 OV TLS CA 2025", emitido pela GlobalSign Root R46). Navegadores completam a cadeia sozinhos; `curl`/Python não. O endereço oficial do intermediário (`secure.globalsign.com`) está bloqueado na rede da sessão na nuvem. Não desligamos a verificação TLS (seria inseguro).

## Fonte

- Microdados do Censo Escolar (INEP): https://www.gov.br/inep/pt-br/acesso-a-informacao/dados-abertos/microdados/censo-escolar
- Arquivo: `https://download.inep.gov.br/dados_abertos/microdados_censo_escolar_<ANO>.zip` (use o ano mais recente: 2025; se não existir, 2024).
- Dentro do zip: `microdados_ed_basica_<ANO>.csv` (separador `;`, codificação latin-1). O gerador lê direto do zip, sem extrair.
- Municípios: códigos IBGE de 7 dígitos (`CO_MUNICIPIO`) e nomes do próprio Censo — todos os 5.570 municípios têm escola.

## Como gerar (no computador do dono, leva ~2 minutos)

```bash
# 1. Baixe o zip pelo navegador (o navegador resolve o certificado), ex.: microdados_censo_escolar_2025.zip
# 2. Na pasta do projeto:
python3 -I scripts/escolas/gerar_sql.py \
  --entrada ~/Downloads/microdados_censo_escolar_2025.zip --ano 2025 \
  --saida drizzle/migrations/0005_escolas_inep_dados.sql \
  --estatisticas scripts/escolas/estatisticas_2025.json
```
(Use o próximo número livre de migração no lugar de 0005 e acrescente a entrada correspondente em `drizzle/migrations/meta/_journal.json`.)
Se o arquivo passar de 20 MB, o script divide em `_parte1`, `_parte2`… (cada parte precisa da sua entrada no journal, em ordem). Estimativa: ~60–70 mil escolas, 8–14 MB.

Alternativa na nuvem: liberar o host `secure.globalsign.com` (só para baixar o certificado intermediário; ele é conferido contra a raiz GlobalSign R46 que já está no sistema) e rodar `curl --cacert <bundle do sistema + intermediário>`.

## Filtros

- `TP_SITUACAO_FUNCIONAMENTO = 1` (em atividade).
- Oferece pelo menos uma etapa para 13+: `IN_FUND_AF` (6º–9º ano), `IN_MED`, `IN_PROF`, `IN_PROF_TEC`, `IN_EJA_FUND`, `IN_EJA_MED` (colunas ausentes no ano são ignoradas).
- Rede: `TP_DEPENDENCIA` 1 federal, 2 estadual, 3 municipal, 4 privada → coluna `dependency`; `network` = `publica`/`particular`.
- Nome: caixa normalizada ("ESCOLA ESTADUAL JOÃO" → "Escola Estadual João"), siglas preservadas (EE, EMEF, CEU, ETEC, IFSP…), preposições em minúsculas, títulos abreviados com ponto (PROF → Prof.). Acentos só os que o INEP já traz.
- `short_name`: Escola Estadual → E.E., Escola Municipal → E.M., Colégio Estadual → C.E., Escola Municipal de Ensino Fundamental → EMEF, Professor → Prof., etc.
- Bairro: `NO_BAIRRO`.

## O que o SQL gerado faz

1. Completa o `ibge_code` das 47 cidades que a 0000 já tinha (casando nome + UF sem acento) — não duplica.
2. Insere os demais municípios (`on conflict (ibge_code) do update`).
3. Insere/atualiza escolas em lotes de 1.000 (`on conflict (inep_code) do update`), com `source='inep'` e `inep_year`.
4. Escolas do INEP que sumiram do Censo novo ficam `active=false` (somem da busca; quem já estava ligado continua).
5. Apaga as escolas falsas "Escola Estadual Exemplo …" sem ninguém ligado; as que têm alguém ligado ficam ocultas (`active=false, approved=false`).

## Contagens

Preenchidas após a geração (o script grava `municipios_por_uf` e `escolas_por_uf` no JSON de estatísticas).

## Atualizar no ano que vem

O INEP publica o Censo do ano anterior por volta de fevereiro/março. Baixe o zip novo, rode o mesmo comando com `--ano` novo e uma migração nova. Escolas fechadas ficam inativas automaticamente; nomes e bairros são atualizados.

## Busca

- `public.search_schools(query, city, state)`: sem acento, palavras em qualquer ordem, código INEP de 8 dígitos, ordenada por (nome igual → começa com → palavra começa com → semelhança trigram), até 20 resultados, só escolas aprovadas e ativas. Índice GIN trigram em `schools.search_name`.
- `public.search_cities(query, state)`: até 30 cidades.
- **Importante para o cadastro:** com 5.570 cidades, `onboarding.tsx` não pode mais baixar `cities` inteira (o Supabase devolve no máximo 1.000 linhas por consulta). Filtrar por UF (`.eq("state_code", state)`, a maior UF tem 853) ou usar `search_cities`.
