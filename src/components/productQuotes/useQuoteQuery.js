import { useEffect, useState } from "react";

export default function useQuoteQuery(api, method, ...args) {
  const key = JSON.stringify(args);
  const [state, setState] = useState({});
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    if (!method) return undefined;
    const controller = new AbortController();
    api[method](...JSON.parse(key), controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ api, method, key, revision, data });
    }).catch(error => {
      if (!controller.signal.aborted) setState({ api, method, key, revision, error });
    });
    return () => controller.abort();
  }, [api, method, key, revision]);

  const current = state.api === api && state.method === method && state.key === key && state.revision === revision;
  return { data: current ? state.data : undefined, error: current ? state.error : undefined,
    loading: Boolean(method) && !current, refresh: () => setRevision(value => value + 1) };
}
