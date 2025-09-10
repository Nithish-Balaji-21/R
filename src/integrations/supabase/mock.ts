// Simple in-memory mock for hackathon demos
type TableRow = Record<string, any>;

const store: Record<string, TableRow[]> = {
  profiles: [],
  beneficiaries: [],
  distribution_centers: [
    {
      id: 'center-1',
      name: 'Main Ration Shop',
      address: '123 Market St',
      is_active: true,
      shop_status: 'open',
      special_announcements: 'Now open for booking',
      last_status_update: new Date().toISOString(),
      available_slots: 20,
      iot_enabled: false,
      delivery_service: true,
      voice_support: true,
      green_rating: 'B'
    }
  ],
  reward_points: [],
  delivery_requests: [],
  slot_booking_requests: [],
  notifications: [],
  voice_interactions: [],
  demand_predictions: [],
  green_credits: [],
  blockchain_records: [],
  policy_rules: [],
  ration_items: [
    { id: 'item-rice', name: 'Rice' },
    { id: 'item-wheat', name: 'Wheat' },
    { id: 'item-oil', name: 'Edible Oil' }
  ],
  iot_sensors: [],
  iot_sensor_readings: [],
  fraud_alerts: [],
  surplus_transfers: [],
  booking_requests: []
};

let currentUser: any = null;

const matchFilters = (rows: TableRow[], filters: Array<[string, any]>) => {
  return rows.filter(r => filters.every(([k, v]) => r[k] === v));
};

const makeSelect = (table: string) => ({
  _table: table,
  _filters: [] as Array<[string, any]>,
  _order: null as null | { key: string; asc: boolean },
  _limit: undefined as number | undefined,
  select() { return this; },
  eq(key: string, value: any) { this._filters.push([key, value]); return this; },
  order(key: string, opts: { ascending: boolean }) { this._order = { key, asc: opts.ascending }; return this; },
  limit(n: number) { this._limit = n; return this; },
  async maybeSingle() {
    const rows = matchFilters(store[this._table] || [], this._filters);
    const data = rows[0] ?? null;
    return { data, error: null };
  },
  async single() {
    const rows = matchFilters(store[this._table] || [], this._filters);
    if (!rows[0]) return { data: null, error: { message: 'not found' } };
    return { data: rows[0], error: null };
  },
  async then(resolve: any) { // allow await chaining like supabase
    let rows = matchFilters(store[this._table] || [], this._filters);
    if (this._order) {
      rows = rows.sort((a, b) => (a[this._order!.key] > b[this._order!.key] ? 1 : -1));
      if (!this._order.asc) rows.reverse();
    }
    if (typeof this._limit === 'number') rows = rows.slice(0, this._limit);
    resolve({ data: rows, error: null });
  }
});

const makeInsert = (table: string) => ({
  _table: table,
  _rows: [] as TableRow[],
  insert(row: TableRow | TableRow[]) { this._rows = Array.isArray(row) ? row : [row]; return this; },
  async select() { return { data: this._rows[0], error: null }; },
  async single() { return { data: this._rows[0], error: null }; },
  async then(resolve: any) {
    const rows = this._rows.map(r => ({ id: r.id || cryptoRandom(), created_at: new Date().toISOString(), ...r }));
    store[this._table] = [...(store[this._table] || []), ...rows];
    resolve({ data: rows, error: null });
  }
});

const makeUpdate = (table: string) => ({
  _table: table,
  _filters: [] as Array<[string, any]>,
  _updates: {} as TableRow,
  update(upd: TableRow) { this._updates = upd; return this; },
  eq(key: string, val: any) { this._filters.push([key, val]); return this; },
  async then(resolve: any) {
    const rows = store[this._table] || [];
    const updated: TableRow[] = [];
    rows.forEach((r, i) => {
      if (matchFilters([r], this._filters).length) {
        const nr = { ...r, ...this._updates };
        rows[i] = nr;
        updated.push(nr);
      }
    });
    store[this._table] = rows;
    resolve({ data: updated, error: null });
  }
});

