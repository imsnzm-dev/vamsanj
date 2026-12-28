import {
  calculateDepositLoan,
  calculateEarlyPayoff,
  calculateLatePenalty,
  calculateLoan,
  calculatePrepaymentImpact,
  calculateResalatEstimate,
  compareLoanOffers,
  convertRates,
  DEFAULT_LOAN_INPUT,
  LoanInput,
  solveCustomCashFlowIRR,
  solveInstallmentCount,
  solveLoanFromPayment,
  solveMaxScoreCostForTargetAPR,
  solveMonthlyIRRDetailed,
  solveRateFromPayment,
} from '../src/utils/loanMath';
import { exportToCsv, formatCompactMoney } from '../src/utils/formatters';

interface TestRow {
  id: string;
  name: string;
  expected: string;
  actual: string;
  diff: string;
  pass: boolean;
}

const rows: TestRow[] = [];

function check(
  id: string,
  name: string,
  expected: number | string | boolean,
  actual: number | string | boolean,
  tolerance = 0.01
) {
  let pass = false;
  let diffStr = '0';
  if (typeof expected === 'number' && typeof actual === 'number') {
    const d = Math.abs(expected - actual);
    pass = Number.isFinite(actual) && d <= tolerance;
    diffStr = Number.isFinite(d) ? d.toFixed(Math.min(6, tolerance < 0.001 ? 6 : 4)) : 'NaN';
  } else {
    pass = expected === actual;
    diffStr = pass ? '0' : `${String(actual)} != ${String(expected)}`;
  }
  rows.push({
    id,
    name,
    expected: typeof expected === 'number' ? expected.toFixed(4) : String(expected),
    actual: typeof actual === 'number' ? (Number.isFinite(actual) ? actual.toFixed(4) : 'NaN') : String(actual),
    diff: diffStr,
    pass,
  });
}

function npv(cfs: number[], r: number): number {
  let sum = 0;
  for (let t = 0; t < cfs.length; t++) {
    sum += cfs[t] / Math.pow(1 + r, t);
  }
  return sum;
}

function makeBase(patch: Partial<LoanInput>): LoanInput {
  return { ...DEFAULT_LOAN_INPUT, ...patch };
}

// ---------------------------------------------------------------------------
// 1. Loan without deposit across methods + textbook closed-form & balance check
// ---------------------------------------------------------------------------
{
  // Annuity closed form: P=300M, R=23%, n=36
  const P = 300_000_000;
  const R = 23;
  const n = 36;
  const r = R / 1200;
  const textbookPmt = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const res = calculateLoan(makeBase({ amount: P, annualRate: R, installmentCount: n, method: 'annuity' }));
  check('1a', 'Annuity 300M/23%/36m payment', textbookPmt, res.regularInstallment, 1);
  check('1b', 'Annuity 300M/23%/36m APR', 23, res.equivalentNominalAPR, 0.01);
  check('1c', 'Annuity 300M/23%/36m EAR', (Math.pow(1 + r, 12) - 1) * 100, res.effectiveAnnualRate, 0.02);

  // Simple interest CBI old formula: I = P * R * (n + 1) / 2400
  const simpleInt = (P * R * (n + 1)) / 2400;
  const resSimple = calculateLoan(makeBase({ amount: P, annualRate: R, installmentCount: n, method: 'simple' }));
  check('1d', 'Simple 300M/23%/36m totalInterest', simpleInt, resSimple.totalInterestBank, 1);

  // Schedule reconciliation across ALL methods
  const methods: LoanInput['method'][] = [
    'annuity',
    'simple',
    'qarz_11_1',
    'qarz_spread',
    'qarz_upfront',
    'graduated_pct',
    'graduated_fixed',
    'equal_principal',
    'discount',
    'zero_fee',
  ];
  for (const method of methods) {
    const mRes = calculateLoan(
      makeBase({
        amount: 120_000_000,
        annualRate: method === 'zero_fee' ? 0 : 12,
        installmentCount: 24,
        method,
        stepValue: method === 'graduated_pct' ? 10 : 500_000,
        stepEveryInstallments: 12,
      })
    );
    const sumPrin = mRes.schedule.reduce((s, row) => s + row.principal, 0);
    const lastBal = mRes.schedule[mRes.schedule.length - 1]?.remainingBalance ?? -1;
    check(`1e-${method}`, `Reconcile ${method} sum(principal)=P`, 120_000_000, sumPrin, 5);
    check(`1f-${method}`, `Reconcile ${method} final balance=0`, 0, lastBal, 1);
  }
}

