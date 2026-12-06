"""Cálculo, seleção, HTML e histórico. A coleta pertence ao SDK; avaliação pertence ao Codex; envio pertence à aplicação."""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from datetime import datetime, timedelta
from decimal import ROUND_HALF_UP, Decimal
from fractions import Fraction
from html import escape
from http import HTTPStatus
from pathlib import Path
from string import Template
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[3]
TZ = ZoneInfo("America/Sao_Paulo")
RECIPIENT = "lucassiyahoo.com.br@gmail.com"
WEIGHTS = {"mandatory": Decimal(70), "desirable": Decimal(15), "responsibilities": Decimal(15)}
VALUES = {Decimal(0), Decimal("0.25"), Decimal("0.5"), Decimal("0.75"), Decimal(1)}


def load_json(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def local_time(value):
    parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))

    return parsed.replace(tzinfo=TZ) if parsed.tzinfo is None else parsed.astimezone(TZ)


def duration_months(value):
    """Converte somente durações explícitas em anos/meses, sem inferir datas."""
    value = value.strip().lower().replace(",", ".")

    if not value:
        return None

    if value == "0":
        return Decimal(0)

    matches = list(re.finditer(r"(\d+(?:\.\d+)?)\s*(anos?|meses|mês|mes)\b", value))

    remainder = re.sub(r"(\d+(?:\.\d+)?)\s*(anos?|meses|mês|mes)\b", "", value)

    if not matches or remainder.strip(" e;+"):
        return None

    return sum((Decimal(m[1]) * (12 if m[2].startswith("ano") else 1) for m in matches), Decimal(0))


def combined_professional_months(professional, internship):
    durations = [duration_months(v) for v in (professional, internship) if v.strip()]

    if not durations or any(v is None for v in durations):
        return None

    return sum(durations, Decimal(0))


def profile():
    experience = (ROOT / "agent/docs/experiencia-tecnologias.txt").read_text(encoding="utf-8")

    blocks = []

    for block in re.split(r"(?m)(?=^ID:)", experience):
        fields = {}

        for line in block.splitlines():
            if ":" in line:
                key, value = line.split(":", 1)
                fields[key.strip()] = value.strip()

        if not fields.get("Tecnologia ou prática"):
            continue

        total = combined_professional_months(
            fields.get("Tempo de experiência profissional", ""), fields.get("Tempo de estágio", "")
        )

        blocks.append({"fields": fields, "professional_months_including_internship": str(total) if total is not None else None})

    resumes = {}

    for path in sorted((ROOT / "agent/docs/Resumes").glob("*.pdf")):
        result = subprocess.run(["pdftotext", "-layout", str(path), "-"], check=True, capture_output=True, text=True)

        resumes[path.name] = result.stdout

    return {"experience_text": experience, "experience_blocks": blocks,
            "profile": (ROOT / "agent/docs/profile.md").read_text(encoding="utf-8"), "resumes": resumes}


def compatibility(groups):
    numerator, denominator = Fraction(0), Fraction(0)

    for group, weight in WEIGHTS.items():
        items = groups.get(group, [])

        if not items:
            continue

        scores = [Decimal(str(item["score"])) for item in items]

        if any(score not in VALUES for score in scores):
            raise ValueError("Pontuação fora da escala autorizada")

        numerator += Fraction(weight) * sum(Fraction(score) for score in scores) / len(scores)

        denominator += Fraction(weight)

    return numerator * 100 / denominator if denominator else None


def job_key(job):
    return (job["company_id"], "id", str(job["job_id"])) if job.get("job_id") else (job["company_id"], "url", job["url"])


def published_in_window(value, started_at):
    if not value:
        return True

    if len(value) == 10:
        date = datetime.fromisoformat(value).date()

        return (started_at - timedelta(days=14)).date() <= date <= started_at.date()

    return started_at - timedelta(days=14) <= local_time(value) <= started_at


def eligible(job, started_at):
    if not job["details_read"] or job["level"] not in {"pleno", "senior", "unknown"}:
        return False

    modality = job["modality"]

    remote_from_brazil = job.get("remote_from_brazil")
    location_ok = (modality == "unknown"
                   or (modality == "remote" and (remote_from_brazil is True or remote_from_brazil is None))
                   or (modality == "hybrid" and job.get("in_porto_alegre_metro") is True))

    if not location_ok or not published_in_window(job.get("published_at"), started_at):
        return False

    score = compatibility(job["groups"])

    return score is not None and score >= Decimal(60)


