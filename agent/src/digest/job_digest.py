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
    if not job["details_read"] or job["level"] not in {"pleno", "senior"}:
        return False

    modality = job["modality"]

    location_ok = ((modality == "remote" and job.get("remote_from_brazil") is True)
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


def e(value):
    return escape(str(value), quote=True)


def safe_url(url):
    parsed = urlsplit(url)

    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        raise ValueError("Link de vaga deve ser HTTP(S)")

    return e(url)


def render_tables(jobs, companies):
    cell = 'style="padding:10px;border:1px solid #e2e8f0;text-align:left;vertical-align:top;font-size:13px;line-height:1.5;"'

    tables = []

    for region in dict.fromkeys(c["region_group"] for c in companies):
        region_companies = [c for c in companies if c["region_group"] == region]

        rows = []

        for company in region_companies:
            for job in jobs:
                if job["company_id"] != company["id"]:
                    continue

                raw = compatibility(job["groups"])

                score = (Decimal(raw.numerator) / Decimal(raw.denominator)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

                analysis = []

                for group in WEIGHTS:
                    for item in job["groups"].get(group, []):
                        evidence = "; ".join(item["evidence"])

                        flag = " — Incompatibilidade" if item.get("incompatible") else ""

                        analysis.append(f'<li>{e(item["requirement"])}: {e(item["score"])}{flag}. '
                                        f'{e(item["justification"])} Evidência: {e(evidence) or "sem evidência"}.</li>')

                publication = e(job["published_at"]) if job.get("published_at") else "Data não informada"

                if job.get("published_at") and job.get("publication_url"):
                    publication = f'<a href="{safe_url(job["publication_url"])}">{publication}</a>'

                mode = "Remota" if job["modality"] == "remote" else "Híbrida"

                values = [e(company["name"]),
                          f'<a href="{safe_url(job["url"])}">{e(job["title"])}</a><br>{e(job["level"])} — {mode}<br>{e(job["location"])}',
                          f"{score}%", publication, '<ul style="padding-left:18px;margin:0;">' + ''.join(analysis) + '</ul>']

                rows.append('<tr>' + ''.join(f'<td {cell}>{value}</td>' for value in values) + '</tr>')
        if rows:
            headers = ''.join(f'<th {cell}>{label}</th>' for label in ("Empresa", "Vaga", "Compatibilidade", "Publicação", "Análise"))

            tables.append(f'<h3>{e(region)}</h3><table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;"><thead><tr>{headers}</tr></thead><tbody>{"".join(rows)}</tbody></table>')

    return '\n'.join(tables)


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
    failures = [(companies_by_id[cid]["name"], entry["reason"]) for cid, entry in coverage.items() if entry["status"] == "failed"]
    notice = ""
    if failures:
        reasons = '; '.join(f"{name}: {reason}" for name, reason in failures)
        notice = f'<p style="padding:12px;background:#fff7ed;color:#9a3412;"><strong>Consulta incompleta: {len(failures)} de {len(companies)} empresas com falha.</strong><br>{e(reasons)}</p>'
    introduction = f'<p>{len(jobs)} vagas novas atendem aos critérios.</p>' if jobs else '<p>Nenhuma vaga nova para incluir neste envio.</p>'
    template = Template((ROOT / "agent/email/template/job-digest.html").read_text(encoding="utf-8"))
    html = template.substitute(title=e(f"Jornal de Vagas — {date}"), notice=notice,
                               heading="Vagas encontradas", introduction=introduction,
                               tables=render_tables(jobs, companies))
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
