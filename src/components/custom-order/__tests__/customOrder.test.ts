import assert from 'node:assert/strict';
import { MockTailorAdapter } from '../../../adapters/mock/MockTailorAdapter';
import {
  APPROVED_CUSTOM_ORDER_MODES,
  MAX_PHOTO_BYTES,
  computeCustomOrderTotals,
  convertMeasurementInputs,
  formatDimensionRangeBn,
  isOrderFabricSelectable,
  validateMeasurementInputs,
  validateReferencePhoto,
} from '../customOrderHelpers';

async function runCustomOrderTests() {
  let passed = 0;
  const check = async (name: string, fn: () => Promise<void> | void) => {
    await fn();
    passed += 1;
    console.log(`PASS • ${name}`);
  };

  const mock = new MockTailorAdapter();
  await mock.resetDemoData();

  await check('অনুমোদিত মাপের পদ্ধতি: L05 (বাসায় গিয়ে মাপ) সম্পূর্ণ বাদ, কেবল ২টি পথ', () => {
    const groups = new Set(APPROVED_CUSTOM_ORDER_MODES.map((m) => m.policyGroupBn));
    assert.deepEqual(Array.from(groups).sort(), ['অনলাইনে নিজে', 'দোকানে এসে'].sort());
    const combined = APPROVED_CUSTOM_ORDER_MODES.map((m) => `${m.titleBn} ${m.descBn}`).join(' ');
    assert.equal(combined.includes('বাসায়'), false);
    assert.deepEqual(
      APPROVED_CUSTOM_ORDER_MODES.map((m) => m.mode),
      ['previous', 'new', 'shop'],
    );
  });

  await check('কাপড় নির্বাচনযোগ্যতা: প্রকাশিত ও স্টক > ০ হলেই নির্বাচনযোগ্য', async () => {
    const fabrics = await mock.listFabrics();
    assert.ok(fabrics.length > 0);
    const f1 = fabrics[0];
    assert.equal(isOrderFabricSelectable(f1), true);
    assert.equal(isOrderFabricSelectable({ ...f1, published: false }), false);
    assert.equal(isOrderFabricSelectable({ ...f1, availableYards: '0' }), false);
    assert.equal(isOrderFabricSelectable({ ...f1, availableYards: '-2' }), false);
  });

  await check('রেফারেন্স ছবি যাচাই: JPEG/PNG/WebP (সর্বোচ্চ ৫ এমবি) অনুমোদিত', () => {
    assert.equal(validateReferencePhoto({ type: 'image/jpeg', size: 1024 }).valid, true);
    assert.equal(validateReferencePhoto({ type: 'image/png', size: MAX_PHOTO_BYTES }).valid, true);
    assert.equal(validateReferencePhoto({ type: 'image/webp', size: 500 }).valid, true);
    assert.equal(validateReferencePhoto({ type: 'image/svg+xml', size: 500 }).valid, false);
    assert.equal(validateReferencePhoto({ type: 'application/pdf', size: 500 }).valid, false);
    assert.equal(validateReferencePhoto({ type: 'image/png', size: 0 }).valid, false);
    assert.equal(validateReferencePhoto({ type: 'image/jpeg', size: MAX_PHOTO_BYTES + 1 }).valid, false);
  });

  await check('কাস্টম অর্ডার হিসাব: নিজের কাপড়ে কাপড়ের মূল্য ০, দোকানের কাপড়ে গজ × দর + বাড়তি কাজ', async () => {
    const [products, fabrics] = await Promise.all([mock.listProducts(), mock.listFabrics()]);
    const panjabi = products.find((p) => p.id === 'P1');
    const options = await mock.getDesignOptions('panjabi');
    assert.ok(panjabi && fabrics[0]);
    const embroideryOpt = options.find((o) => o.group === 'embroidery' && o.feeMinor > 0);
    assert.ok(embroideryOpt);

    const customerTotals = computeCustomOrderTotals({
      product: panjabi,
      fabric: fabrics[0],
      fabricSource: 'customer',
      design: { embroidery: embroideryOpt.labelBn },
      options,
    });
    assert.equal(customerTotals.fabricMinor, 0);
    assert.equal(customerTotals.stitchingMinor, panjabi.stitchingMinor);
    assert.equal(customerTotals.extrasMinor, embroideryOpt.feeMinor);
    assert.equal(customerTotals.grandTotalMinor, panjabi.stitchingMinor + embroideryOpt.feeMinor);

    const shopTotals = computeCustomOrderTotals({
      product: panjabi,
      fabric: fabrics[0],
      fabricSource: 'shop',
      design: { embroidery: embroideryOpt.labelBn },
      options,
    });
    const expectedFabric = Math.round(
      fabrics[0].pricePerYardMinor * Number.parseFloat(panjabi.requiredFabricYards),
    );
    assert.equal(shopTotals.fabricMinor, expectedFabric);
    assert.equal(
      shopTotals.grandTotalMinor,
      panjabi.stitchingMinor + expectedFabric + embroideryOpt.feeMinor,
    );
  });

  await check('মাপের একক রূপান্তর ও সীমা প্রদর্শন (ইঞ্চি ↔ সেমি)', async () => {
    const tpl = await mock.getMeasurementTemplate('panjabi');
    const firstDim = tpl.dimensions[0];
    assert.ok(firstDim);
    const converted = convertMeasurementInputs({ [firstDim.code]: '৪০', blank: '' }, 'in', 'cm');
    assert.equal(converted.blank, '');
    const cmVal = Number.parseFloat(converted[firstDim.code]);
    assert.ok(cmVal > 100 && cmVal < 103);

    const backToIn = convertMeasurementInputs(converted, 'cm', 'in');
    const inVal = Number.parseFloat(backToIn[firstDim.code]);
    assert.ok(Math.abs(inVal - 40) < 0.2);

    assert.ok(formatDimensionRangeBn(firstDim, 'in').includes('ইঞ্চি'));
    assert.ok(formatDimensionRangeBn(firstDim, 'cm').includes('সেমি'));
  });

  await check('মাপের ভ্যালিডেশন: বাংলা/ইংরেজি সংখ্যা, আবশ্যক, শূন্য/ঋণাত্মক এবং সীমা পরীক্ষা', async () => {
    const tpl = await mock.getMeasurementTemplate('panjabi');
    const missing = validateMeasurementInputs(tpl, {}, 'in');
    assert.ok(missing.firstError);

    const validInputs: Record<string, string> = {};
    for (const d of tpl.dimensions) {
      if (d.required) {
        validInputs[d.code] = String(Math.round((d.minIn + d.maxIn) / 2));
      }
    }
    const okResult = validateMeasurementInputs(tpl, validInputs, 'in');
    assert.equal(okResult.firstError, null);
    assert.ok(Object.keys(okResult.values).length >= tpl.dimensions.filter((d) => d.required).length);

    const firstReq = tpl.dimensions.find((d) => d.required);
    assert.ok(firstReq);
    const negativeCheck = validateMeasurementInputs(
      tpl,
      { ...validInputs, [firstReq.code]: '-5' },
      'in',
    );
    assert.ok(negativeCheck.fieldErrors[firstReq.code]);

    const outOfRangeCheck = validateMeasurementInputs(
      tpl,
      { ...validInputs, [firstReq.code]: String(firstReq.maxIn + 20) },
      'in',
    );
    assert.ok(outOfRangeCheck.fieldErrors[firstReq.code]);
  });

  await check('ব্যাগে যোগ সংযোগ পরীক্ষা: কাস্টম অর্ডার ও মাপের সংস্করণ সংরক্ষণ', async () => {
    const [products, fabrics] = await Promise.all([mock.listProducts(), mock.listFabrics()]);
    const p1 = products[0];
    const f1 = fabrics[0];
    assert.ok(p1 && f1);
    await mock.addToCart({
      productId: p1.id,
      productNameBn: p1.nameBn,
      category: p1.category,
      wearerId: 'GUEST-SELF',
      wearerNameBn: 'নিজের জন্য',
      qty: 1,
      fabricSource: 'shop',
      fabricId: f1.id,
      fabricNameBn: f1.nameBn,
      fabricYardsPerPiece: p1.requiredFabricYards,
      design: { collar: 'ব্যান্ড কলার' },
      extraFeeMinor: 0,
      stitchingMinor: p1.stitchingMinor,
      fabricMinor: Math.round(f1.pricePerYardMinor * Number.parseFloat(p1.requiredFabricYards)),
      specialNote: 'পরীক্ষামূলক নোট',
      measurementMode: 'shop',
      measurementRevision: 1,
      measurementUnit: 'in',
    });
    const cart = await mock.getCart();
    assert.equal(cart.length, 1);
    assert.equal(cart[0].measurementMode, 'shop');
    assert.equal(cart[0].measurementRevision, 1);
    await mock.resetDemoData();
  });

  console.log(`\nALL ${passed} CUSTOM ORDER TESTS PASSED`);
}

runCustomOrderTests().catch((err) => {
  console.error('CUSTOM ORDER TEST FAILED:', err);
  process.exit(1);
});
