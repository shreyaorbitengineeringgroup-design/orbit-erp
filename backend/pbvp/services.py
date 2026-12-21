from decimal import Decimal
from django.db import transaction
from .models import IncentivePolicy, VariableCalculation


def calculate_variable_incentive(evaluation, incentive_policy: IncentivePolicy) -> VariableCalculation:
    """
    Calculate PBVP variable incentive strictly from KPI performance evaluation
    and configurable IncentivePolicy. Timesheet data is NEVER used here.
    """
    score = Decimal(str(evaluation.overall_score))
    max_eligible = min(
        Decimal(str(incentive_policy.max_variable_amount)),
        Decimal(str(evaluation.project.max_variable_incentive or incentive_policy.max_variable_amount)),
    )

    if score < Decimal(str(incentive_policy.min_eligibility_score)):
        payout_pct = Decimal('0.00')
        amount = Decimal('0.00')
    elif incentive_policy.calculation_mode == IncentivePolicy.CalculationMode.SLAB_BASED:
        payout_pct = Decimal('0.00')
        for slab in (incentive_policy.slabs or []):
            min_s = Decimal(str(slab.get('min_score', 0)))
            max_s = Decimal(str(slab.get('max_score', 100)))
            if min_s <= score <= max_s:
                payout_pct = Decimal(str(slab.get('payout_pct', 0)))
                break
        amount = (max_eligible * payout_pct) / Decimal('100')
    else:
        # Proportional: Variable Incentive = Max Eligible * Performance Score / 100
        payout_pct = score
        amount = (max_eligible * score) / Decimal('100')

    cap = Decimal(str(incentive_policy.incentive_cap))
    if cap > 0 and amount > cap:
        amount = cap

    amount = amount.quantize(Decimal('0.01'))
    payout_pct = payout_pct.quantize(Decimal('0.01'))

    snapshot = {
        'policy_name': incentive_policy.name,
        'is_demo_policy': incentive_policy.is_demo_policy,
        'calculation_mode': incentive_policy.calculation_mode,
        'min_eligibility_score': str(incentive_policy.min_eligibility_score),
        'max_eligible_amount': str(max_eligible),
        'incentive_cap': str(cap),
        'performance_score': str(score),
        'payout_percentage': str(payout_pct),
        'calculated_incentive': str(amount),
    }

    with transaction.atomic():
        calc, _ = VariableCalculation.objects.update_or_create(
            evaluation=evaluation,
            defaults={
                'incentive_policy': incentive_policy,
                'performance_score': score,
                'max_eligible_amount': max_eligible,
                'payout_percentage': payout_pct,
                'calculated_incentive': amount,
                'calculation_mode': incentive_policy.calculation_mode,
                'policy_version': incentive_policy.version,
                'formula_snapshot': snapshot,
            },
        )
    return calc