// ---------------------------------------------------------------------------
// 2. Deposit loan WITHOUT wait (waitMonths = 0)
// ---------------------------------------------------------------------------
{
  const depNoWait = calculateDepositLoan({
    depositAmount: 100_000_000,
    waitMonths: 0,
    loanMultiplierPercent: 100,
    loanRate: 4,
    loanMonths: 24,
    loanMethod: 'qarz_spread',
    keepDepositBlocked: false,
    opportunityRate: 30,
    upfrontFee: 0,
  });
  const baseLoan = calculateLoan(
    makeBase({
      amount: 100_000_000,
      annualRate: 4,
      installmentCount: 24,
      method: 'qarz_spread',
    })
  );
  check('2a', 'No-wait released deposit lost=0', 0, depNoWait.totalLostOpportunity, 0.01);
  check('2b', 'No-wait released matches plain loan APR', baseLoan.equivalentNominalAPR, depNoWait.effectiveAPRWithOpportunity, 0.01);
}

// ---------------------------------------------------------------------------
// 3. Deposit loan WITH wait (waitMonths = 5, released at disbursement)
// ---------------------------------------------------------------------------
{
  const lockRes = calculateLoan(
    makeBase({
      amount: 100_000_000,
      annualRate: 2,
      installmentCount: 10,
      method: 'qarz_spread',
      scoreCostMode: 'deposit_lock',
      lockDepositAmount: 100_000_000,
      lockMonthsBefore: 5,
      lockAfterMode: 'none',
      lockOpportunityRate: 30,
      lockCompoundingMode: 'simple',
    })
  );
  const depRes = calculateDepositLoan({
    depositAmount: 100_000_000,
    waitMonths: 5,
    loanMultiplierPercent: 100,
    loanRate: 2,
    loanMonths: 10,
    loanMethod: 'qarz_spread',
    keepDepositBlocked: false,
    opportunityRate: 30,
    upfrontFee: 0,
    compoundingMode: 'simple',
  });
  // Simple lost profit: 100M * 0.30/12 * 5 = 12,500,000
  check('3a', 'Wait 5m released simple lost profit', 12_500_000, depRes.totalLostOpportunity, 1);
  check('3b', 'Wait 5m released deposit_lock == DepositLoanTab APR', lockRes.equivalentNominalAPR, depRes.effectiveAPRWithOpportunity, 0.001);
  const npvAtSolved = npv(depRes.cashFlowOpportunity, depRes.effectiveAPRWithOpportunity / 1200);
  check('3c', 'Wait 5m released NPV(solvedIRR)=0', 0, npvAtSolved, 500);
}

// ---------------------------------------------------------------------------
// 4. Deposit kept blocked FULL TERM (critical parity check!)
// ---------------------------------------------------------------------------
{
  const lockFull = calculateLoan(
    makeBase({
      amount: 100_000_000,
      annualRate: 2,
      installmentCount: 10,
      method: 'qarz_spread',
      scoreCostMode: 'deposit_lock',
      lockDepositAmount: 100_000_000,
      lockMonthsBefore: 5,
      lockAfterMode: 'full_term',
      lockOpportunityRate: 30,
      lockCompoundingMode: 'simple',
    })
  );
  const depFull = calculateDepositLoan({
    depositAmount: 100_000_000,
    waitMonths: 5,
    loanMultiplierPercent: 100,
    loanRate: 2,
    loanMonths: 10,
    loanMethod: 'qarz_spread',
    keepDepositBlocked: true,
    opportunityRate: 30,
    upfrontFee: 0,
    compoundingMode: 'simple',
  });
  // Simple lost profit: 100M * 0.30/12 * 15 = 37,500,000
  check('4a', 'Full-term blocked lost profit (15m)', 37_500_000, depFull.totalLostOpportunity, 1);
  check('4b', 'Full-term blocked deposit_lock == DepositLoanTab APR', lockFull.equivalentNominalAPR, depFull.effectiveAPRWithOpportunity, 0.001);
  const npvFull = npv(depFull.cashFlowOpportunity, depFull.effectiveAPRWithOpportunity / 1200);
  check('4c', 'Full-term blocked NPV(solvedIRR)=0', 0, npvFull, 500);
  check('4d', 'Full-term blocked aprValid=true', true, depFull.aprValid);
}

