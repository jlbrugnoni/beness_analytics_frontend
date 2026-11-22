export const capabilityCategories = {
  "operational": [
    "can_view_money",
    "can_upload_data",
    "can_edit_data",
    "can_reset_data",
    "can_manage_users",
    "can_view_admin_logs"
  ],
  "finance": [
    "can_view_finance",
    "can_import_finance",
    "can_import_finance_migration",
    "can_reopen_finance",
    "can_edit_finance",
    "can_manage_finance_settings",
    "can_close_finance_periods",
    "can_export_finance",
    "can_view_finance_bank_accounts",
    "can_view_sensitive_finance"
  ],
  "clients": [
    "can_view_schedule",
    "can_view_data",
    "can_view_manual",

    "can_view_client_dashboard",
    "can_view_client_profiles",
    "can_export_client_data"
  ],
  "dashboards": [
    "can_view_monthly_dashboard",
    "can_view_weekly_dashboard",
    "can_view_attendance_dashboard",
    "can_view_occupancy_dashboard",
    "can_view_retention_dashboard",
    "can_view_conversion_dashboard",
    "can_view_revenue_dashboard",
    "can_view_client_rankings",
    "can_view_weekly_report"
  ],
  "followup": [
    "can_view_followup_cases",
    "can_view_client_interactions",
    "can_contact_clients",
    "can_view_other_cases",
    "can_record_other_case_interactions",
    "can_manage_other_case_activities",
    "can_create_followup_cases",
    "can_claim_followup_cases",
    "can_assign_followup_cases",
    "can_transfer_followup_cases",
    "can_close_own_followup_cases",
    "can_close_other_followup_cases",
    "can_reopen_followup_cases",
    "can_close_do_not_contact_cases",
    "can_remove_do_not_contact",
    "can_view_cross_studio_confirmation",
    "can_update_followup_reason",
    "can_manage_followup_settings"
  ]
};
export const capabilityRequirements = {
  "can_export_client_data": {
    "all_of": [
      "can_view_client_dashboard"
    ],
    "any_of": []
  },
  "can_view_revenue_dashboard": {
    "all_of": [
      "can_view_money"
    ],
    "any_of": []
  },
  "can_view_followup_cases": {
    "all_of": [
      "can_view_client_profiles"
    ],
    "any_of": []
  },
  "can_view_client_interactions": {
    "all_of": [
      "can_view_client_profiles"
    ],
    "any_of": []
  },
  "can_remove_do_not_contact": {
    "all_of": [
      "can_view_client_profiles"
    ],
    "any_of": []
  },
  "can_contact_clients": {
    "all_of": [
      "can_view_followup_cases",
      "can_view_client_interactions"
    ],
    "any_of": []
  },
  "can_view_other_cases": {
    "all_of": [
      "can_view_followup_cases"
    ],
    "any_of": []
  },
  "can_record_other_case_interactions": {
    "all_of": [
      "can_contact_clients",
      "can_view_other_cases"
    ],
    "any_of": []
  },
  "can_update_followup_reason": {"all_of": ["can_view_followup_cases"], "any_of": []},
  "can_manage_other_case_activities": {
    "all_of": [
      "can_view_other_cases"
    ],
    "any_of": []
  },
  "can_create_followup_cases": {
    "all_of": [
      "can_view_client_dashboard",
      "can_view_followup_cases"
    ],
    "any_of": []
  },
  "can_claim_followup_cases": {
    "all_of": [
      "can_contact_clients"
    ],
    "any_of": []
  },
  "can_assign_followup_cases": {
    "all_of": [
      "can_view_followup_cases"
    ],
    "any_of": []
  },
  "can_transfer_followup_cases": {
    "all_of": [
      "can_view_followup_cases"
    ],
    "any_of": []
  },
  "can_close_own_followup_cases": {
    "all_of": [
      "can_view_followup_cases"
    ],
    "any_of": []
  },
  "can_close_other_followup_cases": {
    "all_of": [
      "can_view_followup_cases"
    ],
    "any_of": []
  },
  "can_reopen_followup_cases": {
    "all_of": [
      "can_view_followup_cases"
    ],
    "any_of": []
  },
  "can_view_cross_studio_confirmation": {
    "all_of": [
      "can_view_followup_cases"
    ],
    "any_of": []
  },
  "can_close_do_not_contact_cases": {
    "all_of": [
      "can_view_followup_cases"
    ],
    "any_of": [
      "can_close_own_followup_cases",
      "can_close_other_followup_cases"
    ]
  }
};
export function evaluateCapabilities(granted, active = true) {
    const capabilities = {}, blocked_capabilities = {};
    const resolve = (name) => {
        if (name in capabilities) return capabilities[name];
        const req = capabilityRequirements[name] || {};
        return capabilities[name] = Boolean(active && granted[name] &&
            (req.all_of || []).every(resolve) && (!(req.any_of || []).length || req.any_of.some(resolve)));
    };
    Object.values(capabilityCategories).flat().forEach(resolve);
    Object.keys(capabilities).forEach((name) => {
        if (granted[name] && !capabilities[name]) {
            const req = capabilityRequirements[name] || {};
            blocked_capabilities[name] = { inactive: !active,
                all_of: (req.all_of || []).filter(n => !capabilities[n]),
                any_of: (req.any_of || []).some(n => capabilities[n]) ? [] : (req.any_of || []) };
        }
    });
    return { capabilities, granted_capabilities: granted, blocked_capabilities };
}
export function previewUserAccess(direct, groups, {superuser = false, active = true} = {}) {
    const granted = {}, capability_sources = {};
    Object.values(capabilityCategories).flat().forEach(name => {
        const sources = groups.filter(g => g.capabilities?.[name] ||
            (g.name === "Admin" && capabilityCategories.operational.includes(name))).map(g => `group:${g.name}`);
        if (direct[name]) sources.push("user");
        if (superuser) sources.push("superuser");
        granted[name] = sources.length > 0;
        capability_sources[name] = sources;
    });
    return {...evaluateCapabilities(granted, active), capability_sources};
}
