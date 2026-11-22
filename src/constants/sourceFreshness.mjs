export function sourceChanged(baseline,current) {
    return Boolean(baseline?.needs_refresh || baseline?.version && current?.version && baseline.version!==current.version);
}
