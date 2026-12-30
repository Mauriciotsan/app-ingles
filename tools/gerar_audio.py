#!/usr/bin/env python3
"""Gera os MP3 de um texto do app usando Azure Speech (plano gratuito).

Uso:
  python tools/gerar_audio.py --dry-run                 # mostra SSML e conta caracteres, sem rede
  python tools/gerar_audio.py --list-voices             # mostra estilos reais de cada voz
  python tools/gerar_audio.py --texto data/texto1.json  # gera os MP3 em audio/<sotaque>/

Chave: variáveis de ambiente AZURE_SPEECH_KEY e AZURE_SPEECH_REGION.
NUNCA coloque a chave no código nem no repositório.
"""
import argparse, json, os, sys, pathlib
from xml.sax.saxutils import escape

# Vozes por sotaque e por falante. CONFIRME com --list-voices antes de gerar.
VOZES = {
    "us": {"Ana": "en-US-JennyNeural", "Mike": "en-US-GuyNeural"},
    "gb": {"Ana": "en-GB-SoniaNeural", "Mike": "en-GB-RyanNeural"},
}
LANG = {"us": "en-US", "gb": "en-GB"}

# emoção do JSON -> estilo Azure e ajuste de ritmo (usado se a voz não tiver o estilo)
EMOCOES = {
    "neutral": (None, "+0%"),
    "sad": ("sad", "-12%"),
    "angry": ("angry", "+8%"),
    "calm": ("calm", "-8%"),
    "cheerful": ("cheerful", "+5%"),
}
FORMATO = "audio-24khz-48kbitrate-mono-mp3"
LIMITE_GRATIS = 500_000  # caracteres por mês (plano gratuito neural)


def ssml(texto, voz, lang, emocao, estilos_da_voz=None):
    estilo, ritmo = EMOCOES.get(emocao, EMOCOES["neutral"])
    corpo = f'<prosody rate="{ritmo}">{escape(texto)}</prosody>'
    usa_estilo = estilo and (estilos_da_voz is None or estilo in estilos_da_voz)
    if usa_estilo:
        corpo = f'<mstts:express-as style="{estilo}">{corpo}</mstts:express-as>'
    return (
        f'<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" '
        f'xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="{lang}">'
        f'<voice name="{voz}">{corpo}</voice></speak>'
    )


def host(regiao):
    return f"https://{regiao}.tts.speech.microsoft.com"


def listar_vozes(chave, regiao):
    import requests
    r = requests.get(host(regiao) + "/cognitiveservices/voices/list",
                     headers={"Ocp-Apim-Subscription-Key": chave}, timeout=30)
    r.raise_for_status()
    return {v["ShortName"]: v.get("StyleList", []) for v in r.json()}


def sintetizar(chave, regiao, xml):
    import requests
    r = requests.post(
        host(regiao) + "/cognitiveservices/v1",
        headers={"Ocp-Apim-Subscription-Key": chave,
                 "Content-Type": "application/ssml+xml",
                 "X-Microsoft-OutputFormat": FORMATO,
                 "User-Agent": "app-ingles"},
        data=xml.encode("utf-8"), timeout=60)
    r.raise_for_status()
    return r.content


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--texto", default="data/texto1.json")
    p.add_argument("--saida", default="audio")
    p.add_argument("--sotaques", default="us,gb")
    p.add_argument("--dry-run", action="store_true")
    p.add_argument("--list-voices", action="store_true")
    a = p.parse_args()

    chave = os.environ.get("AZURE_SPEECH_KEY")
    regiao = os.environ.get("AZURE_SPEECH_REGION")
    if (a.list_voices or not a.dry_run) and not (chave and regiao):
        sys.exit("Defina AZURE_SPEECH_KEY e AZURE_SPEECH_REGION (ou use --dry-run).")

    if a.list_voices:
        todas = listar_vozes(chave, regiao)
        for ac, falantes in VOZES.items():
            for f, v in falantes.items():
                print(f"{ac} {f}: {v} -> {'OK' if v in todas else 'NAO ENCONTRADA'} | estilos: {todas.get(v, [])}")
        return

    dados = json.loads(pathlib.Path(a.texto).read_text(encoding="utf-8"))
    estilos = listar_vozes(chave, regiao) if not a.dry_run else {}
    sotaques = [s.strip() for s in a.sotaques.split(",")]
    total = 0
    for ac in sotaques:
        for s in dados["sentences"]:
            voz = VOZES[ac][s["speaker"]]
            xml = ssml(s["en"], voz, LANG[ac], s.get("emotion", "neutral"),
                       estilos.get(voz) if estilos else None)
            total += len(s["en"])
            if a.dry_run:
                print(f"[{ac}] {s['id']} {voz}\n  {xml}\n")
                continue
            destino = pathlib.Path(a.saida) / ac / f"{s['id']}.mp3"
            destino.parent.mkdir(parents=True, exist_ok=True)
            if destino.exists():
                print("pula (já existe):", destino)
                continue
            destino.write_bytes(sintetizar(chave, regiao, xml))
            print("gerado:", destino)
    pct = 100 * total / LIMITE_GRATIS
    print(f"\nCaracteres do texto: {total} ({pct:.2f}% do limite mensal gratuito)")


if __name__ == "__main__":
    main()