function cryptoRandom() {
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export const mockSupabase = {
  // Realtime/channel no-ops for compatibility
  channel(_name: string) {
    return {
      on(_event: any, _filter: any, _cb: any) { return this; },
      subscribe() { return this; }
    } as any;
  },
  removeChannel(_channel: any) {
    return {} as any;
  },
  from(table: string) {
    return {
      select: (..._args: any[]) => makeSelect(table).select(),
      insert: (row: any) => makeInsert(table).insert(row),
      update: (upd: any) => makeUpdate(table).update(upd),
      upsert: (row: any) => makeInsert(table).insert(row),
      eq: (key: string, value: any) => makeSelect(table).eq(key, value),
      order: (key: string, opts: any) => makeSelect(table).order(key, opts),
      delete: () => ({
        _table: table,
        _filters: [] as Array<[string, any]>,
        eq(key: string, val: any) { this._filters.push([key, val]); return this; },
        async then(resolve: any) {
          const rows = store[this._table] || [];
          const keep = rows.filter(r => !matchFilters([r], this._filters).length);
          store[this._table] = keep;
          resolve({ data: null, error: null });
        }
      })
    } as any;
  },
  rpc(name: string, args: any) {
    if (name === 'update_shop_status') {
      const center = (store['distribution_centers'] || []).find(c => c.id === args.p_center_id);
      if (center) {
        center.shop_status = args.p_status;
        center.special_announcements = args.p_message;
        center.last_status_update = new Date().toISOString();
      }
      // notify assigned beneficiaries
      const assigned = (store['beneficiaries'] || []).filter(b => b.preferred_center_id === args.p_center_id);
      assigned.forEach(b => {
        store['notifications'].push({
          id: cryptoRandom(),
          user_id: b.user_id,
          title: args.p_status === 'open' ? 'Distribution Center Open' : 'Distribution Center Update',
          message: (center?.name || 'Center') + ' is now ' + args.p_status,
          type: args.p_status === 'open' ? 'success' : 'info',
          created_at: new Date().toISOString(),
          is_read: false
        });
      });
      return Promise.resolve({ data: null, error: null });
    }
    return Promise.resolve({ data: null, error: null });
  },
  auth: {
    async getSession() { return { data: { session: currentUser ? { user: currentUser } : null }, error: null }; },
    async getUser() { return { data: { user: currentUser }, error: null }; },
    onAuthStateChange(callback: any) {
      const unsub = { unsubscribe(){} };
      setTimeout(() => callback('SIGNED_IN', currentUser ? { user: currentUser } : null), 0);
      return { data: { subscription: unsub } } as any;
    },
    async signUp({ email, password, options }: any) {
      currentUser = { id: 'user-' + cryptoRandom(), email, user_metadata: options?.data || {} };
      store.profiles.push({ id: currentUser.id, email, full_name: options?.data?.full_name || 'User', role: options?.data?.role || 'beneficiary', created_at: new Date().toISOString() });
      return { data: null, error: null };
    },
    async signInWithPassword({ email, password }: any) {
      const existing = store.profiles.find(p => p.email === email);
      if (existing) {
        currentUser = { id: existing.id, email: existing.email, user_metadata: { full_name: existing.full_name } };
      } else {
        if (!currentUser) currentUser = { id: 'user-' + cryptoRandom(), email, user_metadata: {} };
        // create profile for unknown email as beneficiary by default
        store.profiles.push({ id: currentUser.id, email, full_name: email.split('@')[0], role: 'beneficiary', created_at: new Date().toISOString() });
      }
      return { data: { user: currentUser }, error: null } as any;
    },
    async signOut() { currentUser = null; return { error: null } as any; },
    async signInWithOtp(_opts: any) { return { data: {}, error: null } as any; },
    async verifyOtp(_opts: any) { return { data: {}, error: null } as any; },
  }
};

export function enableMockSeed() {
  if (!currentUser) {
    currentUser = { id: 'user-demo', email: 'demo@example.com', user_metadata: { full_name: 'Demo User' } };
    store.profiles.push({ id: currentUser.id, email: 'demo@example.com', full_name: 'Demo User', role: 'beneficiary', created_at: new Date().toISOString() });
  }
  // Seed additional users/roles
  const adminId = 'user-admin';
  const distId = 'user-distributor';
  if (!store.profiles.find(p => p.id === adminId)) {
    store.profiles.push({ id: adminId, email: 'admin@example.com', full_name: 'Admin User', role: 'admin', created_at: new Date().toISOString() });
  }
  if (!store.profiles.find(p => p.id === distId)) {
    store.profiles.push({ id: distId, email: 'distributor@example.com', full_name: 'Distributor User', role: 'distributor', created_at: new Date().toISOString() });
  }
  // Attach distributor as manager of center-1
  const c1 = store.distribution_centers[0];
  if (c1) {
    (c1 as any).manager_id = distId;
    (c1 as any).daily_capacity = 250;
    (c1 as any).current_stock_level = 82;
    (c1 as any).fraud_risk_score = 0.8;
  }
  const exists = store.beneficiaries.find(b => b.user_id === currentUser.id);
  if (!exists) {
    store.beneficiaries.push({
      id: 'bene-demo',
      user_id: currentUser.id,
      ration_card_number: 'RC-DEMO-0001',
      family_size: 3,
      address: 'Demo Address',
      pincode: '600001',
      preferred_center_id: store.distribution_centers[0].id,
      eligibility_verified: true,
      reward_points_balance: 20,
      is_elderly: false,
      is_disabled: false,
      biometric_enrolled: false,
      created_at: new Date().toISOString()
    });
  }
  // Seed reward points
  if ((store.reward_points || []).length === 0) {
    store.reward_points.push(
      { id: cryptoRandom(), beneficiary_id: 'bene-demo', points_earned: 10, action_type: 'pickup', description: 'On-time pickup', earned_at: new Date().toISOString() },
      { id: cryptoRandom(), beneficiary_id: 'bene-demo', points_earned: 10, action_type: 'eco', description: 'Eco-friendly bag', earned_at: new Date(Date.now()-86400000).toISOString() }
    );
  }
  // Seed green credits and blockchain
  if (store.green_credits.length === 0) {
    store.green_credits.push(
      { id: cryptoRandom(), center_id: c1?.id, credit_type: 'surplus_donation', credits_earned: 120, co2_saved_kg: 45, activity_description: 'Surplus redistributed to NGO', created_at: new Date().toISOString() },
      { id: cryptoRandom(), center_id: c1?.id, credit_type: 'energy_saving', credits_earned: 60, co2_saved_kg: 15, activity_description: 'Optimized cold storage', created_at: new Date(Date.now()-2*86400000).toISOString() }
    );
  }
  if (store.blockchain_records.length === 0) {
    store.blockchain_records.push(
      { id: cryptoRandom(), transaction_type: 'policy_update', entity_id: adminId, entity_name: 'Admin User', transaction_data: { key: 'low_stock_threshold', value: 20 }, hash_value: cryptoRandom(), previous_hash: '0', timestamp: new Date().toISOString(), verified: true }
    );
  }
  if (store.policy_rules.length === 0) {
    store.policy_rules.push(
      { id: cryptoRandom(), policy_name: 'Minimum Stock Threshold', rule_type: 'stock_threshold', rule_value: 100, is_active: true, description: 'Maintain stock above threshold', last_updated: new Date().toISOString() }
    );
  }
  // Seed IoT and alerts
  if (store.iot_sensors.length === 0) {
    const s1 = { id: 'sensor-1', center_id: c1?.id, sensor_type: 'temperature' };
    store.iot_sensors.push(s1);
    store.iot_sensor_readings.push(
      { id: cryptoRandom(), sensor_id: 'sensor-1', reading_type: 'temperature', value: 6, unit: 'C', timestamp: new Date().toISOString() }
    );
  }
  if (store.fraud_alerts.length === 0) {
    store.fraud_alerts.push(
      { id: cryptoRandom(), center_id: c1?.id, type: 'duplicate_claim', status: 'open', severity: 'medium', created_at: new Date().toISOString() }
    );
  }
}


