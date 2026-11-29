# Passo a passo: GitHub + site/app com tudo junto

## Visão geral (o que é o quê)
- **GitHub** = o "cofre" do código, dos scripts SQL e dos arquivos de dados, com histórico de quem mudou o quê.
- **Site/app** = o seu app do Lovable (já existe). Ganha uma aba **Saídas** e passa a mostrar tudo no mesmo lugar.
- **Banco** = Supabase. É onde os dados vivem; o app e o Power BI leem dele.
- **Power BI** = relatório separado, lendo o mesmo banco.

| Aba do site | Mostra | Vem de |
|---|---|---|
| Registros | pesos digitados no app | `collections` |
| Efluente | leituras dos tanques B5/B6 por ponto | `effluent_readings` |
| **Saídas** (nova) | MTRs enviados aos destinos, por dia/semana/mês | `residuos_mtr` |
| Dashboards / Relatórios | como já eram | `collections` |

---
## Parte 1 — Criar o repositório no GitHub (pelo Lovable)
1. Crie uma conta em github.com (grátis).
2. No Lovable, abra o projeto → botão **GitHub** (canto superior direito) → **Connect to GitHub** → autorize → **Connect project** → escolha sua conta → **Create repository**.
   O Lovable cria o repositório com o código do app e mantém os dois lados sincronizados.
3. **Deixe privado** (há motoristas, placas e MTRs): no GitHub, repositório → *Settings* → rolar até *Danger Zone* → *Change visibility* → **Private**.
4. Suba as pastas deste pacote (descompacte o .zip antes):
   - **Sem terminal:** no repositório, *Add file → Upload files* → arraste `data/`, `database/`, `powerbi/`, `docs/`, `src/`, `README.md` e `.gitignore` → *Commit changes*.
     O pacote tem 80 arquivos; o site do GitHub aceita até 100 por envio, então pode arrastar tudo de uma vez.
     O arquivo `src/routes/index.tsx` **substitui** o atual (só acrescenta a aba Saídas).
   - **Com terminal:**
     ```bash
     git clone https://github.com/SEU_USUARIO/SEU_REPO.git
     cd SEU_REPO
     # copie data/ database/ powerbi/ docs/ README.md para dentro
     git add . && git commit -m "Adiciona saídas (MTR), banco e Power BI" && git push
     ```
5. Não mexa em `supabase/` e `package.json`. Em `src/`, só entram os 2 arquivos do pacote (aba Saídas).

---
## Parte 2 — Site/app com tudo junto

### 2.1 Preparar o banco (uma vez)
No Supabase → **SQL Editor**, rode nesta ordem:
1. `database/migrations/20261129120000_mtr_saidas_e_bi.sql`
2. `database/seed/seed_dados_iniciais.sql`
(Detalhes e o usuário do Power BI estão no `README.md`.)

### 2.2 Colocar a aba "Saídas" no app
**Se você já enviou a pasta `src/` do pacote ao GitHub, o Lovable puxa a aba Saídas sozinho e este passo está feito.** Se preferir fazer pelo Lovable ou pelo GitHub manualmente, siga um dos jeitos abaixo.

**Jeito A: pelo chat do Lovable.** Cole algo assim, anexando o conteúdo de `src/components/SaidasTab.tsx`:
> Crie o arquivo `src/components/SaidasTab.tsx` com o código abaixo. Em `src/routes/index.tsx`, importe `SaidasTab`, adicione `<TabsTrigger value="saidas">Saídas</TabsTrigger>` logo depois da aba Efluente e `<TabsContent value="saidas"><SaidasTab /></TabsContent>` depois do conteúdo de Efluente. Não altere mais nada. A tabela `residuos_mtr` já existe no banco.

**Jeito B: pelo GitHub.**
1. Repositório → `src/components` → *Add file → Create new file* → nome `SaidasTab.tsx` → cole o conteúdo de `src/components/SaidasTab.tsx` do pacote → Commit.
2. Abra `src/routes/index.tsx` → ícone de lápis e faça 3 mudanças (ou substitua o arquivo inteiro pelo `src/routes/index.tsx` do pacote):
   - depois de `import { EffluentTab } ...` acrescente `import { SaidasTab } from "@/components/SaidasTab";`
   - depois de `<TabsTrigger value="efluente">Efluente</TabsTrigger>` acrescente `<TabsTrigger value="saidas">Saídas</TabsTrigger>`
   - depois do bloco `<TabsContent value="efluente">...</TabsContent>` acrescente `<TabsContent value="saidas"><SaidasTab /></TabsContent>`
3. O Lovable puxa a mudança sozinho.

### 2.3 Publicar
No Lovable: **Publish** (canto superior direito) → **Update**. O site fica em um endereço `...lovable.app` (domínio próprio é opcional, nas configurações do projeto).
O site exige login e o banco só entrega dados a quem tem papel. Para liberar alguém (no SQL Editor):
```sql
insert into public.user_roles (user_id, role)
select id, 'viewer' from auth.users where lower(email) = 'pessoa@empresa.com.br';
```
(use `'admin'` para quem pode lançar/editar).

### 2.4 Power BI junto do site
- Publique o relatório no **Power BI Service** (Arquivo → Publicar) e compartilhe com os e-mails da equipe.
- **Não use "Publicar na Web"**: deixa o relatório público.
- Colocar o relatório dentro do site exige licenciamento específico (Power BI Embedded/Premium); por ora, mantenha como link.

---
## Rotina mensal
1. Salve o relatório de manifestos em `data/entrada/manifestos/`.
2. `python database/processar.py` e confira `data/saida/conferencia_*.csv`.
3. `python database/gerar_sql.py` → cole `database/seed/seed_dados_iniciais.sql` no SQL Editor (recarrega só as 3 tabelas de saídas).
4. Aba Saídas do site e Power BI (Atualizar) já mostram o mês novo. Faça commit/push no GitHub.

## Problemas comuns
- **Aba Saídas mostra "Não foi possível carregar"**: a migração não foi rodada, ou seu usuário não tem papel em `user_roles`.
- **Aba aparece vazia**: o seed não foi rodado, ou o filtro está em "Recebido" e o ano escolhido não tem dados.
- **Power BI: tabelas do app vazias**: confira `PgServidor`, usuário `powerbi_reader.<ref>` e a senha definida no SQL Editor.
