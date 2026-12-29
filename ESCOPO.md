# App de Inglês: Escopo v2

> Substitui o v1. Mudanças: foco em **ler e ouvir ao mesmo tempo**, primeiro texto pronto e **gírias** nos mapas mentais.

## Objetivo
Ler um texto em inglês enquanto ouve, com vozes, sotaques, velocidades e emoções diferentes. Uso: eu, depois minhas filhas, e portfólio público.

## Primeira versão (entra)
1. Texto "A Late Delivery" (abaixo), **dividido por frase**, com falante e emoção.
2. **Frase destacada** enquanto o áudio toca (palavra por palavra se o serviço de voz entregar os tempos).
3. Controles: velocidade 0,75x / 1x / 1,25x, repetir frase, repetir trecho.
4. Troca de **sotaque** (EUA / Reino Unido) e de **emoção** (neutra / com emoção).
5. Tradução em português que liga e desliga.
6. Conectores e gírias **marcados** no texto, com explicação ao tocar.
7. Lista "Aprender" salva no navegador, sem cadastro.

**Pronto quando:** eu consigo usar tudo isso no celular, por um link.

## Texto 1: A Late Delivery
Formato: `falante | emoção | frase`

```text
Ana  | neutral | Hey Mike, I need a quick update. Where are you right now?
Mike | sad     | Ana, my bad, I should have called earlier. The truck is stuck at the border, so the delivery will be late.
Ana  | angry   | What? That is the third time this month! The client is waiting, and I did not get a heads-up.
Mike | sad     | I know, and I am sorry. Although I left on time, the inspection took two hours.
Ana  | calm    | Okay, take a breath. It is late, but no worries, we can fix this. Unless the road is closed, you can still get there before six.
Mike | neutral | Hang tight. I will be back on the road in ten minutes.
Mike | cheerful| Good news, Ana! I made it, and nothing was damaged.
Ana  | cheerful| Great job! Finally! Let's wrap this up and talk tomorrow.
```

### Conectores do texto
| Conector | Tradução | Uso | Na frase |
|---|---|---|---|
| so | então | consequência | ...stuck at the border, **so** the delivery will be late |
| and | e | soma ideias | ...the client is waiting, **and** I did not get a heads-up |
| although | embora | contraste | **Although** I left on time... |
| but | mas | contraste | It is late, **but** no worries |
| unless | a menos que | condição negativa | **Unless** the road is closed... |
| finally | finalmente | fim de espera | **Finally!** |

### Gírias e expressões do texto
| Expressão | Tradução | Nível | Observação |
|---|---|---|---|
| my bad | foi mal | gíria, informal | mais comum nos EUA; evitar em e-mail formal |
| heads-up | aviso prévio | informal, comum no trabalho | *Give me a heads-up.* |
| no worries | tranquilo | informal | resposta a um pedido de desculpas |
| hang tight | aguenta aí, espera um pouco | informal | |
| wrap up | encerrar | expressão comum no trabalho | não é gíria, é idiomática |
| I made it | consegui chegar | informal | |

Confiança: média. Níveis e regionalidade devem ser revisados com um falante nativo ou fonte de dicionário antes de publicar.

## Mapas mentais (fase 3), com gírias
Modelo próprio, inspirado no formato dos modelos, sem copiar conteúdo nem visual.

Cada mapa tem: **significado, estrutura, exemplos, erro comum, mini exercício** e, nos mapas de gírias:

| Campo | Para quê |
|---|---|
| Expressão | a gíria em si |
| Significado | em português simples |
| Nível | gíria / informal / neutro |
| Região | EUA, Reino Unido ou ambos |
| Exemplo | frase curta, de preferência de situações reais |
| Quando NÃO usar | e-mail formal, entrevista, cliente |
| Equivalente em português | para fixar |

Regras para gírias:
- Marcar **nível e região** sempre; gíria muda com o tempo e com o lugar.
- Evitar gírias ofensivas ou muito de nicho.
- Separar gíria de **expressão idiomática** (*wrap up*) e de **verbo composto**.

## Arquitetura
Site estático, sem servidor e sem banco de dados. Todo conteúdo em arquivos de dados.

## Fluxo de dados
`texto em JSON → áudios por frase, sotaque e emoção (gerados uma vez) + tempos por palavra → app → progresso no navegador`

## Ferramentas
- GitHub (repositório público) e GitHub Pages ou Cloudflare Pages
- Voz: **decidir após o teste** entre Azure e ElevenLabs (nunca chamar o serviço ao vivo; chave fora do repositório)
- Script em Python para gerar os áudios
- Interface: HTML, CSS e JavaScript

## Regras
Conteúdo e visual próprios. Sem coleta de dados. Sem cartão por enquanto. Se usar ElevenLabs gratuito, mostrar atribuição.

## Fases
| Fase | Conteúdo |
|---|---|
| 1 | Leitura com voz (itens acima) |
| 2 | Flashcards, quiz e frases do dia a dia |
| 3 | Mapas mentais com conectores e gírias, trilha por nível |
| 4 | Professor, conversa e correção com IA |

## Instrução inicial para o Claude Code
```text
Leia este escopo. Construa só a "Primeira versão".
Antes de programar, mostre o plano e a estrutura de pastas.
Use áudio provisório até eu gerar os arquivos finais.
Guarde o texto em um arquivo JSON, uma linha por frase, com falante, emoção e tradução.
Não adicione nada das fases 2 a 4.
```
