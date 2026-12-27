import assert from 'node:assert/strict';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_CURRENCY,
  DEFAULT_TIMEZONE,
  I18N_DICT,
  formatDhakaDateLocale,
  formatMoneyLocale,
  getDictText,
} from '../i18n';
import {
  CorruptedDataError,
  VersionConflictError,
  assertRecordVersion,
  bumpRecordVersion,
  readJsonTable,
  recoverWalNow,
  writeAtomicMulti,
} from '../../server/jsonDb';

const SERVER_DATA_DIR = path.resolve(process.cwd(), 'server-data');

async function runPart2VerificationTests() {
  let passed = 0;
  const check = async (name: string, fn: () => void | Promise<void>) => {
    await fn();
    passed += 1;
    console.log(`PASS • ${name}`);
  };

  await check('Bilingual dictionary (I18N_DICT) has complete bn/en pairs and BDT/Asia/Dhaka defaults', () => {
    assert.equal(DEFAULT_CURRENCY, 'BDT');
    assert.equal(DEFAULT_TIMEZONE, 'Asia/Dhaka');

    const sections = Object.keys(I18N_DICT) as Array<keyof typeof I18N_DICT>;
    assert.ok(sections.includes('nav'));
    assert.ok(sections.includes('headings'));
    assert.ok(sections.includes('actions'));
    assert.ok(sections.includes('forms'));
    assert.ok(sections.includes('placeholders'));
    assert.ok(sections.includes('tables'));
    assert.ok(sections.includes('statuses'));
    assert.ok(sections.includes('notifications'));
    assert.ok(sections.includes('invoices'));
    assert.ok(sections.includes('reports'));

    let entryCount = 0;
    for (const section of sections) {
      const group = I18N_DICT[section] as Record<string, { bn: string; en: string }>;
      for (const [key, val] of Object.entries(group)) {
        assert.ok(val.bn.trim().length > 0, `Missing bn label: ${section}.${key}`);
        assert.ok(val.en.trim().length > 0, `Missing en label: ${section}.${key}`);
        entryCount += 1;
      }
    }
    assert.ok(entryCount >= 80, `Expected >=80 dictionary entries, got ${entryCount}`);

    assert.equal(getDictText('nav', 'home', 'bn'), 'হোম');
    assert.equal(getDictText('nav', 'home', 'en'), 'Home');
    assert.equal(getDictText('invoices', 'grandTotal', 'en'), 'Grand Total');
    assert.equal(getDictText('reports', 'netProfit', 'bn'), 'নিট মুনাফা');
    assert.equal(formatMoneyLocale(1250, 'en'), '৳1,250');
    assert.equal(formatMoneyLocale(1250, 'bn'), '৳১,২৫০');

    // Verify Asia/Dhaka (+06:00) date rollover formatting
    const utcLateEvening = '2026-12-26T20:30:00.000Z'; // 2026-12-27 02:30 Asia/Dhaka
    const dhakaEn = formatDhakaDateLocale(utcLateEvening, 'en');
    assert.ok(dhakaEn.includes('27'), `Expected Asia/Dhaka date 27, got: ${dhakaEn}`);
  });

  await check('Corrupted JSON file throws CorruptedDataError and is NOT overwritten with seed data', async () => {
    if (!existsSync(SERVER_DATA_DIR)) await mkdir(SERVER_DATA_DIR, { recursive: true });
    const tempFile = '__part2_corrupt_test.json';
    const fullPath = path.join(SERVER_DATA_DIR, tempFile);
    const corruptContent = '{ "broken": [1, 2, ';

    await writeFile(fullPath, corruptContent, 'utf8');
    try {
      let caught: unknown = null;
      try {
        await readJsonTable(tempFile, () => [{ id: 'SEED_MUST_NOT_OVERWRITE' }]);
      } catch (err) {
        caught = err;
      }
      assert.ok(caught instanceof CorruptedDataError, 'Expected CorruptedDataError to be thrown');
      const afterRead = await readFile(fullPath, 'utf8');
      assert.equal(afterRead, corruptContent, 'Corrupt file contents must remain untouched');
    } finally {
      await unlink(fullPath).catch(() => undefined);
    }
  });

  await check('Corrupted .wal.json fails closed with CorruptedDataError without dropping WAL', async () => {
    if (!existsSync(SERVER_DATA_DIR)) await mkdir(SERVER_DATA_DIR, { recursive: true });
    const walPath = path.join(SERVER_DATA_DIR, '.wal.json');
    const hadExistingWal = existsSync(walPath);
    const existingWal = hadExistingWal ? await readFile(walPath, 'utf8') : null;
    const corruptWal = '{"tx_id":"broken",';

    await writeFile(walPath, corruptWal, 'utf8');
    try {
      let caught: unknown = null;
      try {
        await recoverWalNow();
      } catch (err) {
        caught = err;
      }
      assert.ok(caught instanceof CorruptedDataError, 'Expected CorruptedDataError on corrupt WAL');
      const afterCheck = await readFile(walPath, 'utf8');
      assert.equal(afterCheck, corruptWal, 'Corrupt WAL file must remain untouched for manual recovery');
    } finally {
      if (hadExistingWal && existingWal !== null) {
        await writeFile(walPath, existingWal, 'utf8');
      } else {
        await unlink(walPath).catch(() => undefined);
      }
      // Reset cached WAL recovery state cleanly
      await recoverWalNow().catch(() => undefined);
    }
  });

  await check('Optimistic version guard detects conflicts and bumps _version cleanly', () => {
    assert.doesNotThrow(() => assertRecordVersion('order:O-1', 2, undefined));
    assert.doesNotThrow(() => assertRecordVersion('order:O-1', undefined, 1));
    assert.doesNotThrow(() => assertRecordVersion('order:O-1', 3, 3));

    assert.throws(
      () => assertRecordVersion('order:O-1', 4, 3),
      (err: unknown) => err instanceof VersionConflictError && err.actualVersion === 4 && err.expectedVersion === 3,
    );

    const v1 = bumpRecordVersion({ id: 'O-1' } as { id: string; _version?: number });
    assert.equal(v1._version, 2);
    const v2 = bumpRecordVersion(v1);
    assert.equal(v2._version, 3);
  });

  await check('writeAtomicMulti commits validated JSON across multiple files and clears .wal.json', async () => {
    const fileA = '__part2_atomic_a.json';
    const fileB = '__part2_atomic_b.json';
    const pathA = path.join(SERVER_DATA_DIR, fileA);
    const pathB = path.join(SERVER_DATA_DIR, fileB);
    const walPath = path.join(SERVER_DATA_DIR, '.wal.json');

    try {
      await writeAtomicMulti('tx-part2-verify', [
        { filename: fileA, data: { ok: true, count: 10, _version: 1 } },
        { filename: fileB, data: [{ id: 'X1', label: 'বসুন্ধরা' }] },
      ]);
      assert.equal(existsSync(walPath), false, 'WAL journal should be removed after atomic commit');

      const a = await readJsonTable<{ ok: boolean; count: number; _version: number }>(fileA, () => ({
        ok: false,
        count: 0,
        _version: 0,
      }));
      const b = await readJsonTable<Array<{ id: string; label: string }>>(fileB, () => []);
      assert.deepEqual(a, { ok: true, count: 10, _version: 1 });
      assert.deepEqual(b, [{ id: 'X1', label: 'বসুন্ধরা' }]);
    } finally {
      await unlink(pathA).catch(() => undefined);
      await unlink(pathB).catch(() => undefined);
    }
  });

  console.log(`\nALL ${passed} PART 2 VERIFICATION TESTS PASSED.`);
}

runPart2VerificationTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