def select_jobs(run, history, companies):
    known = {c["id"] for c in companies}

    seen = {job_key(j) for j in history["sent_jobs"]}

    selected = []

    for job in run["jobs"]:
        if job["company_id"] not in known:
            raise ValueError("Empresa não cadastrada em empresas.json")

        key = job_key(job)

        if key not in seen and eligible(job, local_time(run["started_at"])):
            selected.append(job)

            seen.add(key)

    return selected


def escapeQuote(value):
    return escape(str(value), quote=True)


def safe_url(url):
    parsed = urlsplit(url)

    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        raise ValueError("Link de vaga deve ser HTTP(S)")

    return escapeQuote(url)


REGION_GROUPS = {
    "Americanas Grande Porte": "América do Norte",
    "Consultorias Americanas": "América do Norte",
    "Europeias": "EMEA",
    "Consultorias Europeias": "EMEA",
    "Brasileiras": "Brasileiras",
}
REGION_COLORS = {"América do Norte": "#854545", "EMEA": "#304f69", "Brasileiras": "#285e39"}
LEVELS = {"senior": ("Sênior", 0), "pleno": ("Pleno", 1), "unknown": ("⚠️ Nível não informado", 2)}
MODALITIES = {"remote": "Remota", "hybrid": "Híbrido"}
COLUMNS = (("Empresa", 14), ("Vaga", 25), ("Nível", 12), ("Modalidade", 16),
           ("Publicação", 15), ("Compatibilidade", 18))
STYLING = {
    "cell": "padding:10px 5px;border:1px solid #d8e4d7;text-align:center;vertical-align:middle;",
    "header": "background:#deebd7;color:#203d2a;",
    "link": "color:#24683b;text-decoration:underline;",
    "badge": "display:inline-block;border-radius:14px;padding:3px 8px;",
    "known_mode": "#e6efdd",
    "unknown_mode": "#efece6",
    "score_high": "#216638",
    "score_medium": "#82630c",
    "score_low": "#984a23",
    "notice": "margin-top:28px;padding:18px;border:1px solid #d9b66d;border-radius:8px;background:#fffaf0;",
}


def grouped_jobs(jobs, companies):
    by_id = {company["id"]: company for company in companies}
    groups = {region: [] for region in REGION_COLORS}
    for job in jobs:
        company = by_id[job["company_id"]]
        region = REGION_GROUPS[company["region_group"]]
        groups[region].append((company["name"], job))
    for rows in groups.values():
        rows.sort(key=lambda row: (row[0].casefold(), LEVELS[row[1]["level"]][1]))
    return groups


def publication_html(job):
    value = job.get("published_at")
    if not value:
        return "Data não informada"
    published = datetime.fromisoformat(value) if len(value) == 10 else local_time(value)
    label = published.strftime("%d/%m/%Y")
    if job.get("publication_url"):
        return f'<a style="{STYLING["link"]}" href="{safe_url(job["publication_url"])}">{label}</a>'
    return label


