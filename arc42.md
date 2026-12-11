# Documentação de Arquitetura de Software — FIN

**Modelo:** arc42 + C4 Model  
**Versão:** 1.0 (MVP)  
**Status:** Em desenvolvimento  

---

## 1. Introdução e Metas

### 1.1 Visão Geral e Requisitos Funcionais (MVP)
O **FIN** é um aplicativo mobile de controle financeiro pessoal voltado para o uso cotidiano, focado em simplicidade, baixo custo operacional e segurança.
* **RF01 — Registro de Entradas:** Permitir o lançamento rápido de receitas/rendas.
* **RF02 — Registro de Saídas:** Permitir o lançamento rápido de despesas (manual ou via leitura de comprovante).
* **RF03 — Cálculo e Exibição de Saldo:** Consolidar entradas e saídas para exibir o saldo atualizado (`Entradas - Saídas`).
* **RF04 — Gestão de Categorias:** Permitir que o próprio usuário crie, edite e gerencie suas categorias personalizadas.
* **RF05 — Assistente Inteligente (IA):** Extrair dados de comprovantes/notas fiscais (pré-preenchendo o formulário para revisão do usuário), sugerir categorias por texto e responder dúvidas sobre os gastos.

### 1.2 Metas de Qualidade (Requisitos Não Funcionais)
| Prioridade | Atributo de Qualidade | Cenário / Objetivo |
| :--- | :--- | :--- |
| **1** | **Baixo Custo** | Operar **100% dentro de camadas gratuitas (*free-tier*)** de nuvem e APIs. |
| **2** | **Segurança e Privacidade** | Garantir isolamento estrito de dados por usuário, proteção de credenciais e descarte imediato de imagens de comprovantes após extração. |
| **3** | **Facilidade de Uso e Resiliência** | Interface limpa e intuitiva, permitindo registrar transações em poucos segundos mesmo sem internet (fila de cache local). |

### 1.3 Partes Interessadas (Stakeholders)
| Papel | Interesse / Expectativa |
| :--- | :--- |
| **Usuário Final** | Registrar entradas, saídas e comprovantes com rapidez no dia a dia e acompanhar o saldo sem complexidade. |
| **Arquiteto / Desenvolvedor** | Construir e manter o sistema com código limpo, baixo acoplamento e custo zero de infraestrutura inicial. |



## 2. Restrições de Arquitetura

| Categoria | Restrição | Impacto na Arquitetura |
| :--- | :--- | :--- |
| **Custo / Infraestrutura** | Operação **100% em free-tier** | Uso de *Backend-as-a-Service* (Supabase Free Tier), descarte de imagens para não consumir Storage e seleção de modelos de IA com cota gratuita. |
| **Plataforma** | Exclusivamente **Mobile** (Android / iOS) | Uso de framework híbrido (**React Native / Expo**) para manter base única de código. |
| **Back-end e Dados** | **Supabase** (PostgreSQL + Auth + Edge Functions) | Elimina servidor back-end dedicado; regras de acesso aplicadas via Row Level Security (RLS). |
| **Segurança de Chaves** | Proibição de chaves de API no cliente | Toda comunicação com provedores de IA passa obrigatoriamente por **Supabase Edge Functions**. |



## 3. Escopo e Contexto (C4 Model — Nível 1)

### 3.1 Contexto de Negócio
```
[ Usuário Final ] ──( Registra entradas/saídas, categorias e consulta saldo )──> [ Sistema FIN ]
                                                                                        │
                                              ( Envia imagem/texto do comprovante ou pergunta financeira )
                                                                                        ▼
                                                                           [ Provedor de IA (Externo) ]
```

* **Usuário Final:** Interage com o aplicativo mobile para gerenciar transações, categorias e consultar o assistente financeiro.
* **Provedor de IA (Externo — Agnóstico):** API externa de LLM com suporte a visão e texto (a ser definida), responsável por interpretar comprovantes e responder perguntas analíticas.



## 4. Estratégia de Solução
* **Arquitetura BaaS + Edge Serverless:** O app mobile comunica-se diretamente com o **Supabase** para autenticação e persistência, enquanto operações de IA são isoladas em **Edge Functions**.
* **Offline-First / Fila de Cache Local:** Transações criadas sem conexão são gravadas em uma fila local no dispositivo e sincronizadas automaticamente com o PostgreSQL quando a rede retorna.
* **Human-in-the-Loop na IA:** A leitura de notas fiscais apenas pré-preenche o formulário na tela; nenhuma transação é gravada sem revisão e confirmação explícita do usuário.
* **Provedor de IA Agnóstico (Adapter Pattern):** A Edge Function encapsula o contrato de entrada e saída com a IA, permitindo trocar o provedor (ex.: Gemini, Groq, OpenRouter) sem alterar o app mobile.



