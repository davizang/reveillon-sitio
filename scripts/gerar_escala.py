#!/usr/bin/env python3
"""
Gera data/escala.json a partir de scripts/participantes.local.json.

Uso:
    python3 scripts/gerar_escala.py            # gera e publica (publicada: true)
    python3 scripts/gerar_escala.py --seed 7   # outra combinação

Regras aplicadas:
  - só entra quem está presente no dia
  - turnos: Manhã, Tarde, Noite
  - refeições não são sorteadas (aparecem como "A definir"; churrasco do dia 31 com os tios)
  - banheiros + louça: uma equipe única por turno
  - cada turno com metade "Jovem" e metade "Jovem há mais tempo" (o mais perto possível)
  - rodízio: penaliza repetir o mesmo turno e quem já trabalhou mais
  - pares em "nunca_juntos" nunca caem no mesmo turno
  - refeições: Manhã = café, Tarde = almoço + lanche, Noite = janta (churrasco só em 01/01)
  - 31/12: chegada às 15h, só café da tarde e ceia
  - 03/01: limpeza final geral com todo mundo presente

Os resultados de sorteios NÃO passam por aqui e nunca devem ir para o repositório.
"""
import argparse, json, random
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
ENTRADA = RAIZ / "scripts" / "participantes.local.json"
SAIDA = RAIZ / "data" / "escala.json"

DIAS = ["31/12", "01/01", "02/01", "03/01"]
TITULOS = {"31/12": "Qui · a virada", "01/01": "Sex", "02/01": "Sáb", "03/01": "Dom · despedida"}
TURNOS = ["Manhã", "Tarde", "Noite"]

# Tarefas de cada turno: (nome, vagas, sexo exigido ou None).
#   vagas = número  -> sorteado (com rodízio e metade de cada categoria)
#   vagas = "todos" -> todo mundo presente no dia
#   vagas = "texto" -> não sorteia; aparece o texto (ex.: "A definir")
# As refeições NÃO são sorteadas: quem cozinha será combinado depois.
def turno(refeicao, quem="A definir"):
    return [(refeicao, quem, None), ("Banheiros + louça", 3, None)]

PLANO = {
    "31/12": {"Tarde": turno("Café da tarde"), "Noite": turno("Ceia com churrasco", "Os tios")},  # chegada às 15h
    "01/01": {"Manhã": turno("Café da manhã"), "Tarde": turno("Almoço + lanche"), "Noite": turno("Janta")},
    "02/01": {"Manhã": turno("Café da manhã"), "Tarde": turno("Almoço + lanche"), "Noite": turno("Janta")},
    "03/01": {"Manhã": turno("Café da manhã"), "Tarde": turno("Almoço + lanche") + [("Limpeza final geral", "todos", None)]},
}
CATS = ("Jovem", "Jovem há mais tempo")


def conflita(nome, escolhidos, proibidos):
    return any(frozenset((nome, e)) in proibidos for e in escolhidos)


def montar_turno(presentes, tarefas, carga, mesmo_turno, turno, usados_no_dia, proibidos, rng):
    vagas = sum(v for _, v, _ in tarefas)
    alvo = {CATS[0]: (vagas + 1) // 2, CATS[1]: vagas // 2}
    escolhidos, por_cat, resultado = [], {c: 0 for c in CATS}, []

    def score(p):
        n = p["nome"]
        return (n in usados_no_dia, carga[n], mesmo_turno[(n, turno)], rng.random())

    for tarefa, n_vagas, sexo in tarefas:
        nomes = []
        for _ in range(n_vagas):
            cands = [p for p in presentes
                     if p["nome"] not in escolhidos
                     and (sexo is None or p.get("sexo") == sexo)
                     and not conflita(p["nome"], escolhidos, proibidos)]
            if not cands:
                break
            # prioriza a categoria que ainda está abaixo da metade
            falta = [p for p in cands if por_cat.get(p["categoria"], 0) < alvo.get(p["categoria"], 0)]
            p = min(falta or cands, key=score)
            escolhidos.append(p["nome"]); nomes.append(p["nome"])
            por_cat[p["categoria"]] = por_cat.get(p["categoria"], 0) + 1
        resultado.append({"tarefa": tarefa, "pessoas": nomes})
    return resultado, escolhidos


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--seed", type=int, default=2027)
    ap.add_argument("--rascunho", action="store_true", help="gera com publicada: false")
    args = ap.parse_args()
    rng = random.Random(args.seed)

    dados = json.loads(ENTRADA.read_text(encoding="utf-8"))
    pessoas = dados["pessoas"]
    proibidos = {frozenset(par) for a in dados.get("nunca_juntos", []) for par in
                 [(a[0], b) for b in a[1:]]}
    for p in pessoas:
        assert p["categoria"] in CATS, f"Categoria inválida para {p['nome']}: {p['categoria']}"

    carga = {p["nome"]: 0 for p in pessoas}
    mesmo_turno = {(p["nome"], t): 0 for p in pessoas for t in TURNOS}
    saida = []
    for dia in DIAS:
        presentes = [p for p in pessoas if dia in p["dias"]]
        turnos_dia, usados = [], set()
        for turno in TURNOS:
            tarefas = PLANO.get(dia, {}).get(turno)
            if not tarefas:
                continue
            normais = [t for t in tarefas if isinstance(t[1], int)]
            todos = [t for t in tarefas if t[1] == "todos"]
            fixos = [t for t in tarefas if isinstance(t[1], str) and t[1] != "todos"]
            res, escolhidos = montar_turno(presentes, normais, carga, mesmo_turno, turno, usados, proibidos, rng)
            for n in escolhidos:
                carga[n] += 1; mesmo_turno[(n, turno)] += 1; usados.add(n)
            res = [{"tarefa": t[0], "pessoas": [t[1]]} for t in fixos] + res
            res += [{"tarefa": t[0], "pessoas": sorted(p["nome"] for p in presentes)} for t in todos]
            turnos_dia.append({"turno": turno, "tarefas": res})
        saida.append({"data": dia, "titulo": TITULOS[dia], "turnos": turnos_dia})

    SAIDA.write_text(json.dumps({"publicada": not args.rascunho, "dias": saida},
                                ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Escala gravada em {SAIDA}")
    print("Carga por pessoa:", ", ".join(f"{n}={c}" for n, c in sorted(carga.items(), key=lambda x: -x[1])))


if __name__ == "__main__":
    main()
