"""Pagina locale di revisione delle schede di elezio.

    python server.py                  elenca i documenti fonte con schede in bozza
    python server.py <fonte>          prepara ramo e worktree, avvia il server, apre il browser

Il testo delle citazioni lo giudica il codice della pipeline, lo stesso della CI. Una
decisione scrive le schede nel worktree solo se la verifica della pipeline passa.
I progressi (giudizi, secondi, registro del cronometro) stanno nella cartella git del worktree, mai nei commit.
"""

import argparse
import datetime
import functools
import hashlib
import io
import json
import os
import re
import subprocess
import sys
import threading
import urllib.request
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import yaml

QUI = Path(__file__).resolve().parent
PORTE = range(4747, 4757)
LUCCHETTO = threading.RLock()
LUCCHETTO_PDF = threading.Lock()  # a parte: rendere una pagina non deve fermare le verifiche
sys.stdout.reconfigure(encoding="utf-8")


# ---------- git

def git(repo, *args, controlla=True):
    r = subprocess.run(["git", "-C", str(repo), *args], capture_output=True, text=True, encoding="utf-8")
    if controlla and r.returncode:
        sys.exit(f"git {' '.join(args)}: {r.stderr.strip()}")
    return r.stdout.strip() if r.returncode == 0 else ""


def worktree_del_ramo(repo, ramo):
    cartella = None
    for riga in git(repo, "worktree", "list", "--porcelain").splitlines():
        if riga.startswith("worktree "):
            cartella = Path(riga[9:])
        elif riga == f"branch refs/heads/{ramo}":
            return cartella
    return None


def altri_rami(repo, ramo, percorsi):
    """Rami non uniti che toccano le stesse schede: forse una revisione già fatta."""
    trovati = []
    for ref in git(repo, "for-each-ref", "--format=%(refname)", "--no-merged=origin/main",
                   "refs/heads", "refs/remotes/origin").splitlines():
        if ref.endswith("/HEAD") or ref in (f"refs/heads/{ramo}", f"refs/remotes/origin/{ramo}"):
            continue
        if git(repo, "diff", "--name-only", f"origin/main...{ref}", "--", *percorsi, controlla=False):
            trovati.append(ref)
    return trovati


def prepara_worktree(repo, fonte, ignora_rami):
    nome = re.sub(r"^\d{4}-|-(programma|accordo|programmatico)$", "", fonte["id"])
    ramo, cartella = f"task/47-revisione-{nome}", repo.parent / f"{repo.name}-revisione-{nome}"
    git(repo, "fetch", "-q", "origin")
    altri = altri_rami(repo, ramo, [f"contenuti/schede/{fonte['elezione']}/{p}" for p in fonte["partiti"]])
    if altri and not ignora_rami:
        sys.exit("Rami non uniti che toccano le stesse schede:\n  " + "\n  ".join(altri)
                 + "\nControllali prima di rivedere due volte; poi rilancia con --ignora-rami.")
    esistente = worktree_del_ramo(repo, ramo)
    if esistente:
        cartella = esistente
    elif cartella.exists():
        sys.exit(f"{cartella} esiste ma non è il worktree di {ramo}: non la tocco.")
    elif git(repo, "branch", "--list", ramo):
        git(repo, "worktree", "add", str(cartella), ramo)
    elif git(repo, "branch", "-r", "--list", f"origin/{ramo}"):
        git(repo, "worktree", "add", "--track", "-b", ramo, str(cartella), f"origin/{ramo}")
    else:
        git(repo, "worktree", "add", "--no-track", "-b", ramo, str(cartella), "origin/main")
    indietro = git(cartella, "rev-list", "--count", "HEAD..origin/main")
    print(f"ramo {ramo}\nworktree {cartella}" + (f"\nattenzione: {indietro} commit dietro origin/main" if indietro != "0" else ""))
    return cartella


# ---------- dati

