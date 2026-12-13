import { useCallback, useEffect, useState } from 'react';

// Carrega dados da API e permite recarregar depois de uma alteração.
export function useLoad(fetcher) {
  const [state, setState] = useState({ data: null, error: '', loading: true });
  const reload = useCallback(() => {
    setState((s) => ({ ...s, loading: true }));
    return fetcher()
      .then((data) => setState({ data, error: '', loading: false }))
      .catch((e) => setState({ data: null, error: e.message, loading: false }));
  }, [fetcher]);
  useEffect(() => { reload(); }, [reload]);
  return { ...state, reload };
}
