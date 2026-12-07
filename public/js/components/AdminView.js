const AdminView = {
  data() {
    return {
      tab: 'panoramica', stats: null, utenti: [], viaggi: [],
      q: '', filtroStato: 'attivo', loading: true, msg: '', msgErr: false,
    };
  },
  mounted() { this.carica(); },
  methods: {
    formatData,
    async carica() {
      this.loading = true;
      try {
        [this.stats, this.utenti, this.viaggi] = await Promise.all([
          api.call('admin', 'stats'),
          api.call('admin', 'users', { params: { q: this.q } }),
          api.call('admin', 'trips', { params: { stato: this.filtroStato } }),
        ]);
      } catch (e) { this.errore(e); }
      finally { this.loading = false; }
    },
    errore(e) { this.msg = e.message; this.msgErr = true; },
    async esegui(promessa, okMsg) {
      this.msg = '';
      try { await promessa(); this.msg = okMsg; this.msgErr = false; await this.carica(); }
      catch (e) { this.errore(e); }
    },
    sospendi(u, sospeso) {
      const nome = `${u.nome} ${u.cognome}`;
      if (sospeso && !confirm(`Sospendere ${nome}? I suoi viaggi attivi verranno rimossi.`)) return;
      this.esegui(() => api.call('admin', 'user_suspend', { method: 'POST', body: { id: u.id, sospeso } }),
        sospeso ? `${nome} è stato sospeso.` : `${nome} è stato riattivato.`);
    },
    rimuovi(t) {
      if (!confirm(`Rimuovere il viaggio ${t.partenza} → ${t.destinazione} di ${t.driver_nome} ${t.driver_cognome}?`)) return;
      this.esegui(() => api.call('admin', 'trip_remove', { method: 'POST', body: { id: t.id } }), 'Viaggio rimosso.');
    },
    etichettaStato(s) {
      return { attivo: '● Attivo', annullato: '— Annullato', concluso: '✓ Concluso', rimosso: '✕ Rimosso dal gestore' }[s];
    },
  },
  template: `
  <section aria-labelledby="t-admin">
    <h1 id="t-admin" class="text-2xl font-bold mb-4">Gestione del servizio</h1>

    <div class="grid grid-cols-3 gap-2 mb-4" role="group" aria-label="Sezioni di gestione">
      <button v-for="s in [['panoramica','Panoramica'],['utenti','Utenti'],['viaggi','Viaggi']]" :key="s[0]" type="button"
        @click="tab = s[0]" :aria-pressed="tab === s[0]"
        class="min-h-12 rounded-lg font-semibold border-2 border-bo" :class="tab === s[0] ? 'bg-bo text-white' : 'bg-white text-bo-dark'">{{ s[1] }}</button>
    </div>

    <p role="status" aria-live="polite" class="mb-3" :class="msg ? (msgErr ? 'bg-bo-light text-bo-dark border border-bo rounded-lg p-3' : 'bg-green-50 text-green-900 border border-green-700 rounded-lg p-3') : ''">
      <template v-if="msg"><span aria-hidden="true">{{ msgErr ? '⚠ ' : '✓ ' }}</span>{{ msg }}</template>
    </p>
    <p v-if="loading && !stats">Caricamento…</p>

    <!-- Panoramica -->
    <div v-else-if="tab === 'panoramica' && stats" class="space-y-4">
      <dl class="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div v-for="c in [
          ['Studenti iscritti', stats.utenti], ['Account sospesi', stats.utenti_sospesi],
          ['Viaggi attivi', stats.viaggi_attivi], ['Viaggi totali', stats.viaggi_totali],
          ['Richieste in attesa', stats.richieste_attesa], ['Richieste accettate', stats.richieste_accettate]]" :key="c[0]"
          class="bg-white rounded-xl shadow p-4">
          <dt class="text-slate-700">{{ c[0] }}</dt>
          <dd class="text-3xl font-bold">{{ c[1] }}</dd>
        </div>
      </dl>
      <section aria-labelledby="t-tratte" class="bg-white rounded-xl shadow p-4">
        <h2 id="t-tratte" class="text-xl font-semibold mb-2">Tratte più frequenti</h2>
        <p v-if="!stats.tratte.length">Ancora nessun viaggio pubblicato.</p>
        <ol class="list-decimal pl-6 space-y-1">
          <li v-for="t in stats.tratte" :key="t.partenza + t.destinazione">{{ t.partenza }} → {{ t.destinazione }} <span class="text-slate-700">({{ t.viaggi }})</span></li>
        </ol>
      </section>
    </div>

    <!-- Utenti -->
    <div v-else-if="tab === 'utenti'">
      <form @submit.prevent="carica" class="bg-white rounded-xl shadow p-4 mb-4 flex flex-col gap-3 md:flex-row md:items-end" role="search">
        <div class="flex-1">
          <label for="q-utenti" class="block font-medium mb-1">Cerca per nome o email</label>
          <input id="q-utenti" v-model="q" class="w-full min-h-12 border border-slate-500 rounded-lg px-3">
        </div>
        <button type="submit" class="min-h-12 px-6 bg-bo text-white font-semibold rounded-lg hover:bg-bo-dark">Cerca</button>
      </form>
      <p v-if="!utenti.length" class="bg-white rounded-xl shadow p-4">Nessun utente trovato.</p>
      <ul class="grid gap-4 md:grid-cols-2" aria-label="Elenco utenti">
        <li v-for="u in utenti" :key="u.id" class="bg-white rounded-xl shadow p-4 flex flex-col gap-2">
          <h2 class="text-lg font-semibold">{{ u.nome }} {{ u.cognome }}</h2>
          <p class="break-all">{{ u.email }}</p>
          <p class="text-slate-700">{{ u.viaggi }} viaggi pubblicati · {{ u.richieste }} richieste inviate</p>
          <p>
            <span v-if="u.ruolo === 'gestore'" class="inline-flex border rounded-full px-3 py-1 text-sm font-semibold bg-slate-100 text-slate-800 border-slate-500">Gestore</span>
            <span v-else-if="u.sospeso == 1" class="inline-flex gap-1 border rounded-full px-3 py-1 text-sm font-semibold bg-bo-light text-bo-dark border-bo"><span aria-hidden="true">✕</span>Sospeso</span>
            <span v-else class="inline-flex gap-1 border rounded-full px-3 py-1 text-sm font-semibold bg-green-50 text-green-900 border-green-700"><span aria-hidden="true">✓</span>Attivo</span>
          </p>
          <template v-if="u.ruolo !== 'gestore'">
            <button v-if="u.sospeso == 1" type="button" @click="sospendi(u, false)" class="mt-auto min-h-12 bg-bo text-white font-semibold rounded-lg hover:bg-bo-dark" :aria-label="'Riattiva ' + u.nome + ' ' + u.cognome">Riattiva</button>
            <button v-else type="button" @click="sospendi(u, true)" class="mt-auto min-h-12 border-2 border-slate-500 rounded-lg font-semibold hover:bg-slate-100" :aria-label="'Sospendi ' + u.nome + ' ' + u.cognome">Sospendi</button>
          </template>
        </li>
      </ul>
    </div>

    <!-- Viaggi -->
    <div v-else-if="tab === 'viaggi'">
      <div class="bg-white rounded-xl shadow p-4 mb-4">
        <label for="f-stato" class="block font-medium mb-1">Mostra viaggi</label>
        <select id="f-stato" v-model="filtroStato" @change="carica" class="w-full md:w-64 min-h-12 border border-slate-500 rounded-lg px-3 bg-white">
          <option value="attivo">Attivi</option><option value="concluso">Conclusi</option>
          <option value="annullato">Annullati</option><option value="rimosso">Rimossi</option><option value="">Tutti</option>
        </select>
      </div>
      <p v-if="!viaggi.length" class="bg-white rounded-xl shadow p-4">Nessun viaggio con questo stato.</p>
      <ul class="grid gap-4 md:grid-cols-2" aria-label="Elenco viaggi">
        <li v-for="t in viaggi" :key="t.id" class="bg-white rounded-xl shadow p-4 flex flex-col gap-2">
          <h2 class="text-lg font-semibold">{{ t.partenza }} → {{ t.destinazione }}</h2>
          <p class="capitalize">{{ formatData(t.data_partenza) }}</p>
          <p>Conducente: <strong>{{ t.driver_nome }} {{ t.driver_cognome }}</strong></p>
          <p>{{ t.posti_liberi }} di {{ t.posti_totali }} posti liberi · {{ Number(t.contributo).toFixed(2) }} €</p>
          <p v-if="t.note" class="text-slate-700">{{ t.note }}</p>
          <p class="font-semibold">{{ etichettaStato(t.stato) }}</p>
          <button v-if="t.stato === 'attivo'" type="button" @click="rimuovi(t)" class="mt-auto min-h-12 border-2 border-bo text-bo-dark rounded-lg font-semibold hover:bg-bo-light">Rimuovi viaggio</button>
        </li>
      </ul>
    </div>
  </section>`,
};
