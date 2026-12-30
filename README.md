# app-ingles

Aplicativo para **ler e ouvir o mesmo texto em inglês ao mesmo tempo**, com sotaques, velocidades e emoções diferentes. Projeto de estudo e de portfólio de Maurício Tadeu.

> Status: **v1 em construção.** O áudio atual é provisório (voz do navegador). Os áudios finais virão de um serviço de voz.

## O que a v1 faz

- Texto "A Late Delivery" (diálogo de logística), dividido por frase, com falante e emoção.
- **Frase destacada** enquanto toca; palavra destacada quando o navegador permite.
- Velocidade 0,75x, 1x e 1,25x. Repetir frase. Frase anterior e próxima.
- Sotaque **EUA** ou **Reino Unido** (depende das vozes instaladas no aparelho).
- Emoção simulada (neutra, triste, brava, calma, alegre) por ritmo e tom.
- Tradução em português que liga e desliga.
- **Conectores**, **gírias** e **expressões** marcados no texto.
- Toque na palavra: tradução, ouvir a palavra e botões **Sei** / **Aprender**. A lista fica salva só no seu navegador, sem cadastro.

## Como abrir no computador

O app precisa de um servidor simples (o navegador bloqueia a leitura do arquivo de dados se você abrir o `index.html` com duplo clique).

```bash
cd app-ingles
python -m http.server 8000
```

Depois abra `http://localhost:8000` no navegador.

## Como publicar (GitHub Pages)

1. No repositório: **Settings → Pages**.
2. Em **Build and deployment**, escolha **Deploy from a branch**.
3. Branch `main`, pasta `/ (root)`, e salve.
4. O endereço aparece na mesma tela em alguns minutos.

## Estrutura

```text
index.html          página
css/style.css       visual
js/app.js           lógica do app
data/texto1.json    texto, traduções, conectores, gírias e glossário
audio/              (futuro) áudios finais por frase
```

## Como adicionar áudios finais depois

Em cada frase de `data/texto1.json`, acrescente o campo `audio`:

```json
"audio": {
  "en-US": { "neutral": "audio/s1-us-neutral.mp3", "emotion": "audio/s1-us-emotion.mp3" },
  "en-GB": { "neutral": "audio/s1-gb-neutral.mp3", "emotion": "audio/s1-gb-emotion.mp3" }
}
```

Se o arquivo existir, o app toca o MP3. Se não existir, usa a voz provisória. O destaque palavra por palavra com áudio final fica para uma próxima etapa, quando houver os tempos de cada palavra.

## Regras do projeto

- Conteúdo, textos e visual próprios. Outros apps serviram só de referência de ideias.
- Nenhuma chave de API no repositório.
- Nenhuma coleta de dados: o progresso fica no navegador de quem usa.
- Se houver áudio de serviço com exigência de crédito, o crédito aparece no app.

## Próximas fases

| Fase | Conteúdo |
|---|---|
| 2 | Flashcards, quiz e frases do dia a dia |
| 3 | Mapas mentais com conectores e gírias, trilha por nível |
| 4 | Professor, conversa e correção com IA |

## Gerar os áudios finais (Azure Speech, plano gratuito)

O script `tools/gerar_audio.py` cria um MP3 por frase e por sotaque (`audio/us/s1.mp3`, `audio/gb/s1.mp3`...).

```bash
pip install requests
python tools/gerar_audio.py --dry-run        # simula: mostra o SSML e conta caracteres
export AZURE_SPEECH_KEY="sua-chave"          # fica só no seu computador, nunca no repositório
export AZURE_SPEECH_REGION="brazilsouth"
python tools/gerar_audio.py --list-voices    # confere vozes e estilos disponíveis
python tools/gerar_audio.py                  # gera os MP3
```

O texto 1 tem 1.250 caracteres por sotaque (0,25% do limite gratuito de 500 mil/mês).
