# Novidades do Núcleo

O que mudou em cada versão, em português simples. Já tem a v1 instalada? O
passo a passo para atualizar está no [`ATUALIZACAO.md`](ATUALIZACAO.md).

---

## v2.0.1 — 27/10/2026

- **Follow-up: a última tentativa agora tem prazo.** A segunda mensagem, a das
  24 horas, só sai até 3 dias de silêncio. Antes, conversa parada havia meses
  também recebia — e quem atualizasse da v1 e ligasse o follow-up mandaria
  mensagem, no mesmo dia, para todas as conversas antigas.

**Já está na v2.0.0?** Puxe a `main` e rode `npm run atualizar:aplicar`: ele
aplica só a migração nova, a `0042`. A Letícia não muda, e não precisa de
`agente:deploy`.

---

## v2.0.0 — 27/10/2026

A v2 transforma o Núcleo num sistema para **uma equipe inteira**: cada pessoa
com o próprio acesso, o administrador vendo quem fez o quê, vários números de
WhatsApp e tudo funcionando também no celular.

### A equipe e a administração

- **Página Administração.** No menu do nome, junta em abas tudo o que é do
  administrador: **Atendente de IA, WhatsApp, Gastos de IA, Usuários e Logs**.
- **Dois tipos de acesso: Administrador e Atendente.** A atendente faz o dia a
  dia (Conversas, Agenda, CRM, Leads, Clientes), mas não apaga ninguém, não
  troca o WhatsApp de um cliente e não mexe na IA, no WhatsApp, nos serviços,
  nos profissionais nem nos dados da empresa. E não é só a tela que esconde: o
  próprio banco recusa.
- **Os acessos se criam pela tela.** Em **Administração → Usuários**, o
  administrador digita o e-mail e o nome; o sistema gera uma senha forte e
  mostra **uma vez só**, para você passar à pessoa. Dá para mudar a função,
  desativar (a pessoa não entra mais, e o que ela fez continua com o nome
  dela), reativar e gerar uma senha nova.
- **Logs: quem fez o quê.** Cada ação de cada pessoa fica registrada: quem
  mudou a etapa de um cliente, quem cancelou um horário, quem desativou um
  usuário, quem entrou no sistema. Com o antes e o depois de cada campo,
  filtros e exportação em CSV. Ninguém apaga nem edita o registro, nem o
  administrador. Ele guarda 6 meses.
- **Senha mais forte e porta fechada.** Senha nova tem **16 caracteres ou
  mais**, com minúscula, maiúscula, número e símbolo. Ninguém mais cria conta
  sozinho: só o administrador cria acesso. Na tela de login, 3 tentativas
  erradas seguram a entrada por 30 segundos.

### WhatsApp

- **Vários números, conectados pela tela.** Cada número é um cartão na página
  WhatsApp, com a sua ponte (Evolution ou uazapi), sem terminal e sem arquivo
  de chaves. O token da ponte nunca volta para a tela.
- **A conversa fica no número em que começou.** A resposta da Letícia, a da
  equipe e o follow-up saem sempre pelo número que o cliente usou.
- **A Letícia por número.** Dá para ter um número só da equipe, em que a IA
  não responde.
- **Em Conversas**, cada conversa mostra em qual número está, e dá para
  filtrar por número.

### A Letícia (Atendente de IA)

- **Modelos novos.** OpenAI: GPT-6 Luna (o padrão), GPT-6.1 Terra e Sol,
  GPT-5.6 Luna, Terra e Sol. Anthropic: Claude Haiku 5.5, Sonnet 5.5 e Opus
  5.5, além do Sonnet 5 e do Opus 5.
- **OpenRouter.** Com uma chave só, os modelos acima e mais DeepSeek, Qwen,
  Gemini, Mistral e Grok, 17 ao todo.
- **As chaves de IA se cadastram pela tela**, na aba Chaves de IA, e ficam
  guardadas cifradas no Supabase. A tela só mostra os 4 últimos caracteres.
- **Gastos de IA.** Quanto a IA gastou, em tokens e em dólar: por modelo, por
  tipo (resposta, follow-up, foto), por número e por conversa.
- **Follow-up pronto para usar.** Quando alguém para de responder, a Letícia
  volta a falar aos 20 minutos e às 24 horas, sempre das 9h às 19h. Liga,
  desliga e muda os prazos pela aba Follow-up.
- **"Não perturbe" mais esperto.** A Letícia para de escrever também para quem
  se irritou com o contato ou já resolveu em outro lugar.

### Conversas

- **Respostas rápidas.** Digite **/** na caixa de texto e escolha uma resposta
  pronta da equipe: o texto vai para a caixa, e você confere antes de enviar.
  Qualquer pessoa cria; editar e excluir, só quem criou (o administrador
  também exclui).
- **Tags.** Etiquetas coloridas que a equipe cria e põe nas pessoas ("VIP",
  "Orçamento enviado"). Aparecem em Conversas, na ficha, em Leads e em
  Clientes; as listas filtram por tag, e a exportação ganha uma coluna com
  elas. Qualquer pessoa cria, põe e tira; renomear e excluir, só o
  administrador.
- **A caixa de texto cresce** com a mensagem, em vez de mostrar só duas linhas.

### No celular e no tablet

- O sistema inteiro funciona no celular: o menu abre pelo **☰**, Conversas
  mostra uma coluna de cada vez, a Agenda vira um dia por vez, e as tabelas
  viram cartões.

### Configurações

- **Fuso e horários de funcionamento** agora ficam dentro da aba Empresa.
- **Foto de perfil e logo:** até 2 MB, em JPG, PNG ou WebP.

### O que saiu

- **A página Token e API, e a API externa da agenda.** Era a porta para um
  sistema de fora (como o n8n) mexer na agenda. A Letícia não depende dela.
  ⚠️ **Se você ligou um sistema de fora nela, essa ligação para de funcionar
  na v2.**
- **Os modelos GPT-4.1 mini, GPT-4.1, GPT-5, GPT-5.1, GPT-5.4 mini e GPT-5.5.**
  Quem estava num deles passa sozinho para o equivalente novo.
- **Logo em SVG.** A que já está continua aparecendo; só não dá para enviar
  outra.

---

## v1.0.0

A primeira versão: CRM, agenda, leads e clientes, conversas do WhatsApp e a
Letícia atendendo e agendando.
