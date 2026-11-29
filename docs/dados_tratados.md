# Dados tratados — o que foi feito e o que confirmar

## Fontes e cobertura
| Fonte | Período | Linhas | Uso |
|---|---|---|---|
| Base_2025.xlsx (aba Base) | 2024-01 a 2026-09, com lacunas | 318 | só 2024 (171 linhas) |
| relatorio_manifesto (MTR) | 2025-01 a 2026-11 | 320 (284 MTRs) | 2025 em diante (sobrepõe a Base) |
| **Resultado** | **2024-01 a 2026-11, todos os meses** | **491** (445 recebidas) | |

Aba Orgânicos (só fev–mar/2025) e Incineração (sem datas) não têm fonte nova: continuam como estavam.

## Correções importantes
- **MTR 250004270711**: na Base estava `420 ton` (= 420.000 kg); o relatório mostra **420 kg**. A versão anterior deste projeto somava 419,6 t a mais por causa disso.
- **Efluentes de 2026** estavam na Base com unidade `kg` mas o número é volume (13,74; 14,34…).
- A Base somava os pesos de **2 MTRs cancelados** (490 e 470 kg).
- 13 MTRs recebidos têm peso diferente entre Base e relatório (`data/saida/conferencia_divergencias.csv`). Vale o relatório.
- O card "Soma Total" do relatório antigo somava kg + m³ + ton juntos. Agora o peso é sempre em kg e o efluente é volume separado.

## Regras
- `data` = data de emissão do MTR (igual à data da Base em 138/138 casos).
- `peso_kg` = quantidade **recebida** (ton × 1000). Cancelado e Salvo não somam.
- Efluente: vai para `volume_m3` (o relatório traz em TON o mesmo número que o app lançava em M³, 1:1). Troque `EFLUENTE_COMO_VOLUME` em `processar.py` para somar como peso.
- Recebimento 0 em MTR com vários resíduos (ex.: papel/vidro/plástico): o destino costuma lançar o total no 1º item. Use totais por MTR (`conferencia_pendencias.csv`).
- Nome do resíduo ausente no relatório: preenchido pela Base (mesmo MTR) → código ABNT → descrição oficial.
- Acondicionamento e tipo de veículo só existem na Base; ficam vazios/"Não informado" nos MTRs que nunca passaram por ela.

## Para você confirmar
1. Empresas unificadas (lista `ALIAS` em `processar.py`): Multilixo (3 grafias), K.F. da Silva, SAR do Brasil, A2 Serviços.
2. Efluente 1 m³ = 1 ton.
3. "% Desvio de Aterro" = (Reciclagem + Recuperação e Reciclagem + Compostagem) / peso total. "Triagem e Transbordo" não conta como desvio.
4. 19 MTRs "Salvo" (nov/2026) ainda não emitidos; ficam fora dos totais.

## Sobre os registros do app (não alterados)
- `collections` guarda peso por item/dia digitado no app; **não** é a mesma coisa que o MTR de saída. Por isso ficam em páginas separadas do Power BI.
- A aba **Orgânicos** da planilha (Sodexo, fev–mar/2025, 38 linhas) foi para `organicos_historico`, sem misturar com `collections`. Se esses lançamentos deveriam estar no app como "Coleta Restaurante", me diga e eu gero a importação.
- **Adubo:** a operação informou que o adubo equivale a ~13% do peso de orgânico colocado. Foi criada a medida "Adubo estimado (kg)" no Power BI com 13%. A planilha, porém, mostra adubo = 3,7% do peso total (ou 27% do compostado), então os dois critérios não coincidem. O app guarda `app_settings.adubo_ratio = 0.544`; o ajuste para 0,13 está em `database/opcional/ajusta_adubo_ratio.sql` e só deve ser rodado se o app multiplica o peso orgânico por esse valor.
- **Efluente por ponto:** `effluent_readings` ainda não tem registros. A página "Efluente (pontos)" do Power BI e as medidas somam o volume por ponto/tanque e vão preencher sozinhas quando houver leituras.