// ---------------------------------------------------------------------------
// 5. Deposit released at disbursement (compound mode consistency)
// ---------------------------------------------------------------------------
{
  const depCompound = calculateDepositLoan({
    depositAmount: 100_000_000,
    waitMonths: 5,
    loanMultiplierPercent: 100,
    loanRate: 2,
    loanMonths: 10,
    loanMethod: 'qarz_spread',
    keepDepositBlocked: false,
    opportunityRate: 30,
    upfrontFee: 0,
    compoundingMode: 'compound',
  });
  const lockCompound = calculateLoan(
    makeBase({
      amount: 100_000_000,
      annualRate: 2,
      installmentCount: 10,
      method: 'qarz_spread',
      scoreCostMode: 'deposit_lock',
      lockDepositAmount: 100_000_000,
      lockMonthsBefore: 5,
      lockAfterMode: 'none',
      lockOpportunityRate: 30,
      lockCompoundingMode: 'compound',
    })
  );
  const expectedCompoundLost = 100_000_000 * (Math.pow(1 + 0.3 / 12, 5) - 1);
  check('5a', 'Compound 5m lost matches closed form', expectedCompoundLost, depCompound.totalLostOpportunity, 1);
  check('5b', 'Compound deposit_lock == DepositLoanTab APR', lockCompound.equivalentNominalAPR, depCompound.effectiveAPRWithOpportunity, 0.001);
}

// ---------------------------------------------------------------------------
// 6. Deposit WITH own interest (withdrawable vs non-withdrawable)
// ---------------------------------------------------------------------------
{
  const withIntW = calculateDepositLoan({
    depositAmount: 100_000_000,
    waitMonths: 5,
    loanMultiplierPercent: 100,
    loanRate: 2,
    loanMonths: 10,
    loanMethod: 'qarz_spread',
    keepDepositBlocked: true,
    opportunityRate: 30,
    upfrontFee: 0,
    depositRate: 18,
    depositInterestWithdrawable: true,
    compoundingMode: 'simple',
  });
  const withIntNW = calculateDepositLoan({
    depositAmount: 100_000_000,
    waitMonths: 5,
    loanMultiplierPercent: 100,
    loanRate: 2,
    loanMonths: 10,
    loanMethod: 'qarz_spread',
    keepDepositBlocked: true,
    opportunityRate: 30,
    upfrontFee: 0,
    depositRate: 18,
    depositInterestWithdrawable: false,
    compoundingMode: 'simple',
  });
  // Earned simple = 100M * 0.18/12 * 15 = 22,500,000; Net lost = 37.5M - 22.5M = 15,000,000
  check('6a', 'Own deposit 18% earned (15m simple)', 22_500_000, withIntW.earnedDepositInterest, 1);
  check('6b', 'Own deposit 18% net lost (15m simple)', 15_000_000, withIntW.totalLostOpportunity, 1);
  // Monthly withdrawable interest reduces cost faster than deferred end-of-term interest
  check('6c', 'Withdrawable APR <= Non-withdrawable APR', true, withIntW.effectiveAPRWithOpportunity <= withIntNW.effectiveAPRWithOpportunity);
}

