import {Box, Typography, useMediaQuery} from '@mui/material';

export default function ResponsiveDisclosure({label,children,breakpoint=767}) {
    const compact=useMediaQuery(`(max-width:${breakpoint}px)`);
    if(!compact)return <>{children}</>;
    return <Box component="details" sx={{minWidth:0,border:'1px solid',borderColor:'divider',borderRadius:1,bgcolor:'background.paper'}}>
        <Typography component="summary" sx={{p:1.5,cursor:'pointer',minHeight:48,fontWeight:600}}>{label}</Typography>
        <Box sx={{p:1.5,display:'grid',gap:1.5,minWidth:0}}>{children}</Box>
    </Box>;
}
