import { useState } from 'react';
import { Alert, Box, MenuItem, Stack, TextField, Typography } from '@mui/material';
import useI18n from '@/hooks/useI18n';
import { formatMoney } from '@/utils/formatMoney';

// These are entry shortcuts, not an inference about the company's tax eligibility.
export default function ExpenseTaxFields({ values, onChange, disabled, country, summary, currency }) {
    const { language } = useI18n();
    const txt = (en, es) => language === 'es' ? es : en;
    const rates = country === 'ES' ? [21, 10] : country === 'DO' ? [18] : [21, 18, 10];
    const [custom, setCustom] = useState(false);
    const mode = values.tax_mode || 'unknown';
    const selection = mode === 'rate' ? !custom && rates.includes(Number(values.tax_rate)) ? `rate:${Number(values.tax_rate)}` : 'custom' : mode;
    const choose = (value) => {
        setCustom(value === 'custom');
        onChange({ tax_mode: value.startsWith('rate:') || value === 'custom' ? 'rate' : value,
            tax_rate: value.startsWith('rate:') ? value.slice(5) : null, tax_manual_amount: null, tax_credit_override:null });
    };
    return <Stack spacing={1.5} sx={{ pt: 1 }}>
        <Typography variant="subtitle2">{txt('Expense tax', 'Impuestos del gasto')}</Typography>
        <Typography variant="body2" color="text.secondary">{txt('The expense total already includes tax. This does not determine whether tax can be recovered.', 'El total del gasto ya incluye impuestos. Esto no determina si el impuesto es deducible.')}</Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
            <TextField select fullWidth label={txt('Tax included in total', 'Impuesto incluido en el total')} value={selection} disabled={disabled} onChange={e => choose(e.target.value)}>
                <MenuItem value="unknown">{txt('Not specified', 'Sin especificar')}</MenuItem>
                <MenuItem value="no_tax">{txt('No tax', 'Sin impuesto')}</MenuItem>
                {rates.map(rate => <MenuItem key={rate} value={`rate:${rate}`}>{rate}%</MenuItem>)}
                <MenuItem value="custom">{txt('Other percentage', 'Otro porcentaje')}</MenuItem>
                <MenuItem value="manual">{txt('Enter tax amount manually', 'Introducir importe del impuesto')}</MenuItem>
            </TextField>
            {mode === 'rate' && selection === 'custom' && <TextField label={txt('Tax percentage', 'Porcentaje del impuesto')} value={values.tax_rate ?? ''} disabled={disabled} inputProps={{ inputMode: 'decimal' }} onChange={e => onChange({ tax_rate: e.target.value || null })} helperText={txt('For example: 21 for 21%', 'Por ejemplo: 21 para el 21%')} />}
            {mode === 'manual' && <TextField label={txt('Tax amount included', 'Importe del impuesto incluido')} value={values.tax_manual_amount ?? ''} disabled={disabled} inputProps={{ inputMode: 'decimal' }} onChange={e => onChange({ tax_manual_amount: e.target.value || null })} helperText={txt('Use for mixed rates or invoice rounding.', 'Para tipos mixtos o redondeos de la factura.')} />}
        </Box>
        {values.tax_origin === 'historical_default' && <Typography variant="caption" color="text.secondary">{txt('Tax percentage set by the historical company setup; adjust exceptions as needed.','Porcentaje aplicado por la configuración histórica; ajusta las excepciones si corresponde.')}</Typography>}
        {values.tax_origin === 'company_default' && <Typography variant="caption" color="text.secondary">{txt('Tax percentage estimated from the company default; adjust it if needed.', 'Porcentaje estimado según el valor predeterminado de la empresa; ajústalo si corresponde.')}</Typography>}
        <Box component="details"><Typography component="summary" variant="body2" sx={{cursor:'pointer'}}>{txt('Credit exception (optional)','Excepción de crédito (opcional)')}</Typography><TextField size="small" sx={{mt:1}} label={txt('Amount available to offset','Importe disponible para compensar')} value={values.tax_credit_override ?? ''} disabled={disabled || mode==='unknown' || mode==='no_tax'} inputProps={{inputMode:'decimal'}} onChange={e=>onChange({tax_credit_override:e.target.value||null})} helperText={txt('Leave empty to use the configured credit rule. Enter 0 to treat this expense tax as cost.','Deja vacío para usar la regla configurada. Introduce 0 para llevar este impuesto al costo.')} /></Box>
        {summary?.status === 'complete' ? <Typography variant="body2">{txt('Saved breakdown', 'Desglose guardado')}: {txt('Net', 'Neto')} {formatMoney(summary.net)} · {txt('Tax', 'Impuesto')} {formatMoney(summary.tax)} · {txt('Total', 'Total')} {formatMoney(summary.gross)} {currency}</Typography> : summary?.status === 'invalid' ? <Alert severity="warning">{txt('The saved tax amount is inconsistent with the current expense total. Correct the tax information before using net results.', 'El impuesto guardado no coincide con el total actual. Corrige los impuestos antes de utilizar resultados netos.')}</Alert> : <Typography variant="caption" color="text.secondary">{txt('Net and tax amounts are calculated when saved. Unspecified tax stays pending for financial analysis.', 'El neto y el impuesto se calculan al guardar. Los impuestos sin especificar quedan pendientes para el análisis financiero.')}</Typography>}
    </Stack>;
}