## 5. Visão de Blocos de Construção (C4 Model — Níveis 2 e 3)

### 5.1 Contêineres do Sistema (C4 — Nível 2)
| Contêiner | Tecnologia | Responsabilidade Principal |
| :--- | :--- | :--- |
| **App Mobile (FIN)** | React Native / Expo | Interface do usuário, captura de comprovantes, gerenciamento da fila de cache offline e exibição do saldo. |
| **Cache / Fila Local** | SQLite / AsyncStorage (Device) | Armazenamento local do estado em cache e fila de sincronização de transações offline. |
| **Supabase Auth** | GoTrue (Supabase) | Cadastro, login via e-mail/senha, gestão de sessão e emissão de tokens JWT. |
| **Banco de Dados** | PostgreSQL (Supabase) | Persistência relacional de categorias e transações financeiras com políticas de RLS. |
| **Orquestrador de IA** | Supabase Edge Functions (Deno/TS) | Ponte segura entre o app e a API externa de IA; processa imagens em memória sem persistir arquivos. |

### 5.2 Componentes Internos (C4 — Nível 3)

#### App Mobile (FIN)
* **Auth Module:** Fluxos de cadastro/login (e-mail e senha) e renovação de sessão JWT.
* **Dashboard & Saldo:** Exibe saldo consolidado (`Entradas - Saídas`) e extrato recente (lendo do cache local e atualizando via Supabase).
* **Transaction Form & Scanner:** Formulário de lançamento manual e captura de câmera/galeria, recebendo sugestões da IA para revisão do usuário.
* **Category Manager:** Criação e edição das categorias personalizadas do usuário.
* **Sync Engine (Offline Queue):** Intercepta criações/edições offline, enfileira localmente e sincroniza em lote ao detectar conexão.
* **AI Assistant View:** Interface de perguntas sobre gastos pessoais.

#### Back-end (Supabase)
* **PostgreSQL + RLS:** Tabelas `categories` e `transactions` isoladas por `auth.uid()`.
* **Receipt & Category Function:** Recebe imagem (volátil) ou descrição textual, consulta o provedor de IA, devolve `{ amount_cents, date, description, suggested_category_id }` e descarta a imagem.
* **Financial Q&A Function:** Agrega os dados financeiros do usuário autenticado, envia como contexto restrito à IA e retorna a resposta.



## 6. Visão de Execução (Cenários Principais)

### 6.1 Registro de Despesa via Comprovante (com Descarte e Revisão)
1. **Captura:** O usuário fotografa o comprovante no `Transaction Form & Scanner`.
2. **Extração Volátil:** O app envia a imagem para a `Receipt & Category Function` (Edge Function). A função aciona a API de IA e **descarta a imagem imediatamente** após receber o JSON estruturado.
3. **Revisão Humana:** O app preenche o formulário na tela com valor, data, descrição e categoria sugerida.
4. **Confirmação:** O usuário revisa/ajusta os dados e toca em **Salvar**.
5. **Persistência / Cache:** Se houver internet, grava no `PostgreSQL` e atualiza o cache local; se estiver offline, grava na `Sync Engine (Offline Queue)` e atualiza o saldo local provisório.

### 6.2 Sincronização da Fila Offline
1. O `Sync Engine` detecta o restabelecimento da conexão de rede.
2. Envia as transações pendentes em ordem cronológica para o `PostgreSQL` (com UUID gerado no cliente para garantir idempotência e evitar duplicidade).
3. Marca os itens locais como sincronizados e atualiza o estado consolidado.



## 7. Visão de Implantação
* **Cliente Mobile:** Empacotado via Expo (EAS Build) para instalação em dispositivos Android (APK/AAB) e iOS.
* **Infraestrutura Nuvem:** Projeto hospedado na região mais próxima no **Supabase Cloud (Free Tier)**, contendo banco PostgreSQL, Auth e Edge Functions implantadas via Supabase CLI.
* **Variáveis de Ambiente:** Chaves públicas (`SUPABASE_URL`, `SUPABASE_ANON_KEY`) no app mobile; chaves privadas (`AI_API_KEY`) armazenadas exclusivamente no cofre de *Secrets* do Supabase.



