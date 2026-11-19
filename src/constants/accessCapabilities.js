import { capabilityCategories } from "./capabilityCatalog.mjs";
export { capabilityCategories, capabilityRequirements, evaluateCapabilities, previewUserAccess } from "./capabilityCatalog.mjs";
export const operationalCapabilityNames = capabilityCategories.operational;
export const financeCapabilityNames = capabilityCategories.finance;
export const featureCapabilityNames = [...capabilityCategories.clients, ...capabilityCategories.dashboards, ...capabilityCategories.followup];
export const capabilityNames = Object.values(capabilityCategories).flat();
export const emptyFinanceCapabilities = Object.fromEntries(financeCapabilityNames.map(n => [n, false]));
export const emptyFeatureCapabilities = Object.fromEntries(featureCapabilityNames.map(n => [n, false]));
export const capabilityFormFields = (t) => Object.entries(capabilityCategories).flatMap(([category, names]) => [
    {name: `capability_heading_${category}`, type: "heading", label: t(`access.category.${category}`)},
    ...names.map(name => ({label: t(`access.${name}`), name, type: "boolean"})),
]);
export const financeCapabilityValues = data => Object.fromEntries(financeCapabilityNames.map(n => [n, Boolean(data[n])]));
export const featureCapabilityValues = data => Object.fromEntries(featureCapabilityNames.map(n => [n, Boolean(data[n])]));
