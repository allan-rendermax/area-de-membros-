"""
Otimiza PDF com a mesma receita do iLovePDF (modo recomendado).

Receita medida em 02/12/2026 no Mapa da Aprovação do Piloto Privado
(124,6 MB -> 47,4 MB no iLovePDF; 47,5 MB aqui):
  - imagens reduzidas para 150 dpi no tamanho em que aparecem na página
  - JPEG qualidade 60, cor 4:2:0
  - Flate por cima do JPEG
  - texto, fontes e vetores intactos; imagens CMYK, máscaras e 1 bit ficam como estão

Uso:
  python scripts/otimizar-pdf.py ENTRADA.pdf SAIDA.pdf [--dpi 150] [--q 60]

Imprime uma linha JSON com o resultado. Saída 0 = ok; 2 = falha no arquivo;
3 = falta PyMuPDF, pikepdf ou Pillow.

Cópia de uso avulso: ~/.claude/skills/otimizar-pdf/scripts/otimizar_pdf.py.
Mudou a receita aqui? Mude lá também.
"""
import argparse
import io
import json
import sys
import zlib
from pathlib import Path

try:
    import fitz  # PyMuPDF
    import pikepdf
    from PIL import Image
except ImportError as exc:  # pragma: no cover
    print(json.dumps({"erro": f"falta biblioteca Python: {exc.name}. Rode: pip install pymupdf pikepdf pillow"}))
    sys.exit(3)

MIN_GANHO = 0.90  # só troca a imagem se ficar pelo menos 10% menor


def tamanhos_exibidos(path):
    """xref -> (largura_pol, altura_pol) máxima em que a imagem aparece."""
    out = {}
    doc = fitz.open(path)
    for page in doc:
        for info in page.get_image_info(xrefs=True):
            x = info.get("xref") or 0
            if not x:
                continue
            t = info.get("transform")
            if t:
                w = (t[0] ** 2 + t[1] ** 2) ** 0.5
                h = (t[2] ** 2 + t[3] ** 2) ** 0.5
            else:
                b = fitz.Rect(info["bbox"])
                w, h = b.width, b.height
            pw, ph = out.get(x, (0, 0))
            out[x] = (max(pw, w / 72.0), max(ph, h / 72.0))
    paginas = len(doc)
    doc.close()
    return out, paginas


def mascaras(pdf):
    s = set()
    for obj in pdf.objects:
        if isinstance(obj, pikepdf.Stream) and obj.get("/SMask") is not None:
            try:
                s.add(obj.SMask.objgen)
            except Exception:
                pass
    return s


def otimizar(entrada, saida, dpi=150, q=60):
    entrada, saida = Path(entrada), Path(saida)
    exib, paginas = tamanhos_exibidos(str(entrada))
    pdf = pikepdf.open(str(entrada))
    smasks = mascaras(pdf)
    trocadas = mantidas = 0

    for obj in list(pdf.objects):
        if not isinstance(obj, pikepdf.Stream) or obj.get("/Subtype") != "/Image":
            continue
        if obj.objgen in smasks or obj.get("/ImageMask") or obj.get("/Mask") is not None \
                or int(obj.get("/BitsPerComponent", 8)) != 8:
            mantidas += 1
            continue
        try:
            img = pikepdf.PdfImage(obj).as_pil_image()
        except Exception:
            mantidas += 1
            continue
        if img.mode not in ("RGB", "L"):  # CMYK e paleta ficam como estão
            mantidas += 1
            continue

        w, h = img.size
        xref = obj.objgen[0]
        if xref in exib:
            wi, hi = exib[xref]
            tw, th = int(round(wi * dpi)), int(round(hi * dpi))
            if tw > 0 and th > 0 and (w > tw or h > th):
                esc = max(tw / w, th / h)
                if esc < 1:
                    img = img.resize((max(1, round(w * esc)), max(1, round(h * esc))), Image.LANCZOS)

        buf = io.BytesIO()
        img.save(buf, "JPEG", quality=q, subsampling=2, optimize=True)
        jpg = buf.getvalue()
        flate = zlib.compress(jpg, 9)
        usar_flate = len(flate) < len(jpg)
        novo = flate if usar_flate else jpg

        if len(novo) >= len(obj.read_raw_bytes()) * MIN_GANHO:
            mantidas += 1
            continue

        filtro = pikepdf.Array([pikepdf.Name.FlateDecode, pikepdf.Name.DCTDecode]) if usar_flate else pikepdf.Name.DCTDecode
        obj.write(novo, filter=filtro, type_check=False)
        obj.Width, obj.Height = img.size
        obj.BitsPerComponent = 8
        for k in ("/DecodeParms", "/Decode"):
            if k in obj:
                del obj[k]
        trocadas += 1

    saida.parent.mkdir(parents=True, exist_ok=True)
    pdf.save(str(saida), compress_streams=True, object_stream_mode=pikepdf.ObjectStreamMode.generate)
    pdf.close()

    with fitz.open(str(saida)) as conferido:
        if len(conferido) != paginas:
            saida.unlink(missing_ok=True)
            raise RuntimeError(f"o PDF otimizado ficou com {len(conferido)} páginas, e o original tem {paginas}")

    return {"antes": entrada.stat().st_size, "depois": saida.stat().st_size, "paginas": paginas,
            "imagens_trocadas": trocadas, "imagens_mantidas": mantidas}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("entrada")
    ap.add_argument("saida")
    ap.add_argument("--dpi", type=int, default=150)
    ap.add_argument("--q", type=int, default=60)
    a = ap.parse_args()
    try:
        print(json.dumps(otimizar(a.entrada, a.saida, a.dpi, a.q)))
    except Exception as exc:
        print(json.dumps({"erro": str(exc) or exc.__class__.__name__}))
        sys.exit(2)


if __name__ == "__main__":
    main()
