# Como diminuir o vínculo com o Lovable

## O que já foi feito
- **Selo "Edit with Lovable":** escondido por CSS (`src/styles.css`, procure por `lovable-badge`). Nenhuma outra marca do Lovable aparece para quem usa o site.
- **Endereço do site:** agora é configurável. A variável `VITE_SITE_URL` define a URL que aparece nos links de compartilhamento, no Google e no og.png. Para trocar o domínio, mude essa variável e atualize `public/sitemap.xml` e `public/robots.txt`.

## O que ainda depende do Lovable (e por quê)
| Peça | Onde | Por que não sai agora |
|---|---|---|
| Banco de dados e usuários | Lovable Cloud (Supabase gerenciado) | O banco e as contas estão na nuvem do Lovable. Tirar exige exportar os dados para um projeto Supabase próprio. |
| Login com Google | `@lovable.dev/cloud-auth-js` (`src/integrations/lovable`) | Usa o "broker" do Lovable. Sem ele, precisa de um Client ID do Google seu, configurado no Supabase próprio. |
| Hospedagem | classwars.lovable.app | O Lovable publica o site. |
| Tarefas agendadas | `LOVABLE_CRON_SECRET` | O segredo é gerenciado pelo Lovable. |

Mexer nisso agora quebraria o login e o banco do site no ar, então nada disso foi alterado.

## Caminho em 3 etapas
1. **Domínio próprio (fácil, sem quebrar nada).**
   - Comprar `classwars.com.br` no registro.br (cerca de R$ 40 por ano), ou outro domínio.
   - No Lovable: **Settings → Domains → Connect domain**. Isso exige plano pago do Lovable.
   - Em seguida: `VITE_SITE_URL=https://classwars.com.br`, sitemap e robots, que eu atualizo.
   - O endereço `.lovable.app` deixa de aparecer.
2. **Hospedagem própria (média).**
   - Publicar pelo Cloudflare Pages ou Workers, direto do GitHub. O build já gera saída para o Cloudflare (nitro) e é grátis.
   - O domínio aponta para o Cloudflare, e o Lovable deixa de hospedar.
   - Para isso, falta configurar no Cloudflare as variáveis do Supabase (a chave pública, nunca a service role).
3. **Banco e login próprios (grande, planejar com cuidado).**
   - Criar um projeto em supabase.com com a sua conta.
   - Aplicar as migrações de `supabase/migrations`.
   - Exportar os dados do Lovable Cloud, pedindo ao Lovable um dump.
   - Criar o OAuth do Google no Google Cloud Console.
   - Trocar `src/integrations/lovable` pelo login padrão do Supabase (`supabase.auth.signInWithOAuth`).
   - Depois disso, o Lovable não é mais necessário para nada.

Recomendação: fazer a etapa 1 já. A etapa 2 pode vir quando houver domínio. A etapa 3 só deve ser feita com uma janela de manutenção, porque todos os usuários vão precisar entrar de novo.
