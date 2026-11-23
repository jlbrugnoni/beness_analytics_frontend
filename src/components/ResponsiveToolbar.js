import {Children} from 'react';
import {Box, Paper, useMediaQuery} from '@mui/material';
import useI18n from '@/hooks/useI18n';
import styles from '@/styles/mobile.module.css';

// Keep period navigation visible and mount just one copy of the filters.
export default function ResponsiveToolbar({children,style,...props}) {
    const {t}=useI18n();
    const compact=useMediaQuery('(max-width:1199px)');
    const items=Children.toArray(children);
    return <Paper {...props} className={styles.toolbar} style={{...style,position:undefined}}>
        {items[0]}
        {compact?<details className={styles.filterDisclosure}>
            <summary>{t('responsive.filters')}</summary>
            <Box sx={{display:'grid',gap:1.5,minWidth:0,pt:1}}>{items.slice(1)}</Box>
        </details>:<Box sx={{display:'grid',gap:1,minWidth:0}}>{items.slice(1)}</Box>}
    </Paper>;
}
