import { FinanceState, LifeEventCard } from './types';
import { formatCurrency, nextRand } from './finance';

/**
 * Generates contextual quarterly decisions and life events (car breakdowns,
 * APR traps, insurance, diversification, career growth, and lifestyle choices).
 */
export function pickEventForQuarter(state: FinanceState): LifeEventCard | null {
  const q = state.quarter;
  const age = state.age;

  // Guaranteed early Car Breakdown around Age 19.5 (Q6) so player immediately experiences
  // Emergency Fund vs High-APR Credit Card decision!
  if (q === 6 && !state.seenEvents.includes('car_breakdown_1')) {
    state.seenEvents.push('car_breakdown_1');
    return makeCarBreakdownEvent(state, 'car_breakdown_1', 1150, 'Alternator & Battery Failure');
  }

  // Guaranteed Employer 401(k) Match offer at Age 21 (Q12)
  if (q === 12 && !state.seenEvents.includes('employer_match')) {
    state.seenEvents.push('employer_match');
    return {
      id: 'employer_match',
      category: 'Investing Milestone',
      iconIndex: 2,
      title: 'Employer 401(k) Match Unlocked!',
      description:
        'Your employer offers a 50% match on index fund investments up to 5% of your pay. That is an instant 50% return before compound interest even starts!',
      choices: [
        {
          id: 'enable_match',
          label: 'Enroll & Automate Index Investing',
          tag: 'Free 50% Match',
          tagStyle: 'good',
          description: 'Enables automatic employer match every quarter and sets Index Fund to at least $300/mo.',
          apply: (s) => {
            s.hasEmployerMatch = true;
            s.allocInvest = Math.max(s.allocInvest, 300);
            return 'Enrolled in employer match! Free match money now compounds in your index fund.';
          },
        },
        {
          id: 'skip_match',
          label: 'Keep Extra Cash for Spending',
          tag: 'No Match',
          tagStyle: 'warn',
          description: 'Skip the match for now and keep +$150/mo in lifestyle spending.',
          apply: (s) => {
            s.allocLifestyle += 150;
            return 'Skipped employer match—watch how much compound growth you leave on the table.';
          },
        },
      ],
    };
  }

  // Guaranteed Credit Card APR Trap offer at Age 22.5 (Q18)
  if (q === 18 && !state.seenEvents.includes('apr_trap_offer')) {
    state.seenEvents.push('apr_trap_offer');
    return {
      id: 'apr_trap_offer',
      category: 'Credit Decision',
      iconIndex: 1,
      title: 'Shiny New Laptop & 26.99% APR Store Card',
      description:
        'A retailer offers a $1,600 laptop with "$0 down and easy $35 minimum payments!" — buried in the fine print is a 26.99% APR compounded monthly.',
      choices: [
        {
          id: 'take_trap',
          label: 'Finance on Store Card (Min Payments)',
          tag: '+$1,600 @ 26.99% APR',
          tagStyle: 'warn',
          description: 'Adds $1,600 to credit card debt and switches payment mode to Minimum Only.',
          apply: (s) => {
            s.creditCardDebt += 1600;
            s.creditCardAPR = 0.2699;
            s.creditPayMode = 'minimum';
            s.everHadCardDebt = true;
            return 'Financed $1,600 at 26.99% APR! Watch the red debt line snowball if you stay on minimums.';
          },
        },
        {
          id: 'buy_efund',
          label: 'Buy Refurbished ($650) from Savings',
          tag: '-$650 Savings',
          tagStyle: 'good',
          disabled: state.emergencyFund < 650,
          disabledReason: 'Need $650 in Emergency Fund',
          description: 'Avoid high-APR debt completely and keep your credit utilization spotless.',
          apply: (s) => {
            s.emergencyFund -= 650;
            return 'Paid $650 cash for a refurbished laptop—zero APR interest paid!';
          },
        },
        {
          id: 'wait_save',
          label: 'Wait & Keep Using Current Setup',
          tag: '$0 Cost',
          tagStyle: 'good',
          description: 'Delay the purchase and invest $150 extra into your index fund instead.',
          apply: (s) => {
            s.indexFund += 150;
            s.principalContributed += 150;
            return 'Delayed gratification! Put $150 to work compounding in your index fund.';
          },
        },
      ],
    };
  }

  // Periodic decision cadence: every 8 quarters (every 2 years), or random car breakdown
  if (q % 8 !== 0) {
    // Small chance of extra breakdown if car maintenance was skipped
    if (q > 10 && q % 4 === 2 && state.carReliabilityPenalty > 0 && nextRand(state) < 0.38) {
      state.carReliabilityPenalty = Math.max(0, state.carReliabilityPenalty - 1);
      return makeCarBreakdownEvent(state, `car_extra_${q}`, 1450, 'Transmission Slip & Tow');
    }
    return null;
  }

  // Curated rotating pool of decisions for every 2 years
  const pool: (() => LifeEventCard)[] = [];

  if (!state.seenEvents.includes('auto_insurance')) {
    pool.push(() => {
      const discount = state.creditScore >= 720 ? 15 : 0;
      const cost = 65 - discount;
      return {
        id: 'auto_insurance',
        category: 'Insurance Choice',
        iconIndex: 0,
        title: 'Auto Insurance Renewal',
        description:
          discount > 0
            ? `Your strong credit score (${state.creditScore}) earned a $15/mo discount! Upgrade to Comprehensive coverage to slash sudden car repair bills by 70%.`
            : 'Choose your auto coverage tier. Comprehensive costs $65/mo more but cuts unexpected car breakdown bills by 70%.',
        choices: [
          {
            id: 'buy_comp',
            label: 'Comprehensive Coverage',
            tag: `+$${cost}/mo`,
            tagStyle: 'good',
            description: 'Protects your emergency fund by covering 70% of future car breakdown costs.',
            apply: (s) => {
              s.hasComprehensiveAuto = true;
              s.seenEvents.push('auto_insurance');
              return 'Comprehensive auto insurance active—future repair bills reduced by 70%!';
            },
          },
          {
            id: 'min_auto',
            label: 'Keep Minimum Liability',
            tag: '$0 extra/mo',
            tagStyle: 'neutral',
            description: 'Lower monthly bill, but you pay 100% of any car breakdown repairs.',
            apply: (s) => {
              s.seenEvents.push('auto_insurance');
              return 'Kept minimum auto insurance—make sure your emergency fund is ready!';
            },
          },
        ],
      };
    });
  }

  if (!state.seenEvents.includes('career_cert') && age >= 21) {
    pool.push(() => ({
      id: 'career_cert',
      category: 'Career & Education',
      iconIndex: 3,
      title: 'Industry Certification Program',
      description:
        'A 6-month professional certification costs $2,400 and boosts your monthly take-home pay by +$650/mo for the rest of your career.',
      choices: [
        {
          id: 'cert_cash',
          label: 'Pay from Emergency Fund',
          tag: '-$2,400 · +$650/mo',
          tagStyle: 'good',
          disabled: state.emergencyFund < 2400,
          disabledReason: 'Need $2,400 in Emergency Fund',
          description: 'Zero debt! Massive permanent boost to monthly cash flow.',
          apply: (s) => {
            s.emergencyFund -= 2400;
            s.monthlyIncome += 650;
            s.seenEvents.push('career_cert');
            return 'Earned certification debt-free! Monthly income jumped +$650/mo.';
          },
        },
        {
          id: 'cert_loan',
          label: 'Take Low-APR Career Loan',
          tag: `${state.creditScore >= 720 ? '5.5%' : '8.5%'} Loan · +$650/mo`,
          tagStyle: 'good',
          description: 'Borrow $2,400 at a fixed student/career APR ($95/mo payment) to unlock the raise.',
          apply: (s) => {
            s.loanDebt += 2400;
            s.loanAPR = s.creditScore >= 720 ? 0.055 : 0.085;
            s.loanMonthlyPayment += 95;
            s.monthlyIncome += 650;
            s.seenEvents.push('career_cert');
            return 'Completed certification with a career loan! Income boosted +$650/mo.';
          },
        },
        {
          id: 'cert_skip',
          label: 'Skip Certification',
          tag: 'Stay Current',
          tagStyle: 'neutral',
          description: 'Keep your current income and savings untouched.',
          apply: (s) => {
            s.seenEvents.push('career_cert');
            return 'Passed on certification to preserve short-term savings.';
          },
        },
      ],
    }));
  }

  if (!state.seenEvents.includes('diversification_choice') && age >= 24) {
    pool.push(() => ({
      id: 'diversification_choice',
      category: 'Investing Strategy',
      iconIndex: 2,
      title: 'Portfolio Diversification Checkup',
      description:
        'A friend brags about going "all-in" on a single trendy tech stock. How should your investment portfolio be structured?',
      choices: [
        {
          id: 'stay_index',
          label: 'Diversified Total-Market Index Fund',
          tag: '~8.2% APY · Low Fee',
          tagStyle: 'good',
          description: 'Own thousands of companies for steady long-term compounding.',
          apply: (s) => {
            s.portfolioStyle = 'index';
            s.seenEvents.push('diversification_choice');
            return 'Stayed diversified in low-cost index funds—optimal long-term compounding!';
          },
        },
        {
          id: 'balanced_fund',
          label: '60/40 Stock & Bond Balanced Fund',
          tag: '~6.2% APY · Low Risk',
          tagStyle: 'neutral',
          description: 'Smoother ride with smaller market swings, slightly lower long-term growth.',
          apply: (s) => {
            s.portfolioStyle = 'balanced';
            s.seenEvents.push('diversification_choice');
            return 'Shifted to a 60/40 balanced fund for smoother, steadier returns.';
          },
        },
        {
          id: 'hype_stock',
          label: 'Concentrated Single Hype Stock',
          tag: 'Extreme Volatility',
          tagStyle: 'warn',
          description: 'Huge potential swings up or down—concentration risk can wreck compounding.',
          apply: (s) => {
            s.portfolioStyle = 'hype';
            s.seenEvents.push('diversification_choice');
            return 'Concentrated in a single hype stock—brace for wild quarterly swings!';
          },
        },
      ],
    }));
  }

  if (!state.seenEvents.includes('lifestyle_creep') && age >= 26) {
    pool.push(() => ({
      id: 'lifestyle_creep',
      category: 'Budget Decision',
      iconIndex: 3,
      title: 'Promotion & Apartment Upgrade?',
      description:
        'Congratulations on a +$550/mo raise! A sleek downtown apartment is available for +$500/mo more rent, or you can keep your cozy place and invest the raise.',
      choices: [
        {
          id: 'invest_raise',
          label: 'Keep Cozy Place & Invest Raise',
          tag: '+$550/mo Income',
          tagStyle: 'good',
          description: 'Avoid lifestyle creep and automatically route +$350/mo into index investing.',
          apply: (s) => {
            s.monthlyIncome += 550;
            s.allocInvest += 350;
            s.seenEvents.push('lifestyle_creep');
            return 'Beat lifestyle creep! Your raise is now supercharging your compound curve.';
          },
        },
        {
          id: 'luxury_apt',
          label: 'Upgrade to Luxury Apartment',
          tag: '+$500/mo Rent',
          tagStyle: 'warn',
          description: 'Takes the raise (+$550/mo) but permanently increases essentials by +$500/mo.',
          apply: (s) => {
            s.monthlyIncome += 550;
            s.monthlyEssentials += 500;
            s.seenEvents.push('lifestyle_creep');
            return 'Upgraded apartment! Lifestyle creep absorbed almost the entire raise.';
          },
        },
      ],
    }));
  }

  if (!state.seenEvents.includes('health_shield') && age >= 28) {
    pool.push(() => ({
      id: 'health_shield',
      category: 'Insurance Choice',
      iconIndex: 0,
      title: 'Health & Dental Deductible Plan',
      description:
        'Open enrollment is here. Adding supplemental health protection costs $45/mo and shields you from surprise $2,000+ clinic bills.',
      choices: [
        {
          id: 'add_health',
          label: 'Add Supplemental Shield',
          tag: '+$45/mo',
          tagStyle: 'good',
          description: 'Caps unexpected medical expenses so you never have to raid your index fund.',
          apply: (s) => {
            s.hasHealthShield = true;
            s.seenEvents.push('health_shield');
            return 'Supplemental health shield active—protected against medical shocks.';
          },
        },
        {
          id: 'skip_health',
          label: 'Self-Insure with Savings',
          tag: '$0 extra/mo',
          tagStyle: 'neutral',
          description: 'Keep $45/mo free, relying on your emergency fund if medical bills arrive.',
          apply: (s) => {
            s.seenEvents.push('health_shield');
            return 'Chose to self-insure—keep your emergency fund well-stocked.';
          },
        },
      ],
    }));
  }

  // Always allow a recurring Car Breakdown or Windfall/Tax Refund so every decade feels alive!
  if (pool.length === 0) {
    const r = nextRand(state);
    if (r < 0.45) {
      const repair = 1050 + Math.round(nextRand(state) * 750);
      return makeCarBreakdownEvent(state, `car_bd_${q}`, repair, 'Unexpected Car Breakdown');
    }
    if (r < 0.78) {
      const bonus = 1200 + Math.round(state.monthlyIncome * 0.35);
      return {
        id: `bonus_${q}`,
        category: 'Financial Windfall',
        iconIndex: 3,
        title: `Year-End Bonus: ${formatCurrency(bonus)}!`,
        description: `Great work this year! You received a ${formatCurrency(bonus)} net bonus. Where will it make the biggest impact?`,
        choices: [
          {
            id: 'bonus_debt',
            label: state.creditCardDebt > 0 ? 'Crush High-APR Card Debt' : 'Boost Emergency Fund',
            tag: state.creditCardDebt > 0 ? 'Saves 25% APR' : '4.2% APY',
            tagStyle: 'good',
            description:
              state.creditCardDebt > 0
                ? 'Pay down high-interest credit card debt first; any remainder goes to savings.'
                : 'Strengthen your liquid emergency cushion.',
            apply: (s) => {
              if (s.creditCardDebt > 0) {
                const paid = Math.min(s.creditCardDebt, bonus);
                s.creditCardDebt -= paid;
                const rem = bonus - paid;
                s.emergencyFund += rem;
                return `Crushed ${formatCurrency(paid)} of credit card debt!`;
              }
              s.emergencyFund += bonus;
              s.principalContributed += bonus;
              return `Added ${formatCurrency(bonus)} to your Emergency Fund!`;
            },
          },
          {
            id: 'bonus_invest',
            label: 'Invest Lump Sum in Index Fund',
            tag: 'Long-Term Growth',
            tagStyle: 'good',
            description: `Put all ${formatCurrency(bonus)} to work compounding until Age 45.`,
            apply: (s) => {
              s.indexFund += bonus;
              s.principalContributed += bonus;
              return `Invested ${formatCurrency(bonus)} into your diversified index fund!`;
            },
          },
          {
            id: 'bonus_splurge',
            label: 'Treat Yourself to a Getaway',
            tag: 'Spend Now',
            tagStyle: 'neutral',
            description: 'Enjoy the bonus today—no change to savings or debt.',
            apply: () => 'Enjoyed a memorable getaway! Back to building the curve.',
          },
        ],
      };
    }

    // Medical / Home surprise bill
    const bill = state.hasHealthShield ? 350 : 1650;
    return {
      id: `medical_${q}`,
      category: 'Unexpected Expense',
      urgent: true,
      iconIndex: 1,
      title: 'Sudden Dental & Clinic Bill',
      description: state.hasHealthShield
        ? `An unexpected clinic visit happened, but your Health Shield capped your bill at just ${formatCurrency(bill)}!`
        : `An unexpected dental & clinic bill of ${formatCurrency(bill)} just arrived. How will you cover it?`,
      choices: [
        {
          id: 'med_efund',
          label: 'Pay from Emergency Fund',
          tag: `-${formatCurrency(bill)}`,
          tagStyle: 'good',
          disabled: state.emergencyFund < bill,
          disabledReason: `Need ${formatCurrency(bill)} in Emergency Fund`,
          description: 'Avoid 24.99% APR credit card debt completely.',
          apply: (s) => {
            s.emergencyFund -= bill;
            return `Paid ${formatCurrency(bill)} from Emergency Fund—zero debt added!`;
          },
        },
        {
          id: 'med_card',
          label: 'Put on Credit Card',
          tag: `+${formatCurrency(bill)} Debt`,
          tagStyle: 'warn',
          description: 'Adds to your high-APR credit card balance.',
          apply: (s) => {
            s.creditCardDebt += bill;
            s.everHadCardDebt = true;
            return `Charged ${formatCurrency(bill)} to credit card—pay it down quickly to dodge APR!`;
          },
        },
      ],
    };
  }

  const pickIdx = Math.floor(nextRand(state) * pool.length);
  return pool[pickIdx]();
}

