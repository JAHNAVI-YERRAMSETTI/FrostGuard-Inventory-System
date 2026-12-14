import { useCallback, useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog';

/** const [confirm, dialog] = useConfirm(); await confirm({title, message}) -> true/false (or {value} when withInput) */
export default function useConfirm() {
  const [state, setState] = useState(null);
  const confirm = useCallback((opts) => new Promise((resolve) => setState({ ...opts, resolve })), []);
  const close = (result) => { state?.resolve(result); setState(null); };
  const dialog = state ? (
    <ConfirmDialog open {...state} onCancel={() => close(false)} onConfirm={(v) => close(state.withInput ? { value: v } : true)} />
  ) : null;
  return [confirm, dialog];
}
