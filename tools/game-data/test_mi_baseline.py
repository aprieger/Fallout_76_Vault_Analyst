import hashlib
import json
import tempfile
import unittest
from pathlib import Path
from mi_baseline import compare_outputs, REQUIRED_OUTPUTS, PASS_RESULTS, verify_existing


class BaselineComparisonTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.before, self.after = [Path(self.temp.name) / n for n in ('before', 'after')]
        for folder in (self.before, self.after):
            folder.mkdir()
            for name in REQUIRED_OUTPUTS:
                (folder / (name + '.json')).write_text('{}', encoding='utf-8')
        self.old = dict(status='reviewed-optimized-query', release='test', asOf='2026-12-16T00:00:00.000Z',
                        productionEligible=False, certifiedLegalOptimum=None, definitiveGrade=None,
                        installedPerformance=None, installedGrade=None, reviewedResult=None,
                        blocker='Active knowledge patch is not confirmed; no reviewed optimized grade or optimum')
        self.new = {**self.old, 'asOf': '2026-12-16T01:00:00.000Z'}

    def write(self, folder, value):
        (folder / 'reviewed-abstention.json').write_text(json.dumps(value), encoding='utf-8')

    def digests(self, folder):
        return {p.stem: hashlib.sha256(p.read_bytes()).hexdigest() for p in folder.glob('*.json') if p.stem != 'baseline'}

    def compare(self):
        self.write(self.before, self.old)
        self.write(self.after, self.new)
        return compare_outputs(self.before, self.after, self.digests(self.before), self.digests(self.after))

    def test_only_timestamp(self):
        self.assertEqual(self.compare()['reviewed-abstention'], 'identical-except-asOf')

    def test_semantic_change(self):
        self.new['release'] = 'different'
        self.assertNotIn(self.compare()['reviewed-abstention'], PASS_RESULTS)

    def test_grade_promotion_even_if_identical(self):
        self.old['definitiveGrade'] = self.new['definitiveGrade'] = 'S'
        self.assertNotIn(self.compare()['reviewed-abstention'], PASS_RESULTS)

    def test_invalid_timestamp(self):
        self.new['asOf'] = '2026-99-16T01:00:00.000Z'
        self.assertNotIn(self.compare()['reviewed-abstention'], PASS_RESULTS)

    def test_changed_other_file(self):
        (self.after / 'catalog.json').write_text('{"new":1}', encoding='utf-8')
        self.assertNotIn(self.compare()['catalog'], PASS_RESULTS)

    def test_missing_output(self):
        (self.after / 'catalog.json').unlink()
        self.assertNotIn(self.compare()['catalog'], PASS_RESULTS)

    def test_capture_hash_tamper(self):
        self.compare()
        prior, current = self.digests(self.before), self.digests(self.after)
        (self.after / 'catalog.json').write_text('{"changed":true}', encoding='utf-8')
        self.assertNotIn(compare_outputs(self.before, self.after, prior, current)['catalog'], PASS_RESULTS)

    def test_existing_reports(self):
        self.compare()
        for folder in (self.before, self.after):
            (folder / 'baseline.json').write_text(json.dumps(dict(jsonOutputSha256=self.digests(folder), requiredCommandsPassed=True, productionEligible=False)), encoding='utf-8')
        result = verify_existing(self.before, self.after)
        self.assertTrue(result['comparisonPassed'])
        self.assertTrue(result['requiredCommandsPassed'])
        self.assertFalse(result['inventoryComparisonIncluded'])
