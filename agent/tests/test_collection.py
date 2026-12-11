import io
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'src' / 'digest'))
import job_digest


class CollectionTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()
        (self.root / 'agent/data').mkdir(parents=True)
        self.patch = patch.object(job_digest, 'ROOT', self.root)
        self.patch.start()
        self.addCleanup(self.patch.stop)
        self.run_id = '2026-12-04_example'
        directory = self.root / 'collector/pdfs' / 'CWI' / self.run_id
        directory.mkdir(parents=True)
        self.pdf = directory / 'job.pdf'
        self.pdf.write_bytes(b'%PDF-example')
        self.metadata = directory / 'job.json'
        self.metadata.write_text('{"description":"unchanged"}')
        self.old_pdf = directory.parent / 'old.pdf'
        self.old_pdf.write_bytes(b'%PDF-old')
        self.report_path = self.root / 'report.json'
        self.report = {'runId': self.run_id, 'startedAt': '2026-12-04T08:00:00-03:00',
                       'finishedAt': '2026-12-04T09:00:00-03:00', 'companies': [
            {'companyId': 'cwi', 'status': 'incomplete', 'errors': [{'stage': 'pdf', 'message': 'HTTP 403'}], 'jobs': [
                {'id': '1', 'title': 'Developer', 'url': 'https://example.org/1', 'document': {
                    'status': 'completed', 'pdfPath': str(self.pdf), 'metadataPath': str(self.metadata)}},
                {'id': '2', 'title': 'Developer', 'url': 'https://example.org/2', 'document': {'status': 'incomplete'}}]}]}
        self.report_path.write_text(json.dumps(self.report))
        (self.root / 'collector/empresas.json').write_text(json.dumps([{'id': 'cwi'}, {'id': 'insi'}]))
        self.history = {'sent_jobs': [], 'confirmed_runs': {self.run_id: {
            'gmail_message_id': 'gmail-123', 'collection_report': str(self.report_path)}}}

    def test_collection_keeps_partial_documents_and_marks_missing_companies(self):
        result = job_digest.collection(self.report_path)
        self.assertEqual(len(result['documents']), 1)
        self.assertEqual(result['coverage']['cwi']['status'], 'failed')
        self.assertEqual(result['coverage']['insi']['status'], 'failed')
        self.assertEqual(result['collection_report'], str(self.report_path))

    def test_collection_requires_finished_report(self):
        del self.report['finishedAt']
        self.report_path.write_text(json.dumps(self.report))
        with self.assertRaises(ValueError): job_digest.collection(self.report_path)

    def test_cleanup_only_current_pdfs_and_preserves_every_json(self):
        resume = self.root / 'agent/docs/Resumes/Lucas Moura da Silva - Software Engineer.pdf'
        resume.parent.mkdir(parents=True)
        resume.write_bytes(b'%PDF-resume')
        before = {p: p.read_bytes() for p in [self.metadata, self.report_path, resume]}
        result = job_digest.cleanup_pdfs(self.report_path, self.history, 'gmail-123')
        self.assertEqual(result['deleted_pdfs'], 1)
        self.assertFalse(self.pdf.exists())
        self.assertTrue(self.old_pdf.exists())
        for p, content in before.items(): self.assertEqual(p.read_bytes(), content)
        self.assertEqual(job_digest.cleanup_pdfs(self.report_path, self.history, 'gmail-123')['deleted_pdfs'], 0)

    def test_cleanup_requires_gmail_id_recorded_for_same_run(self):
        for history, message in [({'sent_jobs': []}, 'gmail-123'), (self.history, ''), (self.history, 'other')]:
            with self.assertRaises(ValueError): job_digest.cleanup_pdfs(self.report_path, history, message)
            self.assertTrue(self.pdf.exists())

    def test_cleanup_refuses_pdf_from_other_run_before_any_deletion(self):
        self.report['companies'][0]['jobs'][0]['document']['pdfPath'] = str(self.old_pdf)
        self.report_path.write_text(json.dumps(self.report))
        with self.assertRaises(ValueError): job_digest.cleanup_pdfs(self.report_path, self.history, 'gmail-123')
        self.assertTrue(self.old_pdf.exists())
        self.assertTrue(self.pdf.exists())

    def test_record_receipt_supports_zero_job_delivery_then_cleanup(self):
        (self.root / 'agent/data/history.json').write_text('{"sent_jobs": []}')
        payload = {'delivery': {'to': job_digest.RECIPIENT, 'jobs': [], 'collection_report': str(self.report_path)},
                   'gmail_message_id': 'gmail-123', 'sent_at': '2026-12-04T09:00:00-03:00'}
        with patch.object(sys, 'argv', ['job_digest.py', 'record']), patch.object(sys, 'stdin', io.StringIO(json.dumps(payload))), patch.object(sys, 'stdout', io.StringIO()):
            job_digest.main()
        history = json.loads((self.root / 'agent/data/history.json').read_text())
        self.assertEqual(history['confirmed_runs'][self.run_id]['message_id'], 'gmail-123')
        self.assertEqual(history['sent_jobs'], [])
        self.assertEqual(job_digest.cleanup_pdfs(self.report_path, history, 'gmail-123')['deleted_pdfs'], 1)

    def test_new_provider_receipt_supports_record_and_cleanup(self):
        (self.root / 'agent/data/history.json').write_text('{"sent_jobs": []}')
        payload = {'delivery': {'to': job_digest.RECIPIENT, 'jobs': [], 'collection_report': str(self.report_path)},
                   'message_id': 'resend-123', 'sent_at': '2026-12-04T09:00:00-03:00'}
        with patch.object(sys, 'argv', ['job_digest.py', 'record']), patch.object(sys, 'stdin', io.StringIO(json.dumps(payload))), patch.object(sys, 'stdout', io.StringIO()):
            job_digest.main()
        history = json.loads((self.root / 'agent/data/history.json').read_text())
        self.assertEqual(history['confirmed_runs'][self.run_id]['message_id'], 'resend-123')
        self.assertNotIn('gmail_message_id', history['confirmed_runs'][self.run_id])
        self.assertEqual(job_digest.cleanup_pdfs(self.report_path, history, 'resend-123')['deleted_pdfs'], 1)

if __name__ == '__main__': unittest.main()
