import {useEffect} from "react";
import useAccess from "./useAccess";
import {normalizeLocationFilters} from "@/constants/locationScope.mjs";

export default function useScopedLocationFilters({filters, setFilters, appliedFilters, setAppliedFilters, onNormalize}) {
    const access = useAccess();
    useEffect(() => {
        const next = normalizeLocationFilters(filters, access);
        let changed = next !== filters;
        if (changed) setFilters(next);
        if (appliedFilters && setAppliedFilters) {
            const applied = normalizeLocationFilters(appliedFilters, access);
            if (applied !== appliedFilters) {setAppliedFilters(applied); changed = true;}
        }
        if (changed) onNormalize?.();
    }, [access, filters, setFilters, appliedFilters, setAppliedFilters, onNormalize]);
}