class Revisione:
    def __init__(self, radice, fonti_dir, fonte, revisore):
        sys.path.insert(0, str(radice / "pipeline"))
        from elezio_pipeline import citazioni, schede
        self.citazioni, self.schede = citazioni, schede
        if schede.cartella().resolve() != (radice / "contenuti" / "schede").resolve():
            sys.exit(f"La pipeline scriverebbe in {schede.cartella()}, non nel worktree: controlla ELEZIO_CONTENUTI.")
        self.radice, self.fonti_dir, self.fonte, self.revisore = radice, fonti_dir, fonte, revisore
        contenuti = radice / "contenuti"
        carica = lambda p: yaml.safe_load(p.read_text(encoding="utf-8"))
        self.temi = carica(contenuti / "temi.yaml")
        self.fonti = {y["id"]: y for y in map(carica, (contenuti / "fonti").glob("*.yaml"))}
        self.sigle = [carica(contenuti / "partiti" / f"{p}.yaml")["sigla"] for p in fonte["partiti"]]
        self.pagine = citazioni.pagine_del_testo((fonti_dir / fonte["testo_estratto"]).read_text(encoding="utf-8"))
        righe = (fonti_dir / "lavoro" / fonte["id"] / "passaggi.jsonl").read_text(encoding="utf-8").splitlines()
        self.passaggi = [{"id": p["id"][-4:], "pagina": p["pagina"], "sezione": p.get("sezione") or "",
                          "temi": p["temi"], "testo": p["testo"]} for p in map(json.loads, filter(None, righe))]
        dir_git = Path(git(radice, "rev-parse", "--absolute-git-dir"))
        self.file_stato = dir_git / f"revisione-{fonte['id']}.json"
        self.stati = json.loads(self.file_stato.read_text(encoding="utf-8")) if self.file_stato.exists() else {}
        import pypdfium2
        self.pdf = pypdfium2.PdfDocument(fonti_dir / "pdf" / f"{fonte['id']}.pdf")
        self.misure = [self.pdf.get_page_size(i) for i in range(len(self.pdf))]
        for t in self.temi:
            self.scheda(t["id"])  # si ferma subito se le schede dei partiti non sono uguali

    def percorsi(self, tema):
        return [self.schede.percorso(self.fonte["elezione"], p, tema) for p in self.fonte["partiti"]]

    def scheda(self, tema):
        """(frontmatter, sintesi, impronta) del tema, uguale per tutti i partiti della fonte."""
        lette = [self.schede.leggi(p) for p in self.percorsi(tema)]
        senza = [({k: v for k, v in f.items() if k != "partito"}, c) for f, c in lette]
        if any(s != senza[0] for s in senza):
            raise SystemExit(f"{tema}: le schede di {', '.join(self.fonte['partiti'])} non sono uguali, vanno riviste a parte")
        return *lette[0], hashlib.sha256(self.percorsi(tema)[0].read_bytes()).hexdigest()[:12]

    def stato_da_file(self, tema, secondi=0, registro=()):
        f, corpo, base = self.scheda(tema)
        fatta = f["stato"] != "bozza"
        return {"base": base, "esito": "verificata" if fatta else "in corso", "titolo": f.get("titolo") or "",
                "sintesi": corpo, "nota": f.get("note") or "", "sintesi_ok": fatta, "secondi": secondi, "registro": list(registro), "vuote": [],
                "citazioni": [{"k": f"c{i}", "id": c.get("id"), "fonte": c["fonte"], "pagina": c["pagina"],
                               "sotto_questione": c.get("sotto_questione") or "", "testo": c["testo"],
                               "anche_in": c.get("anche_in"),
                               "stato": "regge" if fatta else "da vedere", "aggiunta": False}
                              for i, c in enumerate(f.get("citazioni") or [])]}

    def stato(self, tema):
        """I progressi salvati; se il file è cambiato fuori dalla pagina vale il file, e restano secondi e registro."""
        s = self.stati.get(tema)
        base = self.scheda(tema)[2]
        if s and s["base"] == base:
            return {"vuote": []} | s  # i progressi salvati prima di questo controllo non hanno l'elenco
        nuovo = self.stato_da_file(tema, s["secondi"], s.get("registro") or ()) if s else self.stato_da_file(tema)
        if s:
            nuovo["cambiata_fuori"] = True
        return nuovo

    def salva_stati(self):
        provvisorio = self.file_stato.with_suffix(".tmp")
        provvisorio.write_text(json.dumps(self.stati, ensure_ascii=False, indent=1), encoding="utf-8")
        os.replace(provvisorio, self.file_stato)

    def ricerche(self):
        """Le parole da cercare per ogni sotto-questione; senza voce nel file, quelle del suo nome."""
        voci = yaml.safe_load((QUI / "ricerche.yaml").read_text(encoding="utf-8"))
        return {t["id"]: {q: [str(p) for p in (voci.get(t["id"]) or {}).get(q) or
                              [p[:-1] for p in re.findall(r"\w{5,}", q)] or [q]]
                          for q in t["sotto_questioni"]} for t in self.temi}

    def dati(self):
        temi, ricerche = [], self.ricerche()
        for t in self.temi:
            f, _, _ = self.scheda(t["id"])
            temi.append({k: t.get(k) or [] for k in ("id", "nome", "sotto_questioni", "dentro", "altrove")}
                        | {"posizione": f["posizione"], "nota": f.get("note") or "", "stato": self.stato(t["id"]),
                           "ricerche": ricerche[t["id"]]})
        return {"fonte": {"id": self.fonte["id"], "titolo": self.fonte["titolo"], "elezione": self.fonte["elezione"],
                          "sigle": self.sigle, "ocr": bool(self.fonte.get("ocr"))},
                "worktree": str(self.radice), "passaggi": self.passaggi, "temi": temi,
                "pdf": [round(a / l, 4) for l, a in self.misure], "max_parole": self.schede.MAX_PAROLE_CITAZIONI}

    def giudica(self, pagina, testo):
        """Il verdetto della pipeline; se non è lì, dove altro sta nel documento."""
        e = self.citazioni.verifica_citazione(self.pagine, pagina, testo)
        if e.ok:
            uguale = str(e.pagina) == str(pagina)
            return {"ok": uguale, "altra": None if uguale else e.pagina}
        cercata = self.citazioni.normalizza(testo)
        for n in self.pagine:
            # prima il confronto semplice: la pipeline spiega ogni pagina fallita, e su tutte costa secondi
            if cercata and cercata in self.coppia(n):
                r = self.citazioni.verifica_citazione(self.pagine, n, testo)
                if r.ok:
                    return {"ok": False, "altra": r.pagina}
        return {"ok": False, "altra": None, "motivo": e.dettaglio or e.motivo}

    @functools.lru_cache(maxsize=None)
    def coppia(self, n):
        return self.citazioni.normalizza("\n".join(self.pagine[k] for k in (n, n + 1) if k in self.pagine))

    @functools.lru_cache(maxsize=80)
    def immagine(self, n, larghezza):
        pagina = self.pdf[n - 1]
        uscita = io.BytesIO()
        pagina.render(scale=larghezza / pagina.get_width()).to_pil().convert("RGB").save(uscita, "JPEG", quality=85)
        return uscita.getvalue()

    # ---------- scrittura

    def progresso(self, tema, s):
        if s["base"] != self.scheda(tema)[2]:
            raise ValueError("La scheda è cambiata fuori da questa pagina: ricarica.")
        s.pop("cambiata_fuori", None)
        self.stati[tema] = s
        self.salva_stati()

    def scrivi(self, tema, s, stato):
        """Scrive la scheda di ogni partito della fonte; se la verifica fallisce rimette i file di prima."""
        if s["base"] != self.scheda(tema)[2]:
            raise ValueError("La scheda è cambiata fuori da questa pagina: ricarica.")
        oggi = datetime.date.today()
        vive = [c for c in s["citazioni"] if c["stato"] != "tolta"]
        citazioni = []
        for c in vive:
            nuova = {"id": c["id"]} if c.get("id") else {}
            nuova |= {"fonte": c.get("fonte") or self.fonte["id"], "pagina": c["pagina"]}
            if c["sotto_questione"]:
                nuova["sotto_questione"] = c["sotto_questione"]
            if c.get("anche_in"):  # la sovrapposizione voluta con un altro tema (#132)
                nuova["anche_in"] = c["anche_in"]
            citazioni.append(nuova | {"testo": " ".join(c["testo"].split())})
        if stato == "verificata":
            if any(c["stato"] != "regge" for c in vive) or not s["sintesi_ok"]:
                raise ValueError("Ci sono citazioni da vedere o la sintesi non è confermata.")
            if any(not self.giudica(c["pagina"], c["testo"])["ok"] for c in citazioni):
                raise ValueError("Una citazione non sta nella pagina indicata.")
            viste = {c["sotto_questione"] for c in vive} | set(s.get("vuote") or [])
            mancano = [q for t in self.temi if t["id"] == tema for q in t["sotto_questioni"] if q not in viste]
            if mancano:
                raise ValueError("Sotto-questioni vuote da controllare: " + "; ".join(mancano))
        prima = {p: p.read_bytes() for p in self.percorsi(tema)}
        try:
            for p in prima:
                f, _ = self.schede.leggi(p)
                posizione = "dichiarata" if citazioni else f["posizione"]
                nuovo = {k: f[k] for k in ("partito", "tema", "elezione")} | {"posizione": posizione}
                if s["titolo"].strip():
                    nuovo["titolo"] = " ".join(s["titolo"].split())
                nuovo |= {"citazioni": citazioni, "stato": stato}
                if stato == "verificata":
                    nuovo |= {"verificata_il": oggi, "revisore": self.revisore}
                nuovo["aggiornata_il"] = oggi
                nuovo |= {k: v for k, v in f.items() if k not in nuovo
                          and k not in ("titolo", "note", "verificata_il", "revisore")}
                if s["nota"].strip():
                    nuovo["note"] = " ".join(s["nota"].split())
                # una copia senza oggetti condivisi: lo YAML non deve usare ancore
                self.schede.scrivi(p, json.loads(json.dumps(nuovo, default=str), object_hook=_date), s["sintesi"].strip())
            sotto = {t["id"]: t["sotto_questioni"] for t in self.temi}
            mie = {p.relative_to(self.schede.cartella()).as_posix() for p in prima}
            errori = {k: v for k, v in self.schede.verifica(sotto, self.fonti, self.fonti_dir).items() if k in mie}
            if errori:
                raise ValueError("La verifica della pipeline non passa: " + "; ".join(dict.fromkeys(sum(errori.values(), []))))
        except BaseException:
            for p, b in prima.items():
                p.write_bytes(b)
            raise
        s = s | {"base": self.scheda(tema)[2], "esito": {"verificata": "verificata"}.get(stato, "bozza")}
        self.stati[tema] = s
        self.salva_stati()
        return s

    def decidi(self, tema, s, esito):
        if esito not in ("verificata", "bozza"):
            raise ValueError("esito non valido")
        s = self.scrivi(tema, s, esito)
        print(f"{tema}: {esito} in {s['secondi'] // 60} min {s['secondi'] % 60:02d} s", flush=True)
        return s

    def riapri(self, tema):
        """Una scheda riaperta torna bozza anche nel file: non resta «verificata» mentre la si cambia."""
        s = self.stato(tema)
        s.pop("cambiata_fuori", None)
        if s["esito"] == "verificata":
            s = self.scrivi(tema, s, "bozza")
        s["esito"] = "in corso"
        self.stati[tema] = s
        self.salva_stati()
        return s


