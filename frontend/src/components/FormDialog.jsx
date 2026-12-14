import { useEffect, useState } from 'react';
import {
  Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, FormGroup, FormLabel, Grid,
  MenuItem, Switch, TextField, Typography, useMediaQuery, Alert, CircularProgress,
} from '@mui/material';
import { errorMessage, fieldErrors } from '../services/api';

/**
 * Config-driven form dialog with client-side validation and server error display.
 * field: { name, label, type: text|number|email|select|date|datetime|textarea|switch|checkboxes, options:[{value,label}],
 *          required, placeholder, helper, min, max, step, sm (grid width), disabled, hidden }
 */
export default function FormDialog({ open, title, subtitle, fields, initial = {}, onClose, onSubmit, submitLabel = 'Save', maxWidth = 'sm', validate, children, onValuesChange }) {
  const fullScreen = useMediaQuery((t) => t.breakpoints.down('sm'));
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      const v = {};
      fields.forEach((f) => { v[f.name] = initial[f.name] ?? (f.type === 'switch' ? (f.default ?? true) : f.type === 'checkboxes' ? [] : (f.default ?? '')); });
      setValues(v); setErrors({}); setServerError(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => { if (open && onValuesChange) onValuesChange(values); /* eslint-disable-next-line */ }, [values]);

  const set = (name, val) => { setValues((v) => ({ ...v, [name]: val })); setErrors((e) => ({ ...e, [name]: undefined })); };

  const check = () => {
    const e = {};
    fields.forEach((f) => {
      if (f.hidden && f.hidden(values)) return;
      const v = values[f.name];
      if (f.required && (v === '' || v === null || v === undefined || (Array.isArray(v) && !v.length))) e[f.name] = `${f.label} is required`;
      if (f.type === 'number' && v !== '' && v !== null && v !== undefined) {
        if (Number.isNaN(Number(v))) e[f.name] = 'Enter a number';
        else if (f.min !== undefined && Number(v) < f.min) e[f.name] = `Must be at least ${f.min}`;
        else if (f.max !== undefined && Number(v) > f.max) e[f.name] = `Must be at most ${f.max}`;
      }
      if (f.type === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) e[f.name] = 'Enter a valid email address';
      if (f.pattern && v && !f.pattern.test(v)) e[f.name] = f.patternMessage || 'Invalid value';
    });
    Object.assign(e, validate ? validate(values) || {} : {});
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev?.preventDefault();
    if (!check()) return;
    const out = {};
    fields.forEach((f) => {
      let v = values[f.name];
      if (f.type === 'number') v = v === '' || v === null || v === undefined ? null : Number(v);
      if ((f.type === 'select' || f.type === 'date' || f.type === 'datetime') && v === '') v = null;
      out[f.name] = v;
    });
    setSaving(true); setServerError(null);
    try {
      await onSubmit(out);
    } catch (err) {
      setServerError(errorMessage(err));
      setErrors((e) => ({ ...e, ...fieldErrors(err) }));
    } finally { setSaving(false); }
  };

  const renderField = (f) => {
    if (f.hidden && f.hidden(values)) return null;
    const common = { label: f.label + (f.required ? ' *' : ''), value: values[f.name] ?? '', error: !!errors[f.name], helperText: errors[f.name] || f.helper, placeholder: f.placeholder, disabled: f.disabled, onChange: (e) => set(f.name, e.target.value) };
    let el;
    switch (f.type) {
      case 'select':
        el = <TextField select {...common}>{!f.required && <MenuItem value=""><em>None</em></MenuItem>}{(f.options || []).map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}</TextField>;
        break;
      case 'textarea': el = <TextField multiline minRows={2} {...common} />; break;
      case 'date': el = <TextField type="date" InputLabelProps={{ shrink: true }} {...common} inputProps={{ max: f.maxDate, min: f.minDate }} />; break;
      case 'datetime': el = <TextField type="datetime-local" InputLabelProps={{ shrink: true }} {...common} />; break;
      case 'number': el = <TextField type="number" inputProps={{ min: f.min, max: f.max, step: f.step || 'any', inputMode: 'decimal' }} {...common} />; break;
      case 'switch':
        el = <FormControlLabel control={<Switch checked={!!values[f.name]} onChange={(e) => set(f.name, e.target.checked)} disabled={f.disabled} />} label={<Box><Typography variant="body2">{f.label}</Typography>{f.helper && <Typography variant="caption" color="text.secondary">{f.helper}</Typography>}</Box>} />;
        break;
      case 'checkboxes':
        el = (
          <Box>
            <FormLabel sx={{ fontSize: 13, fontWeight: 600 }}>{f.label}</FormLabel>
            <FormGroup sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, mt: .5 }}>
              {f.options.map((o) => (
                <FormControlLabel key={o.value} control={<Checkbox size="small" checked={(values[f.name] || []).includes(o.value)}
                  onChange={(e) => set(f.name, e.target.checked ? [...(values[f.name] || []), o.value] : (values[f.name] || []).filter((x) => x !== o.value))} />}
                  label={<Typography variant="body2">{o.label}</Typography>} />
              ))}
            </FormGroup>
            {errors[f.name] && <Typography variant="caption" color="error">{errors[f.name]}</Typography>}
          </Box>
        );
        break;
      default: el = <TextField type={f.type === 'email' ? 'email' : f.type === 'password' ? 'password' : 'text'} {...common} />;
    }
    return <Grid item xs={12} sm={f.sm || 12} key={f.name}>{el}</Grid>;
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth={maxWidth} fullWidth fullScreen={fullScreen}>
      <form onSubmit={submit} noValidate>
        <DialogTitle sx={{ fontWeight: 700, pb: subtitle ? .5 : 1 }}>{title}</DialogTitle>
        {subtitle && <Typography variant="body2" color="text.secondary" sx={{ px: 3, mb: 1 }}>{subtitle}</Typography>}
        <DialogContent dividers>
          {serverError && <Alert severity="error" sx={{ mb: 2 }}>{serverError}</Alert>}
          {children}
          <Grid container spacing={2}>{fields.map(renderField)}</Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 1.5 }}>
          <Button onClick={onClose} color="inherit" disabled={saving}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={saving} startIcon={saving ? <CircularProgress size={16} color="inherit" /> : null}>{submitLabel}</Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
