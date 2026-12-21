/**
 * Decisions the run remembers. The player doesn't see them until the retro. A flag counts how
 * many times it was set: "you_bottleneck" set three times is one of the endings.
 */
export const FLAGS = [
  // Week 1
  'linh_heard',
  'linh_flight_risk',
  'linh_bypassed',
  'linh_called_out',
  'linh_pinged',
  'linh_load_up',
  'minh_owns_payments',
  'payments_reviewed',
  'minh_promised',
  'sync_risk_fixed',
  'sync_risk_parked',
  'trang_voice',
  'date_promised',
  'sarah_trusts_range',
  'sarah_waiting',
  'sarah_priority_known',
  'status_light',
  'nam_weekly',
  'huy_coached',
  'huy_shaken',
  // Week 2
  'huy_mentored',
  'linh_promised',
  'huy_clear',
  'huy_vague',
  'you_bottleneck',
  'conflict_resolved',
  'conflict_festering',
  'scope_added',
  'scope_swapped',
  'scope_estimated',
  'sarah_escalated',
  'focus_protected',
  'minh_feedback',
  'minh_coached',
  // Week 3
  'incident_handled',
  'promise_broken',
  'recovery_plan',
  'sarah_ally',
  'linh_stays',
  'linh_leaves',
  'linh_leaves_after',
  'scope_cut',
  'crunch_normalised',
  'trang_presents',
] as const;

export type Flag = (typeof FLAGS)[number];
