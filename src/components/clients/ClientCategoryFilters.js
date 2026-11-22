import {Box,Button,Chip,Stack,Typography} from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import {ACTIVITIES,categoryOptions,categoryLabel} from '@/constants/clientOverview.mjs';

export default function ClientCategoryFilters({view,data,onChange,t,language}) {
    const expanded=view.segment==='members' && view.category==='not_renewed';
    return <Box>
        <Box role="group" aria-label={t('overview.category')} sx={{display:'flex',flexWrap:'wrap',columnGap:1,px:2,borderBottom:'1px solid',borderColor:'divider'}}>
            {['all',...categoryOptions(view.segment,data?.category_summary?.categories,view.category)].map(category=>{
                const selected=view.category===category,count=category==='all'?data?.category_summary?.total:data?.category_summary?.categories[category];
                return <Button key={category} disabled={!data} aria-pressed={selected} onClick={()=>onChange({category,...(view.segment==='members'?{activity:'all'}:{})})}
                    sx={{textTransform:'none',borderRadius:0,py:1.75,px:1,color:selected?'primary.main':'text.secondary',borderBottom:'2px solid',borderColor:selected?'primary.main':'transparent',fontWeight:selected?700:400,gap:1}}>
                    {categoryLabel(view.segment,category,t)}
                    <Box component="span" sx={{fontSize:12,fontWeight:600,bgcolor:selected?'primary.main':'action.hover',color:selected?'primary.contrastText':'text.secondary',borderRadius:1,px:0.75,minWidth:18}}>{count?.toLocaleString(language) ?? '—'}</Box>
                </Button>;
            })}
        </Box>
        {expanded && <Stack direction={{xs:'column',sm:'row'}} alignItems={{xs:'flex-start',sm:'center'}} gap={1.5} sx={{px:3,py:1.5,borderBottom:'1px solid',borderColor:'divider'}}>
            <Stack direction="row" alignItems="center" gap={0.5} sx={{color:'text.secondary',flexShrink:0}}><Typography variant="body2" fontWeight={600}>{t('overview.nav.abandoned')}</Typography><ChevronRightIcon fontSize="small" /></Stack>
            <Box role="group" aria-label={t('overview.category.not_renewed')} sx={{display:'flex',flexWrap:'wrap',gap:1}}>
                {ACTIVITIES.map(activity=><Chip key={activity} clickable disabled={!data} aria-pressed={view.activity===activity} color={view.activity===activity?'primary':'default'} variant={view.activity===activity?'filled':'outlined'}
                    label={`${t(`overview.short.${activity}`)} · ${data?.category_summary?.not_renewed_activity?.[activity] ?? '—'}`}
                    onClick={()=>onChange({category:'not_renewed',activity:view.activity===activity?'all':activity})} />)}
            </Box>
        </Stack>}
    </Box>;
}
