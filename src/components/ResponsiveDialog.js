import Dialog from '@mui/material/Dialog';
import useMediaQuery from '@mui/material/useMediaQuery';

export default function ResponsiveDialog(props) {
    const phone=useMediaQuery('(max-width:599px)');
    return <Dialog fullScreen={phone} {...props} />;
}
