import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  MOBILE_BANKING_QR_CONFIG,
  MOBILE_BANKING_QR_LIST,
  generateDemoQrTxRef,
  isMobileBankingQrProvider,
} from '../../../config/mobileBankingQr';
import {
  buildPaymentPayloadFingerprint,
  getPaymentAdapter,
  getResolvedPaymentMode,
} from '../../../server/paymentProviders';

function run(name: string, fn: () => void | Promise<void>): Promise<void> {
  return Promise.resolve(fn()).then(() => {
    console.log(`PASS: ${name}`);
  });
}

const ROOT = process.cwd();

async function main() {
  await run('All 4 mobile banking QR configs and lossless PNG assets exist', () => {
    assert.deepEqual(
      MOBILE_BANKING_QR_LIST.map((item) => item.id).sort(),
      ['bkash', 'nagad', 'rocket', 'upay'],
    );
    for (const cfg of MOBILE_BANKING_QR_LIST) {
      assert.equal(isMobileBankingQrProvider(cfg.id), true);
      assert.equal(cfg.merchantDisplayName, null, `${cfg.id} must not invent merchant name`);
      assert.equal(cfg.mode, 'demo_qr');
      assert.equal(cfg.enabled, true);
      const absPath = path.join(ROOT, 'public', cfg.qrImagePath.replace(/^\//, ''));
      assert.equal(fs.existsSync(absPath), true, `Missing QR asset: ${absPath}`);
      const buf = fs.readFileSync(absPath);
      // PNG magic header
      assert.equal(buf.subarray(0, 4).toString('hex'), '89504e47', `${cfg.id} QR must be PNG`);
      assert.ok(buf.length > 1000 && buf.length < 30000, `${cfg.id} QR PNG size out of range: ${buf.length}`);
      const ref = generateDemoQrTxRef(cfg.id);
      assert.ok(ref.startsWith(`${MOBILE_BANKING_QR_CONFIG[cfg.id].refPrefix}-`), `Invalid demo ref: ${ref}`);
    }
    assert.equal(isMobileBankingQrProvider('sslcommerz'), false);
    assert.equal(isMobileBankingQrProvider('bank_transfer'), false);
    assert.equal(isMobileBankingQrProvider('cash'), false);
  });

  await run('Brand logo is a genuine optimized vector SVG with zero embedded raster data', () => {
    const svgPath = path.join(ROOT, 'public/assets/brand/logo.svg');
    assert.equal(fs.existsSync(svgPath), true, 'Missing public/assets/brand/logo.svg');
    const stat = fs.statSync(svgPath);
    assert.ok(stat.size < 15000, `SVG logo should be compact, got ${stat.size}B`);
    const svg = fs.readFileSync(svgPath, 'utf8');
    assert.match(svg, /<svg[^>]+viewBox=/i);
    assert.doesNotMatch(svg, /<image\b/i, 'SVG must not embed raster <image>');
    assert.doesNotMatch(svg, /data:image/i, 'SVG must not embed data URI image');
    assert.doesNotMatch(svg, /base64/i, 'SVG must not contain base64');
    assert.equal(
      fs.existsSync(path.join(ROOT, 'public/assets/brand-logo.webp')),
      false,
      'Obsolete public/assets/brand-logo.webp should be removed',
    );
  });

  await run('Approved hero banner is preserved and unused aistudio files are removed', () => {
    const aiDir = path.join(ROOT, 'public/assets/aistudio');
    const files = fs.readdirSync(aiDir).sort();
    assert.deepEqual(files, [
      '______-____989d9f1c.png',
      '________fa32c63b.png',
      'image_2e2ac560.png',
    ]);
  });

  await run('No leftover references to obsolete brand-logo.webp in src/ or public/sw.js', () => {
    const targets = ['src/components/shell/BrandLogo.tsx', 'src/lib/seo.ts', 'public/sw.js'];
    for (const rel of targets) {
      const content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      assert.doesNotMatch(content, /brand-logo\.webp/, `Obsolete reference in ${rel}`);
    }
    const sw = fs.readFileSync(path.join(ROOT, 'public/sw.js'), 'utf8');
    assert.match(sw, /BT_SW_VERSION\s*=\s*'1\.1\.0'/);
    assert.match(sw, /'\/assets\/brand\/logo\.svg'/);
  });

  await run('Payment adapter records sanitized submitted_tx_ref in simulation mode', async () => {
    assert.equal(getResolvedPaymentMode(), 'simulation');
    const adapter = getPaymentAdapter('bkash');
    const fp = buildPaymentPayloadFingerprint({
      readymade_items: [{ variant_id: 'phase12-test-var', qty: 1 }],
      delivery_method: 'showroom_pickup',
    });
    const created = await adapter.createPaymentIntent({
      provider: 'bkash',
      amount_bdt: 1850,
      customer_ref: 'phase12-synthetic-test',
      idempotency_key: `phase12-qr-test-${Date.now()}`,
      payload_fingerprint: fp,
      submitted_tx_ref: 'DEMO-BKSH-20261230',
    });
    assert.equal(created.submitted_tx_ref, 'DEMO-BKSH-20261230');
    assert.equal(created.payment_mode, 'simulation');
    const initiated = await adapter.initiatePayment(created.payment_id);
    assert.equal(initiated.status, 'PROCESSING');
    const verified = await adapter.verifyPayment(
      created.payment_id,
      'success',
      'DEMO-BKSH-20261230',
    );
    assert.equal(verified.status, 'SIMULATED_SUCCESS');
    assert.equal(verified.submitted_tx_ref, 'DEMO-BKSH-20261230');
  });

  console.log('All Phase 12 QR & asset integrity tests passed.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
