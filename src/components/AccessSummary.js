import { Alert, Chip, Stack, Typography } from "@mui/material";
import useI18n from "@/hooks/useI18n";
import { capabilityNames } from "@/constants/accessCapabilities";

export default function AccessSummary({ access, preview = false }) {
    const { t } = useI18n();
    const granted = capabilityNames.filter(name => access?.capabilities?.[name]);
    const blocked = Object.entries(access?.blocked_capabilities || {});
    const sources = (name) => (access?.capability_sources?.[name] || []).map(source =>
        source === "user" ? t("access.sourceDirect") : source === "superuser" ? t("access.sourceSuper") :
        source.startsWith("group:") ? `${t("access.sourceGroup")}: ${source.slice(6)}` : t("access.sourceLegacy")).join(", ");
    return <Stack spacing={1} sx={{ my: 2 }}>
        <Alert severity="info">{t("access.effectiveHelp")}</Alert>
        <Alert severity="info">{t("access.phase12Help")}</Alert>
        {access && <>
            <Typography variant="h6">{t(preview ? "access.preview" : "access.effective")}</Typography>
            {granted.length ? granted.map(name => <Chip key={name} variant="outlined"
                sx={{ height: "auto", py: 0.5, "& .MuiChip-label": { whiteSpace: "normal" } }}
                label={`${t(`access.${name}`)}${sources(name) ? ` — ${sources(name)}` : ""}`} />)
                : <Typography>{t("access.none")}</Typography>}
            {blocked.map(([name, req]) => <Alert severity="warning" key={name}>
                <strong>{t(`access.${name}`)}</strong> — {t("access.blocked")}{sources(name) ? ` (${sources(name)})` : ""}
                {req.inactive && <div>{t("access.inactive")}</div>}
                {req.all_of?.length > 0 && <div>{t("access.requires")}: {req.all_of.map(n => t(`access.${n}`)).join(", ")}</div>}
                {req.any_of?.length > 0 && <div>{t("access.requiresAny")}: {req.any_of.map(n => t(`access.${n}`)).join(", ")}</div>}
            </Alert>)}
        </>}
    </Stack>;
}