// ---------------------------------------------------------------------------
// 7. Deposit WITHOUT own interest (depositRate = 0)
// ---------------------------------------------------------------------------
{
  const noOwn = calculateDepositLoan({
    depositAmount: 200_000_000,
    waitMonths: 4,
    loanMultiplierPercent: 100,
    loanRate: 4,
    loanMonths: 24,
    loanMethod: 'qarz_spread',
    keepDepositBlocked: false,
    opportunityRate: 23,
    upfrontFee: 0,
    depositRate: 0,
  });
  check('7a', 'depositRate=0 => earned=0', 0, noOwn.earnedDepositInterest, 0.01);
  check('7b', 'depositRate=0 => gross=net', noOwn.grossLostOpportunity, noOwn.totalLostOpportunity, 0.01);
}

// ---------------------------------------------------------------------------
// 8. Zero-fee loan + prepayment at 0%
// ---------------------------------------------------------------------------
{
  const z = calculateLoan(makeBase({ amount: 20_000_000, annualRate: 0, installmentCount: 4, method: 'zero_fee' }));
  check('8a', 'Zero-fee 20M/4m payment', 5_000_000, z.regularInstallment, 0.01);
  check('8b', 'Zero-fee 20M/4m APR=0', 0, z.equivalentNominalAPR, 0.001);
  check('8c', 'Zero-fee 20M/4m totalCost=0', 0, z.totalCostOfBorrowing, 0.01);
  const pre0 = calculatePrepaymentImpact(100_000_000, 0, 10, 10_000_000, 0);
  check('8d', 'Prepayment 0% saves 5 months', 5, pre0.monthsSaved, 0);
  check('8e', 'Prepayment 0% interestSaved=0', 0, pre0.interestSaved, 0.01);
}

// ---------------------------------------------------------------------------
// 9. Short terms (n=1, BNPL n=4 firstAtPurchase, qarz_11_1 n=1 & n=13)
// ---------------------------------------------------------------------------
{
  const q1 = calculateLoan(makeBase({ amount: 100_000_000, annualRate: 4, installmentCount: 1, method: 'qarz_11_1' }));
  check('9a', 'qarz_11_1 n=1 principal repaid', 100_000_000, q1.schedule[0].principal, 1);
  check('9b', 'qarz_11_1 n=1 end balance=0', 0, q1.schedule[0].remainingBalance, 0.01);

  const q13 = calculateLoan(makeBase({ amount: 120_000_000, annualRate: 4, installmentCount: 13, method: 'qarz_11_1' }));
  const q13PrinSum = q13.schedule.reduce((s, r) => s + r.principal, 0);
  check('9c', 'qarz_11_1 n=13 principal repaid', 120_000_000, q13PrinSum, 1);
  check('9d', 'qarz_11_1 n=13 last row non-zero', true, q13.schedule[12].payment > 0);
  check('9e', 'qarz_11_1 n=13 end balance=0', 0, q13.schedule[12].remainingBalance, 0.01);

  const bnpl = calculateLoan(
    makeBase({
      amount: 20_000_000,
      annualRate: 0,
      installmentCount: 4,
      method: 'zero_fee',
      firstInstallmentAtPurchase: true,
      upfrontFee: 1_000_000,
    })
  );
  check('9f', 'BNPL 4m firstAtPurchase duration=3m', 3, bnpl.totalDurationMonths, 0);
  check('9g', 'BNPL 4m netCash=14M (20-5-1)', 14_000_000, bnpl.netCashReceived, 1);
}

// ---------------------------------------------------------------------------
// 10. Long terms (n=144, n=360)
// ---------------------------------------------------------------------------
{
  const l144 = calculateLoan(makeBase({ amount: 480_000_000, annualRate: 22.5, installmentCount: 144, method: 'annuity' }));
  check('10a', 'Long 144m APR=22.5%', 22.5, l144.equivalentNominalAPR, 0.02);
  check('10b', 'Long 144m final balance=0', 0, l144.schedule[143].remainingBalance, 1);

  const l360 = calculateLoan(makeBase({ amount: 1_000_000_000, annualRate: 18, installmentCount: 360, method: 'annuity' }));
  check('10c', 'Long 360m APR=18%', 18, l360.equivalentNominalAPR, 0.02);
  check('10d', 'Long 360m final balance=0', 0, l360.schedule[359].remainingBalance, 5);
}

