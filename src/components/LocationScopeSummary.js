import {Alert, Chip, Stack, Typography} from "@mui/material";
import useI18n from "@/hooks/useI18n";
import {effectiveStudios} from "@/constants/locationScope.mjs";

export default function LocationScopeSummary({data, studios, globalAccess = false}) {
    const {t} = useI18n();
    const effective = effectiveStudios({siteIds: data.allowed_sites || [], studioIds: data.allowed_studios || [], studios});
    return <Stack spacing={1} sx={{my: 2}}>
        <Typography variant="h6">{t("access.scopePreview")}</Typography>
        <Alert severity="info">{t(globalAccess ? "access.globalScopeHelp" : "access.locationHelp")}</Alert>
        {!globalAccess && <Stack direction="row" useFlexGap flexWrap="wrap" gap={1}>
            {effective.length ? effective.map(studio => <Chip key={studio.id}
                label={`${studio.site_name || ""} — ${studio.name}`} />) : <Typography>{t("access.noStudios")}</Typography>}
        </Stack>}
    </Stack>;
}
