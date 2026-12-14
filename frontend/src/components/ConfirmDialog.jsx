import { useState } from 'react';
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField, Typography } from '@mui/material';

export default function ConfirmDialog({ open, title = 'Are you sure?', message, confirmLabel = 'Confirm', color = 'primary', withInput, inputLabel = 'Reason', inputRequired = true, onCancel, onConfirm }) {
  const [value, setValue] = useState('');
  const invalid = withInput && inputRequired && !value.trim();
  return (
    <Dialog open={open} onClose={onCancel} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>{title}</DialogTitle>
      <DialogContent>
        {message && <Typography variant="body2" color="text.secondary" sx={{ mb: withInput ? 2 : 0 }}>{message}</Typography>}
        {withInput && <TextField autoFocus multiline minRows={2} label={inputLabel} value={value} onChange={(e) => setValue(e.target.value)} placeholder="Type the reason…" />}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onCancel} color="inherit">Cancel</Button>
        <Button variant="contained" color={color} disabled={invalid} onClick={() => onConfirm(value.trim())}>{confirmLabel}</Button>
      </DialogActions>
    </Dialog>
  );
}