// ---------------------------------------------------------------------------
// 11. Zero, negative, NaN, and invalid inputs
// ---------------------------------------------------------------------------
{
  const badLoan = calculateLoan(makeBase({ amount: 0, annualRate: -5, installmentCount: 0, intervalMonths: 0 }));
  check('11a', 'Zero principal => aprValid=false', false, badLoan.aprValid);
  check('11b', 'Zero principal => finite payment', true, Number.isFinite(badLoan.regularInstallment));

  const nanRate = solveRateFromPayment(NaN, 1000, 10, 0, -5);
  check('11c', 'NaN principal => valid=false', false, nanRate.valid);

  const resalat0 = calculateResalatEstimate(100_000_000, 10, 100_000_000, 0);
  check('11d', 'Resalat waitMonths=0 => depositNeeded=0', 0, resalat0.depositNeededForLoan, 0);

  const emptyIRR = solveMonthlyIRRDetailed([]);
  check('11e', 'Empty IRR => valid=false', false, emptyIRR.valid);

  const sameSign = solveMonthlyIRRDetailed([100, 200, 300]);
  check('11f', 'All-positive CF => no_sign_change', 'no_sign_change', sameSign.reason ?? '');

  const bigCustom = solveCustomCashFlowIRR([
    { id: '1', month: 0, amount: 100, type: 'in', note: '' },
    { id: '2', month: 999999, amount: 120, type: 'out', note: '' },
  ]);
  check('11g', 'Custom CF clamps huge month safely', true, Number.isFinite(bigCustom.apr));
}

// ---------------------------------------------------------------------------
// 12. Very large & very small amounts
// ---------------------------------------------------------------------------
{
  const huge = calculateLoan(makeBase({ amount: 10_000_000_000, annualRate: 23, installmentCount: 60, method: 'annuity' }));
  const tiny = calculateLoan(makeBase({ amount: 100_000, annualRate: 23, installmentCount: 60, method: 'annuity' }));
  check('12a', '10B APR=23%', 23, huge.equivalentNominalAPR, 0.02);
  check('12b', '100k APR=23%', 23, tiny.equivalentNominalAPR, 0.02);
  check('12c', 'Ratio of payments = 100,000x', 100_000, huge.regularInstallment / tiny.regularInstallment, 0.1);
}

// ---------------------------------------------------------------------------
// 13 & 14. Offer comparison + blockedPercent regression (previously 0.0000%!)
// ---------------------------------------------------------------------------
{
  const a = calculateLoan(makeBase({ amount: 200_000_000, annualRate: 23, installmentCount: 24, method: 'annuity' }));
  const b = calculateLoan(makeBase({ amount: 200_000_000, annualRate: 23, installmentCount: 24, method: 'annuity' }));
  const tie = compareLoanOffers(a, b);
  check('13a', 'Identical offers => tie by cost', 'tie', tie.cheaperByCost);
  check('13b', 'Identical offers => tie by APR', 'tie', tie.cheaperByAPR);

  const b30 = calculateLoan(
    makeBase({ amount: 100_000_000, annualRate: 23, installmentCount: 24, method: 'annuity', blockedPercent: 30 })
  );
  const cf30 = new Array<number>(25).fill(0);
  cf30[0] = 70_000_000;
  for (const row of b30.schedule) cf30[row.monthNumber] -= row.payment;
  cf30[24] += 30_000_000;
  check('14a', 'blocked 30%/23%/24m aprValid=true (not 0%!)', true, b30.aprValid && b30.equivalentNominalAPR > 30);
  check('14b', 'blocked 30%/23%/24m NPV(solvedIRR)=0', 0, npv(cf30, b30.equivalentNominalAPR / 1200), 500);

  const b40 = calculateLoan(
    makeBase({ amount: 100_000_000, annualRate: 23, installmentCount: 36, method: 'annuity', blockedPercent: 40 })
  );
  const cf40 = new Array<number>(37).fill(0);
  cf40[0] = 60_000_000;
  for (const row of b40.schedule) cf40[row.monthNumber] -= row.payment;
  cf40[36] += 40_000_000;
  check('14c', 'blocked 40%/23%/36m aprValid=true (~53.5%)', true, b40.aprValid && b40.equivalentNominalAPR > 50);
  check('14d', 'blocked 40%/23%/36m NPV(solvedIRR)=0', 0, npv(cf40, b40.equivalentNominalAPR / 1200), 500);

  const cmp = compareLoanOffers(a, b30);
  check('14e', 'Offer A cheaper than blocked offer', 'A', cmp.cheaperByAPR);
}

