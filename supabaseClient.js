const SUPABASE_URL = 'https://fnleamrpjntogmmizsyz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_na82JnSONVX4jS7nZ0DLSw_TqgtbOOS';

const headers = {
  apikey: SUPABASE_KEY,
  'Content-Type': 'application/json',
  Prefer: 'resolution=merge-duplicates,return=representation',
};

export const supabase = {
  from(table) {
    const query = {
      _cols: '*',
      _eq: null,
      _order: null,
      _single: false,

      select(cols = '*') {
        query._cols = cols;
        return query;
      },
      eq(col, val) {
        query._eq = { col, val };
        return query;
      },
      order(col, { ascending = true } = {}) {
        query._order = { col, asc: ascending };
        return query;
      },
      single() {
        query._single = true;
        return query;
      },
      then(resolve, reject) {
        (async () => {
          try {
            let url = `${SUPABASE_URL}/rest/v1/${table}?select=${encodeURIComponent(query._cols)}`;
            if (query._eq) {
              url += `&${query._eq.col}=eq.${encodeURIComponent(query._eq.val)}`;
            }
            if (query._order) {
              url += `&order=${query._order.col}.${query._order.asc ? 'asc' : 'desc'}`;
            }
            const res = await fetch(url, { method: 'GET', headers });
            const text = await res.text();
            let json = null;
            try {
              json = text ? JSON.parse(text) : null;
            } catch (e) {
              return resolve({
                data: null,
                error: { message: `Invalid JSON (HTTP ${res.status})` },
              });
            }
            if (!res.ok) {
              return resolve({
                data: null,
                error: { message: json?.message || json?.hint || `HTTP ${res.status}` },
              });
            }
            return resolve({
              data: query._single ? (Array.isArray(json) ? json[0] || null : json) : json,
              error: null,
            });
          } catch (err) {
            return resolve({ data: null, error: { message: err.message } });
          }
        })().catch(reject);
      },
      async upsert(rows) {
        try {
          const payload = Array.isArray(rows) ? rows : [rows];
          const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
            method: 'POST',
            headers,
            body: JSON.stringify(payload),
          });
          const text = await res.text();
          const json = text ? JSON.parse(text) : null;
          if (!res.ok) {
            return { data: null, error: { message: json?.message || `HTTP ${res.status}` } };
          }
          return { data: json, error: null };
        } catch (err) {
          return { data: null, error: { message: err.message } };
        }
      },
      delete() {
        return {
          async in(col, ids) {
            try {
              const list = `(${ids.map((id) => `"${id}"`).join(',')})`;
              const res = await fetch(
                `${SUPABASE_URL}/rest/v1/${table}?${col}=in.${encodeURIComponent(list)}`,
                { method: 'DELETE', headers }
              );
              return { error: res.ok ? null : { message: `HTTP ${res.status}` } };
            } catch (err) {
              return { error: { message: err.message } };
            }
          },
        };
      },
    };
    return query;
  },

  channel() {
    const sub = {
      on() { return sub; },
      subscribe() { return sub; },
    };
    return sub;
  },

  removeChannel() {},
};
