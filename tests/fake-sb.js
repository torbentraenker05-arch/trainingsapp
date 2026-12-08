// Platzhalter für supabase-js im Browser-Test: angemeldeter Testnutzer, leere Datenbank, Schreiben klappt immer
function q() {
  const api = {
    select() { return api; }, in() { return api; }, gt() { return api; }, order() { return api; }, range() { return api; }, eq() { return api; }, lt() { return api; },
    maybeSingle() { return Promise.resolve({ data: null, error: null }); },
    single() { return Promise.resolve({ data: null, error: null }); },
    upsert() { return Promise.resolve({ error: null }); },
    then(res, rej) { return Promise.resolve({ data: [], error: null }).then(res, rej); },
  };
  return api;
}
export function createClient() {
  return {
    from: q,
    auth: {
      getSession: async () => ({ data: { session: { user: { id: "u1", email: "test@example.de" }, access_token: "x" } } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signOut: async () => {},
    },
  };
}