def score_html(raw):
    score = (Decimal(raw.numerator) / Decimal(raw.denominator)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    color = STYLING["score_low"]
    if score >= 85:
        color = STYLING["score_high"]
    elif score >= 75:
        color = STYLING["score_medium"]
    label = str(score).replace(".", ",")
    return f'<strong style="font-size:17px;color:{color}">{label}%</strong>'


def job_row(company_name, job):
    modality = MODALITIES.get(job["modality"], "⚠️ Modalidade não informada")
    background = STYLING["known_mode"] if job["modality"] in MODALITIES else STYLING["unknown_mode"]
    values = (
        escapeQuote(company_name),
        f'<strong>{escapeQuote(job["title"])}</strong><br>'
        f'<a style="{STYLING["link"]}" href="{safe_url(job["url"])}">Ver vaga ↗</a>',
        LEVELS[job["level"]][0],
        f'<span style="{STYLING["badge"]}background:{background}">{modality}</span>',
        publication_html(job),
        score_html(compatibility(job["groups"])),
    )
    cells = "".join(f'<td style="{STYLING["cell"]}">{value}</td>' for value in values)
    return f"<tr>{cells}</tr>"


def regional_table(region, rows):
    count = len(rows)
    label = f'{region}: {count} {"vaga" if count == 1 else "vagas"}'
    headers = "".join(
        f'<th scope="col" width="{width}%" style="{STYLING["cell"]}{STYLING["header"]}">{name}</th>'
        for name, width in COLUMNS
    )
    body = "".join(job_row(company, job) for company, job in rows)
    return (
        f'<h2 style="margin:24px 0 8px;text-align:left;font-size:19px;color:{REGION_COLORS[region]}">{label}</h2>'
        '<table width="100%" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:14px">'
        f'<thead><tr>{headers}</tr></thead><tbody>{body}</tbody></table>'
    )


def render_tables(jobs, companies):
    return "\n".join(regional_table(region, rows) for region, rows in grouped_jobs(jobs, companies).items() if rows)


def get_failures(companies_by_id, coverage):
    return [(companies_by_id[cid]["name"], entry["reason"]) for cid, entry in coverage.items() if entry["status"] == "failed"]


FAILURE_MESSAGES = {
    "login_required": "O portal exige autenticação.",
    "blocked": "O portal bloqueou o acesso ou solicitou uma verificação.",
    "invalid_page": "O portal exibiu uma página de erro.",
    "invalid_description": "A descrição da vaga estava indisponível.",
    "pagination_stalled": "O portal repetiu a página de resultados.",
    "PDF vazio ou inválido": "O documento da vaga estava vazio ou inválido.",
    "Empresa não consultada": "A empresa não foi consultada nesta execução.",
}


def friendly_reason(reason):
    http = re.search(r"\bHTTP\s+(\d{3})\b", reason, re.I)
    if http:
        code = int(http[1])
        try:
            description = HTTPStatus(code).phrase
        except ValueError:
            description = "Resposta do portal sem descrição disponível"
        return f"{code} - {description}."
    timeout = re.search(r"\btimeout\s+(\d+)\s*ms\b", reason, re.I)
    if timeout:
        seconds = format(Decimal(timeout[1]) / 1000, "f").replace(".", ",")
        unit = "segundo" if seconds == "1" else "segundos"
        return f"Timeout de {seconds} {unit} excedido durante a consulta."
    limit = re.search(r"limite de (\d+) páginas", reason, re.I)
    if limit:
        return f"Limite de {limit[1]} páginas atingido."
    for marker, message in FAILURE_MESSAGES.items():
        if marker.casefold() in reason.casefold():
            return message
    return "Não foi possível concluir a consulta."


def failure_notice(failures, company_count):
    if not failures:
        return ""
    details = []
    for name, reason in failures:
        # O adaptador de coleta separa os erros de cada empresa com ponto e vírgula.
        messages = [friendly_reason(part) for part in reason.split(";") if part.strip()]
        lines = "".join(f'<div style="padding-left:18px">{escapeQuote(message)}</div>'
                        for message in dict.fromkeys(messages or [friendly_reason("")]))
        details.append(f'<div style="margin-top:10px"><em>{escapeQuote(name)}:</em>{lines}</div>')
    count = len(failures)
    summary = f"{count} de {company_count} empresas com falha na consulta." if company_count != 1 else "1 empresa com falha na consulta."
    return (f'<div style="{STYLING["notice"]}"><h2 style="margin:0;text-align:center;font-size:20px;color:#725419">'
            f'Consulta incompleta</h2><p style="margin:6px 0;text-align:center">{summary}</p>{"".join(details)}</div>')


def compose_email(date, jobs, companies, failures):
    count = len(jobs)
    summary = "1 vaga encontrada" if count == 1 else f"{count} vagas encontradas"
    tables = render_tables(jobs, companies) if jobs else "<p>Nenhuma vaga nova para incluir neste envio.</p>"
    template = Template((ROOT / "agent/email/template/job-digest.html").read_text(encoding="utf-8"))
    return template.substitute(date=date, summary=summary, tables=tables, notice=failure_notice(failures, len(companies)))


def prepare(run, history, companies):
    companies_by_id = {c["id"]: c for c in companies}
    coverage = run["coverage"]
    if set(coverage) != set(companies_by_id):
        raise ValueError("Registrar a cobertura de todas as empresas")
    if any(entry["status"] not in {"complete", "failed"} for entry in coverage.values()):
        raise ValueError("Cobertura deve ser complete ou failed")

    jobs = select_jobs(run, history, companies)
    date = local_time(run["started_at"]).strftime("%d/%m/%Y")
    subject = f"Jornal de Vagas - {date} - {len(jobs)} vagas encontradas"
    html = compose_email(date, jobs, companies, get_failures(companies_by_id, coverage))
    return {**({"collection_report": run["collection_report"]} if run.get("collection_report") else {}),
            "to": RECIPIENT, "subject": subject, "html": html, "started_at": run["started_at"],
            "jobs": [{k: j.get(k) for k in ("company_id", "job_id", "url", "title")} for j in jobs]}


def record_delivery(history, delivery, message_id, sent_at):
    if not isinstance(message_id, str) or not message_id.strip():
        raise ValueError("Confirmação do provedor de email com ID é necessária")
    if delivery["to"] != RECIPIENT:
        raise ValueError("Destinatário diferente do autorizado")
    seen = {job_key(j) for j in history["sent_jobs"]}
    result = {**history, "sent_jobs": list(history["sent_jobs"])}
    for job in delivery["jobs"]:
        if job_key(job) not in seen:
            result["sent_jobs"].append({**job, "sent_at": sent_at, "message_id": message_id})
            seen.add(job_key(job))
    return result


def collection(report_path):
    """Read the exact finished SDK report; never modify collection artifacts."""
    report = load_json(report_path)
    if not report.get("finishedAt"):
        raise ValueError("Aguarde o término do coletor antes de avaliar")
    results = {company["companyId"]: company for company in report["companies"]}
    coverage, documents = {}, []
    for company in load_json(ROOT / "collector/empresas.json"):
        result = results.get(company["id"])
        if result is None:
            coverage[company["id"]] = {"status": "failed", "reason": report.get("error") or "Empresa não consultada nesta execução"}
            continue
        errors = result.get("errors", [])
        coverage[company["id"]] = {"status": "complete"} if result["status"] == "completed" else {
            "status": "failed", "reason": "; ".join(error["stage"] + ": " + error["message"] for error in errors) or "Coleta incompleta"}
        for job in result.get("jobs", []):
            document = job.get("document", {})
            if document.get("status") == "completed":
                documents.append({"company_id": company["id"], "job_id": job.get("id"), "title": job["title"],
                                  "url": job["url"], "pdf_path": document["pdfPath"], "metadata_path": document["metadataPath"]})
    return {"run_id": report["runId"], "collection_report": str(Path(report_path).resolve()),
            "started_at": report["startedAt"], "coverage": coverage, "documents": documents}


def cleanup_pdfs(report_path, history, message_id):
    report_path = Path(report_path).resolve()
    report = load_json(report_path)
    receipt = history.get("confirmed_runs", {}).get(report["runId"], {})
    if not message_id or receipt.get("message_id", receipt.get("gmail_message_id")) != message_id or receipt.get("collection_report") != str(report_path):
        raise ValueError("Limpeza exige envio confirmado e registro desta execução no histórico")
    if not report.get("finishedAt"):
        raise ValueError("Coleta ainda não finalizada")
    pdf_root = (ROOT / "collector/pdfs").resolve()
    paths = []
    for company in report["companies"]:
        for job in company.get("jobs", []):
            document = job.get("document", {})
            if document.get("status") != "completed":
                continue
            path = Path(document["pdfPath"]).resolve()
            if not path.is_relative_to(pdf_root) or path.suffix != ".pdf" or path.parent.name != report["runId"]:
                raise ValueError("PDF fora da pasta da execução atual")
            paths.append(path)
    deleted = 0
    for path in set(paths):
        if path.exists():
            path.unlink()
            deleted += 1
    return {"deleted_pdfs": deleted, "run_id": report["runId"]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["profile", "collection", "prepare", "record", "cleanup"])
    args = parser.parse_args()
    if args.command == "profile":
        output = profile()
    else:
        payload = json.load(sys.stdin)
        path = ROOT / "agent/data/history.json"
        history = load_json(path)
        if args.command == "collection":
            output = collection(payload["collection_report"])
        elif args.command == "cleanup":
            output = cleanup_pdfs(payload["collection_report"], history, payload.get("message_id", payload.get("gmail_message_id")))
        elif args.command == "prepare":
            output = prepare(payload, history, load_json(ROOT / "collector/empresas.json"))
        else:
            updated = record_delivery(history, payload["delivery"], payload.get("message_id", payload.get("gmail_message_id")), payload["sent_at"])
            report_path = payload["delivery"].get("collection_report")
            if report_path:
                run = collection(report_path)
                updated["confirmed_runs"] = {**updated.get("confirmed_runs", {}), run["run_id"]: {
                    "message_id": payload.get("message_id", payload.get("gmail_message_id")), "sent_at": payload["sent_at"],
                    "collection_report": run["collection_report"]}}
            temporary = path.with_suffix(".json.tmp")
            temporary.write_text(json.dumps(updated, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            temporary.replace(path)
            output = {"recorded": len(updated["sent_jobs"]) - len(history["sent_jobs"])}
    json.dump(output, sys.stdout, ensure_ascii=False)
    sys.stdout.write("\n")


if __name__ == "__main__":
    main()
