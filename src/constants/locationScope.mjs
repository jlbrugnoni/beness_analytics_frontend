export function effectiveStudios({siteIds = [], studioIds = [], studios = []} = {}) {
    const sites = new Set(siteIds.map(String)), selected = new Set(studioIds.map(String));
    return studios.filter(studio => sites.has(String(studio.site)) || selected.has(String(studio.id)));
}

export function normalizeLocationFilters(filters, access) {
    if (!access?.location_scope || access.location_scope.has_global_access) return filters;
    const studios = access.effective_allowed_studios || [];
    const sites = access.allowed_sites || [];
    let site = String(filters.site || ''), studio = String(filters.studio || '');
    if (site && !sites.some(s => String(s.id) === site)) site = '';
    let selected = studios.find(s => String(s.id) === studio);
    if (!selected) studio = '';
    if (selected && site && String(selected.site) !== site) studio = '';
    if (!studio && studios.length === 1) {
        selected = studios[0]; studio = String(selected.id); site = String(selected.site);
    }
    return site === String(filters.site || '') && studio === String(filters.studio || '')
        ? filters : {...filters, site, studio};
}
