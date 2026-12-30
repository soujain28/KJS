const SUPABASE_URL = 'https://fnleamrpjntogmmizsyz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_na82JnSONVX4jS7nZ0DLSw_TqgtbOOS';

const headers = {
  apikey: SUPABASE_KEY,
  'Content-Type': 'application/json',
  Prefer: 'resolution=merge-duplicates,return=representation',
};

export const supabase = {
  from(table) {
    return {
      async select(columns = '*', options = {}) {
        try {
          let url = `${SUPABASE_URL}/rest/v1/${table}?select=${encodeURIComponent(columns)}`;
          if (options.eq) {
            url += `&${options.eq.col}=eq.${encodeURIComponent(options.eq.val)}`;
          }
          if (options.order) {
            url += `&order=${options.order.col}.${options.order.asc ? 'asc' : 'desc'}`;
          }
          const res = await fetch(url, { method: 'GET', headers });
          const json = await res.json();
          if (!res.ok) return { data: null, error: json };
          return { data: options.single ? json[0] || null : json, error: null };
        } catch (err) {
          return { data: null, error: { message: err.message } };
        }
      },

      order(col, { ascending = true } = {}) {
        return this.select('*', { order: { col, asc: ascending } });
      },

      eq(col, val) {
        return {
          single: () => this.select('*', { eq: { col, val }, single: true }),
        };
      },

      async upsert(rows) {
        try {
          const payload = Array.isArray(rows) ? rows : [rows];
          const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
            method: 'POST',
            headers,
            body: JSON.stringify(payload),
          });
          const json = await res.json();
          if (!res.ok) return { data: null, error: json };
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
              return { error: res.ok ? null : await res.json() };
            } catch (err) {
              return { error: { message: err.message } };
            }
          },
        };
      },
    };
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