def _date(d):
    for k in ("verificata_il", "aggiornata_il"):
        if isinstance(d.get(k), str):
            d[k] = datetime.date.fromisoformat(d[k])
    return d


# ---------- http

def gestore(rev, porta):
    ospiti = {f"127.0.0.1:{porta}", f"localhost:{porta}"}

    class Gestore(BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def rispondi(self, corpo, tipo="application/json; charset=utf-8", codice=200, cache="no-store"):
            if not isinstance(corpo, bytes):
                corpo = json.dumps(corpo, ensure_ascii=False, default=str).encode("utf-8")
            self.send_response(codice)
            self.send_header("Content-Type", tipo)
            self.send_header("Content-Length", str(len(corpo)))
            self.send_header("Cache-Control", cache)
            self.end_headers()
            self.wfile.write(corpo)

        def do_GET(self):
            if self.headers.get("Host") not in ospiti:
                return self.rispondi({"errore": "host"}, codice=403)
            m = re.fullmatch(r"/pdf/(\d+)\.jpg", self.path)
            if m and 1 <= int(m[1]) <= len(rev.misure):
                with LUCCHETTO_PDF:
                    immagine = rev.immagine(int(m[1]), 1500)
                return self.rispondi(immagine, "image/jpeg", cache="max-age=3600")
            with LUCCHETTO:
                if self.path == "/":
                    return self.rispondi((QUI / "pagina.html").read_bytes(), "text/html; charset=utf-8")
                if self.path == "/dati":
                    return self.rispondi(rev.dati())
                if self.path == "/chi":
                    return self.rispondi({"fonte": rev.fonte["id"]})
            self.rispondi({"errore": "non trovato"}, codice=404)

        def do_POST(self):
            # l'intestazione propria ferma le richieste di altri siti aperti nel browser
            if self.headers.get("Host") not in ospiti or self.headers.get("X-Elezio") != "1":
                return self.rispondi({"errore": "richiesta rifiutata"}, codice=403)
            try:
                d = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
                with LUCCHETTO:
                    if self.path == "/verifica":
                        return self.rispondi([rev.giudica(c["pagina"], c["testo"]) for c in d])
                    if d.get("tema") not in {t["id"] for t in rev.temi}:
                        raise ValueError("tema sconosciuto")
                    if self.path == "/stato":
                        rev.progresso(d["tema"], d["stato"])
                        return self.rispondi({"ok": True})
                    if self.path == "/decidi":
                        return self.rispondi(rev.decidi(d["tema"], d["stato"], d["esito"]))
                    if self.path == "/riapri":
                        return self.rispondi(rev.riapri(d["tema"]))
                self.rispondi({"errore": "non trovato"}, codice=404)
            except (ValueError, KeyError, TypeError) as ex:
                self.rispondi({"errore": str(ex)}, codice=400)

    return Gestore


def elenco(repo):
    for p in sorted((repo / "contenuti" / "fonti").glob("*.yaml")):
        y = yaml.safe_load(p.read_text(encoding="utf-8"))
        stati = [re.search(r"^stato: (\w+)", f.read_text(encoding="utf-8"), re.M)[1]
                 for f in (repo / "contenuti" / "schede" / str(y["elezione"]) / y["partiti"][0]).glob("*.md")]
        if stati:
            print(f"{y['id']:32} {stati.count('bozza'):3} in bozza, {len(stati) - stati.count('bozza'):3} verificate"
                  f"  ({', '.join(y['partiti'])})")


def repo_principale():
    """La cartella principale di elezio, anche se la skill gira da un worktree."""
    comune = subprocess.run(["git", "-C", str(QUI), "rev-parse", "--path-format=absolute", "--git-common-dir"],
                            capture_output=True, text=True, check=True).stdout.strip()
    return Path(comune).parent


def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("fonte", nargs="?", help="id della fonte o una parte unica, es. pd, m5s, avs, azione-iv, piu-europa")
    a.add_argument("--repo", type=Path, default=repo_principale(),
                   help="cartella principale di elezio (di solito ricavata da git)")
    a.add_argument("--radice", type=Path, help="usa questa cartella invece di creare il worktree (per le prove)")
    a.add_argument("--revisore", default="simones99")
    a.add_argument("--ignora-rami", action="store_true")
    a.add_argument("--non-aprire", action="store_true", help="non apre il browser")
    o = a.parse_args()
    if not o.fonte:
        return elenco(o.repo)
    trovate = [p for p in (o.repo / "contenuti" / "fonti").glob("*.yaml") if o.fonte == p.stem] or \
              [p for p in (o.repo / "contenuti" / "fonti").glob("*.yaml") if f"-{o.fonte}-" in p.stem]
    if len(trovate) != 1:
        sys.exit(f"«{o.fonte}» corrisponde a {len(trovate)} fonti: " + ", ".join(p.stem for p in trovate))
    fonte = yaml.safe_load(trovate[0].read_text(encoding="utf-8"))
    for porta in PORTE:
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{porta}/chi", timeout=0.5) as r:
                if json.load(r).get("fonte") == fonte["id"]:
                    print(f"già aperta: http://127.0.0.1:{porta}/")
                    return None if o.non_aprire else webbrowser.open(f"http://127.0.0.1:{porta}/")
        except (OSError, ValueError, AttributeError):
            continue
    radice = o.radice or prepara_worktree(o.repo, fonte, o.ignora_rami)
    rev = Revisione(radice.resolve(), (o.repo.parent / "elezio-fonti").resolve(), fonte, o.revisore)
    ThreadingHTTPServer.allow_reuse_address = False  # su Windows due server starebbero sulla stessa porta
    for porta in PORTE:
        try:
            server = ThreadingHTTPServer(("127.0.0.1", porta), gestore(rev, porta))
            break
        except OSError:
            continue
    else:
        sys.exit("Nessuna porta libera tra 4747 e 4756.")
    print(f"pagina http://127.0.0.1:{porta}/", flush=True)
    if not o.non_aprire:
        webbrowser.open(f"http://127.0.0.1:{porta}/")
    server.serve_forever()


if __name__ == "__main__":
    main()