function makeCarBreakdownEvent(
  state: FinanceState,
  id: string,
  baseCost: number,
  title: string
): LifeEventCard {
  const bill = state.hasComprehensiveAuto ? Math.round(baseCost * 0.3) : baseCost;
  const cheapFix = Math.round(bill * 0.45);

  return {
    id,
    category: 'Car Breakdown!',
    urgent: true,
    iconIndex: 0,
    title,
    description: state.hasComprehensiveAuto
      ? `Steam is pouring from under your hood! Your Comprehensive Auto Insurance covers 70%, leaving a ${formatCurrency(bill)} deductible.`
      : `Your car broke down on the way to work! The mechanic quotes ${formatCurrency(bill)} for a reliable repair. Drain your emergency fund or put it on your ${(state.creditCardAPR * 100).toFixed(1)}% APR credit card?`,
    choices: [
      {
        id: 'car_efund',
        label: 'Pay from Emergency Fund',
        tag: `-${formatCurrency(bill)} · 0% APR`,
        tagStyle: 'good',
        disabled: state.emergencyFund < bill,
        disabledReason: `Need ${formatCurrency(bill)} in Emergency Fund`,
        description: 'Exactly what an emergency fund is for! Zero interest and credit score stays strong.',
        apply: (s) => {
          s.emergencyFund -= bill;
          return `Paid ${formatCurrency(bill)} car repair from Emergency Fund—no high-APR debt!`;
        },
      },
      {
        id: 'car_credit',
        label: `Put on Credit Card (${(state.creditCardAPR * 100).toFixed(1)}% APR)`,
        tag: `+${formatCurrency(bill)} Debt`,
        tagStyle: 'warn',
        description: 'Gets you back on the road immediately, but carrying this balance at high APR snowballs fast.',
        apply: (s) => {
          s.creditCardDebt += bill;
          s.everHadCardDebt = true;
          return `Charged ${formatCurrency(bill)} repair to credit card! Raise payoff mode to avoid APR snowball.`;
        },
      },
      {
        id: 'car_patch',
        label: 'Patch Job Repair',
        tag: `-${formatCurrency(cheapFix)} · Risky`,
        tagStyle: 'neutral',
        disabled: state.emergencyFund < cheapFix,
        disabledReason: `Need ${formatCurrency(cheapFix)} in Emergency Fund`,
        description: 'Cheaper upfront from savings, but increases the chance of another breakdown later.',
        apply: (s) => {
          s.emergencyFund -= cheapFix;
          s.carReliabilityPenalty += 1;
          return `Paid ${formatCurrency(cheapFix)} for a patch job—car might act up again soon.`;
        },
      },
    ],
  };
}
