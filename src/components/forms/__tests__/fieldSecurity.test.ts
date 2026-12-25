import assert from 'node:assert/strict';
import {
  addDaysIso,
  createSubmitGuard,
  isValidCalendarIsoDate,
  maskBangladeshMobile,
  sanitizeTextInput,
  validateBangladeshMobile,
  validateEmail,
  validateEnumSelection,
  validatePinCode,
  validatePositiveNumber,
  validateSafeDate,
  validateSafeText,
} from '../fieldSecurity';

async function runFieldSecurityTests() {
  let passed = 0;
  const check = (name: string, fn: () => void) => {
    fn();
    passed += 1;
    console.log(`PASS • ${name}`);
  };

  check('ইনপুট স্যানিটাইজেশন: script/HTML ট্যাগ, কন্ট্রোল ক্যারেক্টার ও দৈর্ঘ্য সীমা', () => {
    const cleaned = sanitizeTextInput('  <script>alert(1)</script><b>তামিম</b>\u0000\u0007 হাসান  ', {
      maxLength: 20,
    });
    assert.equal(cleaned, 'তামিম হাসান');

    const longRes = validateSafeText('ক'.repeat(80), {
      fieldLabelBn: 'নাম',
      maxLength: 50,
    });
    assert.equal(longRes.valid, false);
    assert.ok(longRes.errorBn?.includes('৫০'));

    const emptyRes = validateSafeText('<b></b>   ', { fieldLabelBn: 'নাম', required: true });
    assert.equal(emptyRes.valid, false);
  });

  check('বাংলাদেশি মোবাইল নম্বর: বাংলা/ইংরেজি অঙ্ক, +880, অবৈধ অপারেটর ও মাস্কিং', () => {
    const okBn = validateBangladeshMobile('০১৭১২-৩৪৫৬৭৮');
    assert.equal(okBn.valid, true);
    assert.equal(okBn.normalized, '01712345678');
    assert.equal(okBn.masked, '017****5678');

    const okPrefix = validateBangladeshMobile('+880 1811 223344');
    assert.equal(okPrefix.valid, true);
    assert.equal(okPrefix.normalized, '01811223344');

    assert.equal(validateBangladeshMobile('01212345678').valid, false);
    assert.equal(validateBangladeshMobile('0171234').valid, false);
    assert.equal(validateBangladeshMobile('01712abc678').valid, false);
    assert.equal(maskBangladeshMobile('123'), '');
  });

  check('সংখ্যা/পরিমাণ/মাপ: বাংলা অঙ্ক, ঋণাত্মক গার্ড, দশমিক ও রেঞ্জ সীমা', () => {
    const okInt = validatePositiveNumber('৫', {
      fieldLabelBn: 'সংখ্যা',
      min: 1,
      max: 20,
      allowDecimal: false,
    });
    assert.equal(okInt.valid, true);
    assert.equal(okInt.value, 5);

    assert.equal(
      validatePositiveNumber('2.5', { fieldLabelBn: 'সংখ্যা', min: 1, max: 20, allowDecimal: false })
        .valid,
      false,
    );
    assert.equal(
      validatePositiveNumber('-3', { fieldLabelBn: 'মাপ', min: 1, max: 60 }).valid,
      false,
    );
    assert.equal(
      validatePositiveNumber('65', { fieldLabelBn: 'মাপ', min: 10, max: 60 }).valid,
      false,
    );
    const okDec = validatePositiveNumber('৪২.৫', { fieldLabelBn: 'লম্বা', min: 10, max: 60 });
    assert.equal(okDec.valid, true);
    assert.equal(okDec.value, 42.5);
  });

  check('তারিখ যাচাই: অবৈধ ক্যালেন্ডার দিন, অতীত তারিখ ও দূর-ভবিষ্যৎ ব্লক', () => {
    assert.equal(isValidCalendarIsoDate('2026-02-31'), false);
    assert.equal(isValidCalendarIsoDate('2026-12-25'), true);

    const minIso = '2026-12-25';
    const maxIso = addDaysIso(minIso, 180);

    assert.equal(validateSafeDate('2026-12-24', { minDateIso: minIso, maxDateIso: maxIso }).valid, false);
    assert.equal(validateSafeDate('2026-12-25', { minDateIso: minIso, maxDateIso: maxIso }).valid, true);
    assert.equal(validateSafeDate('2029-01-01', { minDateIso: minIso, maxDateIso: maxIso }).valid, false);
    assert.equal(validateSafeDate('2026-02-30', { minDateIso: minIso, maxDateIso: maxIso }).valid, false);
  });

  check('ড্রপডাউন হুইটলিস্ট: কেবল অনুমোদিত enum মান গ্রহণ ও অজানা ইনপুট প্রত্যাখ্যান', () => {
    const allowed = ['online', 'shop'] as const;
    assert.equal(validateEnumSelection('online', allowed, 'মাপের পদ্ধতি').valid, true);
    assert.equal(validateEnumSelection('home', allowed, 'মাপের পদ্ধতি').valid, false);
    assert.equal(validateEnumSelection('L05', allowed, 'মাপের পদ্ধতি').valid, false);
    assert.equal(validateEnumSelection('', allowed, 'মাপের পদ্ধতি').valid, false);
  });

  check('ইমেইল, পিন ও ডাবল-সাবমিট গার্ড এবং প্রোটোকল স্ট্রিপিং', () => {
    assert.equal(sanitizeTextInput('javascript:alert(1) onclick=evil() নিরাপদ').includes('javascript:'), false);
    assert.equal(sanitizeTextInput('onload=alert(1) নাম').includes('onload='), false);

    assert.equal(validateEmail('ADMIN@GMAIL.COM').valid, true);
    assert.equal(validateEmail('bad-email').valid, false);
    assert.equal(validateEmail('').valid, false);

    assert.equal(validatePinCode('১২৩৪').value, '1234');
    assert.equal(validatePinCode('12').valid, false);
    assert.equal(validatePinCode('abcd').valid, false);

    const guard = createSubmitGuard();
    assert.equal(guard.tryAcquire(), true);
    assert.equal(guard.tryAcquire(), false);
    guard.release();
    assert.equal(guard.tryAcquire(), true);
  });

  console.log(`\nALL ${passed} FIELD SECURITY TESTS PASSED`);
}

runFieldSecurityTests().catch((err) => {
  console.error('FIELD SECURITY TEST FAILED:', err);
  process.exit(1);
});
