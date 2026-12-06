from copy import deepcopy
from decimal import Decimal
from fractions import Fraction
from pathlib import Path
import sys
import io
import json
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src" / "digest"))
from job_digest import (combined_professional_months, compatibility, eligible,
                        local_time, prepare, record_delivery, select_jobs)
import job_digest


def item(score, **kwargs):
    return {"requirement": "Angular", "score": score, "evidence": ["EXP001"],
            "justification": "Experiência profissional informada", **kwargs}


def job(**kwargs):
    return {"company_id": "cwi", "job_id": "42", "url": "https://cwi.com.br/vagas/42",
            "title": "Developer <Angular>", "details_read": True, "level": "senior",
            "modality": "remote", "remote_from_brazil": True, "location": "Brasil",
            "published_at": None, "groups": {"mandatory": [item(0.75)]}, **kwargs}


COMPANIES = [{"id": "cwi", "name": "CWI", "region_group": "Brasileiras"}]
EMPTY = {"sent_jobs": []}
START = "2026-12-03T08:00:00-03:00"


class DigestTests(unittest.TestCase):
    def test_all_five_scores(self):
        self.assertEqual(compatibility({"mandatory": [item(s) for s in [0, .25, .5, .75, 1]]}), 50)

    def test_weighted_groups(self):
        groups = {"mandatory": [item(1), item(.75), item(.75), item(.75), item(.75)],
                  "desirable": [item(.5)], "responsibilities": [item(.75)]}
        self.assertEqual(compatibility(groups), Decimal("74.75"))

    def test_missing_group_redistributes(self):
        self.assertEqual(compatibility({"mandatory": [item(.75)]}), 75)

    def test_no_items_is_not_scored(self):
        self.assertIsNone(compatibility({}))
        self.assertFalse(eligible(job(groups={}), local_time(START)))

    def test_exact_cutoff(self):
        self.assertTrue(eligible(job(groups={"mandatory": [item(1), item(1), item(1), item(0), item(0)]}), local_time(START)))
        self.assertFalse(eligible(job(groups={"mandatory": [item(.5)]}), local_time(START)))

    def test_no_rounding_before_cutoff(self):
        scores = [1] * 239 + [0] * 161  # 59.75%
        self.assertFalse(eligible(job(groups={"mandatory": [item(s) for s in scores]}), local_time(START)))

    def test_incompatibility_does_not_veto(self):
        groups = {"mandatory": [item(1), item(1), item(0, incompatible=True)]}
        self.assertTrue(eligible(job(groups=groups), local_time(START)))

    def test_internship_counts_as_professional(self):
        self.assertEqual(combined_professional_months("2 anos", "1 ano e 6 meses"), 42)
        self.assertEqual(combined_professional_months("", "2 anos"), 24)

    def test_unknown_duration_is_not_invented(self):
        self.assertIsNone(combined_professional_months("não sei estimar", "1 ano"))

    def test_publication_window_and_no_date(self):
        for date in [None, "2026-11-19", "2026-12-03", "2026-11-19T08:00:00-03:00"]:
            self.assertTrue(eligible(job(published_at=date), local_time(START)))
        for date in ["2026-11-18", "2026-11-19T07:59:59-03:00", "2026-12-04"]:
            self.assertFalse(eligible(job(published_at=date), local_time(START)))

    def test_location(self):
        for changes, expected in [({"remote_from_brazil": True}, True),
                                  ({"remote_from_brazil": None}, True),
                                  ({"remote_from_brazil": False}, False),
                                  ({"modality": "onsite"}, False),
                                  ({"modality": "hybrid"}, False),
                                  ({"modality": "hybrid", "in_porto_alegre_metro": True}, True),
                                  ({"modality": "hybrid", "in_porto_alegre_metro": False}, False)]:
            self.assertEqual(eligible(job(**changes), local_time(START)), expected)

    def test_level_and_details_required(self):
        self.assertFalse(eligible(job(level="junior"), local_time(START)))
        self.assertFalse(eligible(job(level="other", modality="unknown"), local_time(START)))
        self.assertFalse(eligible(job(details_read=False), local_time(START)))
        self.assertTrue(eligible(job(level="pleno"), local_time(START)))

    def test_missing_fields_in_prepared_email(self):
        for level in ("senior", "unknown"):
            for modality in ("remote", "unknown"):
                with self.subTest(level=level, modality=modality):
                    vacancy = job(level=level, modality=modality, remote_from_brazil=None)
                    run = {"started_at": START, "jobs": [vacancy], "coverage": {"cwi": {"status": "complete"}}}
                    delivery = prepare(run, EMPTY, COMPANIES)
                    self.assertEqual(len(delivery["jobs"]), 1)
                    html = delivery["html"]
                    self.assertEqual("⚠️ Nível não informado" in html, level == "unknown")
                    self.assertEqual("⚠️ Modalidade não informada" in html, modality == "unknown")
                    self.assertEqual("Remota" in html, modality == "remote")
                    self.assertIn("Data não informada", html)

    def test_deduplication_with_id_and_url(self):
        run = {"started_at": START, "jobs": [job(), job()]}
        self.assertEqual(len(select_jobs(run, EMPTY, COMPANIES)), 1)
        history = {"sent_jobs": [job()]}
        self.assertEqual(select_jobs(run, history, COMPANIES), [])
        run["jobs"] = [job(job_id=None), job(job_id=None)]
        self.assertEqual(len(select_jobs(run, EMPTY, COMPANIES)), 1)

    def test_only_registered_companies(self):
        with self.assertRaises(ValueError):
            select_jobs({"started_at": START, "jobs": [job(company_id="other")]}, EMPTY, COMPANIES)

    def test_html_and_failure_notice(self):
        run = {"started_at": START, "jobs": [job()],
               "coverage": {"cwi": {"status": "failed", "reason": "Falha <rede>"}}}
        original = deepcopy(EMPTY)
        delivery = prepare(run, EMPTY, COMPANIES)
        self.assertEqual(delivery["subject"], "Jornal de Vagas - 03/12/2026 - 1 vagas encontradas")
        self.assertEqual(delivery["to"], "lucassiyahoo.com.br@gmail.com")
        for text in ["Consulta incompleta", "Não foi possível concluir a consulta.", "Developer &lt;Angular&gt;", "Data não informada", "75,00%"]:
            self.assertIn(text, delivery["html"])
        self.assertEqual(EMPTY, original)

    def test_regional_tables_and_stable_level_order(self):
        companies = [
            {"id": cid, "name": name, "region_group": group} for cid, name, group in [
                ("br", "Brasil", "Brasileiras"), ("eu", "Europa", "Europeias"),
                ("ec", "Consultoria", "Consultorias Europeias"),
                ("z", "Zeta", "Americanas Grande Porte"), ("a", "Alfa", "Consultorias Americanas")]
        ]
        entries = [("br", "senior", "BR"), ("z", "senior", "Z1"), ("a", "unknown", "A4"),
                   ("a", "pleno", "A3"), ("a", "senior", "A2"), ("eu", "pleno", "EU"),
                   ("a", "senior", "A1"), ("ec", "senior", "EC")]
        html = job_digest.render_tables([job(company_id=c, level=l, title=t, modality="unknown")
                                         for c, l, t in entries], companies)
        ordered = ["América do Norte: 5 vagas", ">A2<", ">A1<", ">A3<", ">A4<", ">Z1<",
                   "EMEA: 2 vagas", ">EC<", ">EU<", "Brasileiras: 1 vaga", ">BR<"]
        self.assertEqual(sorted(ordered, key=html.index), ordered)
        columns = ["Empresa", "Vaga", "Nível", "Modalidade", "Publicação", "Compatibilidade"]
        self.assertEqual([html.index(f">{c}</th>") for c in columns],
                         sorted(html.index(f">{c}</th>") for c in columns))
        for label in ["Sênior", "Pleno", "⚠️ Nível não informado"]:
            self.assertIn(f">{label}</td>", html)
        self.assertIn(">⚠️ Modalidade não informada</span>", html)
        self.assertNotIn("Análise", html)

    def test_publication_link_and_timestamp(self):
        for date in ["2026-12-03", "2026-12-04T01:00:00Z"]:
            html = job_digest.publication_html(job(published_at=date, publication_url="https://example.org/?a=1&b=2"))
            self.assertIn('href="https://example.org/?a=1&amp;b=2">03/12/2026</a>', html)
        with self.assertRaises(ValueError):
            job_digest.job_row("Empresa", job(url="javascript:void(0)"))

    def test_score_colors_at_boundaries(self):
        for value, band in [("60.00", "low"), ("74.99", "low"), ("75.00", "medium"),
                            ("84.99", "medium"), ("85.00", "high"), ("100.00", "high")]:
            html = job_digest.score_html(Fraction(value))
            self.assertIn(job_digest.STYLING[f"score_{band}"], html)
            self.assertIn(f'>{value.replace(".", ",")}%</strong>', html)

    def test_failure_reasons_after_results_or_empty_message(self):
        coverage = {"cwi": {"status": "failed", "reason": "pdf: HTTP 403; pdf: page.waitForFunction: Timeout 15000ms exceeded; search: pagination_limit: limite de 500 páginas atingido"}}
        for jobs, before in [([], "Nenhuma vaga nova"), ([job()], "75,00%")]:
            html = prepare({"started_at": START, "jobs": jobs, "coverage": coverage}, EMPTY,
                           [{**COMPANIES[0], "name": "CWI & Co"}])["html"]
            self.assertLess(html.index(before), html.index("Consulta incompleta"))
            self.assertIn("<em>CWI &amp; Co:</em>", html)
            for message in ["403 - Forbidden.", "Timeout de 15 segundos excedido durante a consulta.",
                            "Limite de 500 páginas atingido."]:
                self.assertIn(f">{message}</div>", html)
            self.assertNotIn("waitForFunction", html)
            self.assertNotIn("América do Norte", html)

    def test_zero_jobs_email(self):
        delivery = prepare({"started_at": START, "jobs": [], "coverage": {"cwi": {"status": "complete"}}}, EMPTY, COMPANIES)
        self.assertTrue(delivery["subject"].endswith("0 vagas encontradas"))
        self.assertIn("Nenhuma vaga nova", delivery["html"])
        self.assertNotIn("Consulta incompleta", delivery["html"])

    def test_coverage_is_explicit(self):
        with self.assertRaises(ValueError):
            prepare({"started_at": START, "jobs": [], "coverage": {}}, EMPTY, COMPANIES)

    def test_history_requires_gmail_confirmation(self):
        delivery = {"to": "lucassiyahoo.com.br@gmail.com", "jobs": [job()]}
        with self.assertRaises(ValueError):
            record_delivery(EMPTY, delivery, "", START)
        updated = record_delivery(EMPTY, delivery, "gmail-123", START)
        self.assertEqual(updated["sent_jobs"][0]["message_id"], "gmail-123")
        self.assertEqual(EMPTY["sent_jobs"], [])
        self.assertEqual(len(record_delivery(updated, delivery, "gmail-124", START)["sent_jobs"]), 1)

    def test_cli_writes_and_reloads_history(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "agent/data/history.json"
            path.parent.mkdir(parents=True)
            path.write_text(json.dumps(EMPTY))
            delivery = {"to": "lucassiyahoo.com.br@gmail.com", "jobs": [job()]}
            payload = {"delivery": delivery, "gmail_message_id": "gmail-123", "sent_at": START}
            with patch.object(job_digest, "ROOT", Path(directory)), \
                 patch.object(sys, "argv", ["job_digest.py", "record"]), \
                 patch.object(sys, "stdin", io.StringIO(json.dumps(payload))), \
                 patch.object(sys, "stdout", io.StringIO()) as output:
                job_digest.main()
                self.assertEqual(json.loads(output.getvalue()), {"recorded": 1})
            history = json.loads(path.read_text())
            self.assertEqual(history["sent_jobs"][0]["message_id"], "gmail-123")
            self.assertEqual(select_jobs({"started_at": START, "jobs": [job()]}, history, COMPANIES), [])
            self.assertFalse(path.with_suffix(".json.tmp").exists())

    def test_old_gmail_records_remain_deduplicated_with_new_provider(self):
        old_job = {**job(), 'gmail_message_id': 'gmail-old', 'sent_at': START}
        history = {'sent_jobs': [old_job]}
        updated = record_delivery(history, {'to': job_digest.RECIPIENT, 'jobs': [job(), job(job_id='43')]}, 'resend-123', START)
        self.assertEqual(updated['sent_jobs'][0], old_job)
        self.assertEqual(updated['sent_jobs'][1]['message_id'], 'resend-123')
        self.assertEqual(len(updated['sent_jobs']), 2)


if __name__ == "__main__":
    unittest.main()
