import { Autocomplete, TextField } from '@mui/material';

/** Searchable dropdown (good for long product / customer lists on mobile). */
export default function SelectField({ label, value, onChange, options, getLabel = (o) => o.label, required, error, helperText, disabled, placeholder, sx }) {
  const selected = options.find((o) => String(o.value) === String(value)) || null;
  return (
    <Autocomplete
      options={options}
      value={selected}
      disabled={disabled}
      onChange={(_, o) => onChange(o ? o.value : '')}
      getOptionLabel={getLabel}
      isOptionEqualToValue={(a, b) => a.value === b.value}
      renderInput={(p) => <TextField {...p} label={label + (required ? ' *' : '')} error={error} helperText={helperText} placeholder={placeholder} />}
      sx={sx}
      size="small"
      fullWidth
    />
  );
}