## 8. Conceitos Transversais

### 8.1 Modelo de Dados Relacional
* **`categories`**
  * `id` (UUID, PK)
  * `user_id` (UUID, FK -> `auth.users.id`)
  * `name` (TEXT, NOT NULL)
  * `type` (TEXT, CHECK: `'income'` | `'expense'`)
  * `created_at` (TIMESTAMPTZ)
* **`transactions`**
  * `id` (UUID, PK — gerado no cliente para suportar fila offline sem conflito)
  * `user_id` (UUID, FK -> `auth.users.id`)
  * `category_id` (UUID, FK -> `categories.id`)
  * `type` (TEXT, CHECK: `'income'` | `'expense'`)
  * `amount_cents` (BIGINT, NOT NULL — armazenado em centavos para precisão exata)
  * `description` (TEXT)
  * `transaction_date` (DATE, NOT NULL)
  * `created_at` (TIMESTAMPTZ)

### 8.2 Segurança e Privacidade (LGPD)
* **Row Level Security (RLS):** Ativado em todas as tabelas com políticas `USING (auth.uid() = user_id)` e `WITH CHECK (auth.uid() = user_id)`.
* **Zero Retenção de Comprovantes:** Nenhuma imagem de nota fiscal é salva no Supabase Storage ou em logs.
* **Autenticação:** E-mail e senha gerenciados pelo Supabase Auth com tokens JWT de curta duração.



## 9. Decisões Arquiteturais (ADRs)

* **ADR-01 — Supabase como BaaS Único:** Escolhido para atender à restrição de custo zero no MVP, unificando autenticação, PostgreSQL e Edge Functions sem manutenção de servidores.
* **ADR-02 — Armazenamento de Valores em Centavos (`BIGINT`):** Evita erros de arredondamento inerentes a tipos `FLOAT`/`DOUBLE` em operações financeiras.
* **ADR-03 — Descarte Imediato de Imagens de Comprovantes:** Economiza a cota gratuita de 1 GB do Supabase Storage e reduz riscos de privacidade caso o comprovante contenha dados sensíveis (ex.: CPF na nota).
* **ADR-04 — Revisão Humana Obrigatória após OCR/IA:** Garante integridade dos lançamentos financeiros contra eventuais falhas de leitura da IA.
* **ADR-05 — Provedor de IA Desacoplado via Edge Function:** Permite testar e alternar entre modelos gratuitos (Gemini, Groq, etc.) durante o desenvolvimento sem quebrar o app.
* **ADR-06 — Fila de Cache Local com UUID no Cliente:** Permite uso contínuo em locais sem sinal (ex.: supermercados ao escanear notas) com sincronização posterior segura e idempotente.



## 10. Requisitos de Qualidade (Cenários Detalhados)
* **Desempenho:** O lançamento manual de uma receita/despesa deve ser concluído em menos de 1 segundo no cache local, sem bloquear a interface pela rede.
* **Disponibilidade Offline:** O usuário deve conseguir visualizar seu último saldo conhecido e enfileirar novos lançamentos mesmo em modo avião.
* **Custo:** O consumo mensal de banco de dados deve permanecer abaixo de 500 MB (limite do plano gratuito do Supabase).



## 11. Riscos e Dívidas Técnicas

| Risco / Dívida Técnica | Probabilidade | Impacto | Estratégia de Mitigação |
| :--- | :--- | :--- | :--- |
| **Limites de Rate Limit na API gratuita de IA** | Média | Médio | Implementar tratamento amigável no app para fallback manual caso a cota gratuita da IA atinja o limite momentâneo. |
| **Pausa por inatividade no Supabase Free Tier** | Alta (após 7 dias sem uso) | Alto | Documentar rotina de uso/ping periódico ou migração futura caso o app entre em produção contínua. |
| **Leitura offline de comprovantes** | Média | Baixo | Como a IA exige internet, caso o usuário fotografe sem rede, a fila local pode armazenar temporariamente a imagem no dispositivo até a sincronização (ou solicitar preenchimento manual). |
| **Ausência de múltiplas contas/carteiras no MVP** | Baixa | Baixo | Dívida técnica intencional para manter o MVP simples; a tabela `accounts` poderá ser adicionada futuramente sem quebrar `transactions`. |



## 12. Glossário
*(Seção reservada para preenchimento ao final do desenvolvimento com os termos consolidados do código e do domínio do FIN.)*