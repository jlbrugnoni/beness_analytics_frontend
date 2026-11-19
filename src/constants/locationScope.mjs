export function effectiveStudios({siteIds = [], studioIds = [], studios = []} = {}) {
    const sites = new Set(siteIds.map(String)), selected = new Set(studioIds.map(String));
    return studios.filter(studio => sites.has(String(studio.site)) || selected.has(String(studio.id)));
}