// ---------------------------------------------------------------------------
// 15. Reverse solvers round-trip
// ---------------------------------------------------------------------------
{
  const P = 250_000_000;
  const R = 24;
  const n = 30;
  const r = R / 1200;
  const pmt = (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);

  const foundRate = solveRateFromPayment(P, pmt, n, 1, 0);
  check('15a', 'solveRateFromPayment round-trip APR', R, foundRate.apr, 0.02);

  const foundLoan = solveLoanFromPayment(pmt, R, n, 1, 'annuity');
  check('15b', 'solveLoanFromPayment round-trip P', P, foundLoan, 10);

  const foundCount = solveInstallmentCount(P, pmt, R, 1);
  check('15c', 'solveInstallmentCount round-trip n', n, foundCount.count, 0);

  const maxScore = solveMaxScoreCostForTargetAPR(
    makeBase({ amount: 100_000_000, annualRate: 4, installmentCount: 24, method: 'qarz_spread' }),
    23
  );
  const checkRes = calculateLoan(
    makeBase({
      amount: 100_000_000,
      annualRate: 4,
      installmentCount: 24,
      method: 'qarz_spread',
      scoreCostMode: 'amount',
      scoreCostAmount: maxScore.maxAmount,
    })
  );
  check('15d', 'solveMaxScoreCostForTargetAPR hits 23%', 23, checkRes.equivalentNominalAPR, 0.15);
}

// ---------------------------------------------------------------------------
// 16. Early payoff (feesSaved separated), late penalty, rate converter, formatters
// ---------------------------------------------------------------------------
{
  const withFees = calculateLoan(
    makeBase({ amount: 100_000_000, annualRate: 18, installmentCount: 12, method: 'annuity', monthlyFee: 200_000 })
  );
  const ep = calculateEarlyPayoff(withFees, 6);
  check('16a', 'Early payoff separates 6mo feesSaved=1.2M', 1_200_000, ep.feesSaved, 1);
  const remSchedInterest = withFees.schedule.slice(6).reduce((s, row) => s + row.interest, 0);
  check('16b', 'Early payoff interestSaved excludes fees', remSchedInterest, ep.interestSaved, 1);

  const pen = calculateLatePenalty(10_000_000, 365, 23, 6);
  check('16c', 'Late penalty 1yr @ (23+6)% = 2.9M', 2_900_000, pen.penalty, 1);

  const c1 = convertRates(24, 'nominal');
  const c2 = convertRates(c1.ear, 'ear');
  check('16d', 'convertRates nominal->EAR->nominal', 24, c2.nominal, 0.001);

  check('16e', 'formatCompactMoney(NaN) safe', '0', formatCompactMoney(NaN, 'toman', 'en'));
  check('16f', 'exportToCsv type check', 'function', typeof exportToCsv);
}

// Print report
const passed = rows.filter((r) => r.pass).length;
const failed = rows.length - passed;
console.log(`\n=== VamSanj Independent Financial Audit Tests (${passed}/${rows.length} PASS) ===\n`);
for (const r of rows) {
  const status = r.pass ? 'PASS' : 'FAIL';
  console.log(`[${status}] ${r.id.padEnd(20)} | ${r.name.padEnd(50)} | exp=${r.expected} | act=${r.actual} | diff=${r.diff}`);
}
if (failed > 0) {
  console.error(`\nFAILED: ${failed} test(s) failed.`);
  process.exit(1);
}
console.log(`\nALL ${rows.length} TESTS PASSED.\n`);
