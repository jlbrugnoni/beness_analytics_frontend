import {capabilityCategories} from "./capabilityCatalog.mjs";
export const analyticsRoutes = {
    "/dashboard/studio-performance": {capability: "can_view_monthly_dashboard"},
    "/follow-ups": {capability: "can_view_followup_cases"},
    "/dashboard/monthly": {capability: "can_view_monthly_dashboard"},
    "/dashboard/weekly-report": {capability: "can_view_weekly_report"},
    "/dashboard/weekly": {capability: "can_view_weekly_dashboard"},
    "/dashboard/attendance": {capability: "can_view_attendance_dashboard"},
    "/dashboard/occupancy": {capability: "can_view_occupancy_dashboard"},
    "/dashboard/retention": {capability: "can_view_retention_dashboard"},
    "/dashboard/conversion": {capability: "can_view_conversion_dashboard"},
    "/dashboard/revenue": {capability: "can_view_revenue_dashboard"},
    "/dashboard/top-clients": {capability: "can_view_client_rankings"},
    "/dashboard": {anyCapabilities: capabilityCategories.dashboards},
    "/clients/directory": {capability: "can_view_client_dashboard"},
    "/clients/[id]": {capability: "can_view_client_profiles"},
    "/clients": {capability: "can_view_client_dashboard"},
    "/retention": {allCapabilities: ["can_view_retention_dashboard", "can_view_client_profiles"]},
};
export function analyticsRequirement(path) {
    const clean = path.split("?")[0];
    if (clean === "/clients/directory" || clean === "/clients/directory/") return analyticsRoutes["/clients/directory"];
    if (/^\/clients\/[^/]+\/?$/.test(clean)) return analyticsRoutes["/clients/[id]"];
    const key = Object.keys(analyticsRoutes).sort((a,b)=>b.length-a.length)
        .find(key => clean === key || clean.startsWith(key + "/"));
    return key ? analyticsRoutes[key] : null;
}
export function meetsCapabilityRequirement(requirement, capabilities = {}) {
    if (!requirement) return true;
    if (requirement.allCapabilities) return requirement.allCapabilities.every(n => capabilities[n]);
    if (requirement.anyCapabilities) return requirement.anyCapabilities.some(n => capabilities[n]);
    return !requirement.capability || Boolean(capabilities[requirement.capability]);
}
export const canOpenAnalyticsRoute = (path, capabilities) => meetsCapabilityRequirement(analyticsRequirement(path), capabilities);
