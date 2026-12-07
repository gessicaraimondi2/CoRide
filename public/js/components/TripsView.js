const TripsView = {
  emits: ['profilo'],
  data() {
    return { tab: 'inviate', inviate: [], ricevute: [], miei: [], loading: true, msg: '', msgErr: false };
  },
  computed: {
    inAttesa() { return this.ricevute.filter(r => r.stato === 'in_attesa').length; },
  },
  mounted() { this.carica(); },
  methods: {
    formatData,
    // Stato sempre con icona + testo, mai solo colore
    stato(s) {
      return {
        in_attesa: { t: 'In attesa',  i: '⏳', c: 'bg-amber-50 text-amber-900 border-amber-700' },
        accettata: { t: 'Accettata',  i: '✓',  c: 'bg-green-50 text-green-900 border-green-700' },
        rifiutata: { t: 'Rifiutata',  i: '✕',  c: 'bg-bo-light text-bo-dark border-bo' },
        annullata: { t: 'Annullata',  i: '—',  c: 'bg-slate-100 text-slate-800 border-slate-500' },
        attivo:    { t: 'Attivo',     i: '●',  c: 'bg-green-50 text-green-900 border-green-700' },
        annullato: { t: 'Annullato',  i: '—',  c: 'bg-slate-100 text-slate-800 border-slate-500' },
        concluso:  { t: 'Concluso',   i: '✓',  c: 'bg-slate-100 text-slate-800 border-slate-500' },
        rimosso:   { t: 'Rimosso dal gestore', i: '✕', c: 'bg-bo-light text-bo-dark border-bo' },
      }[s];
    },
    async carica() {
      try {
        [this.inviate, this.ricevute, this.miei] = await Promise.all([
          api.call('requests', 'mine'), api.call('requests', 'received'), api.call('trips', 'mine')]);
      } catch (e) { this.msg = e.message; this.msgErr = true; }
      finally { this.loading = false; }
    },
    async esegui(promessa, okMsg) {
      this.msg = '';
      try { await promessa(); this.msg = okMsg; this.msgErr = false; await this.carica(); }
      catch (e) { this.msg = e.message; this.msgErr = true; }
    },
    rispondi(r, esito) {
      this.esegui(() => api.call('requests', 'respond', { method: 'POST', body: { id: r.id, esito } }),
        `Richiesta di ${r.passeggero_nome} ${esito === 'accettata' ? 'accettata' : 'rifiutata'}.`);
    },
    annullaRichiesta(r) {
      if (!confirm(`Annullare la richiesta per ${r.partenza} → ${r.destinazione}?`)) return;
      this.esegui(() => api.call('requests', 'cancel', { method: 'POST', body: { id: r.id } }), 'Richiesta annullata.');
    },
    annullaViaggio(t) {
      if (!confirm(`Annullare il viaggio ${t.partenza} → ${t.destinazione}?`)) return;
      this.esegui(() => api.call('trips', 'cancel', { method: 'POST', body: { id: t.id } }), 'Viaggio annullato.');
    },
  },
  template: `
  <section aria-labelledby="t-viaggi">
    <h1 id="t-viaggi" class="text-2xl font-bold mb-4">Viaggi e richieste</h1>

    <div class="grid grid-cols-2 gap-2 mb-4" role="group" aria-label="Scegli cosa vedere">
      <button type="button" @click="tab = 'inviate'" :aria-pressed="tab === 'inviate'"
        class="min-h-12 rounded-lg font-semibold border-2 border-bo" :class="tab === 'inviate' ? 'bg-bo text-white' : 'bg-white text-bo-dark'">Le mie richieste</button>
      <button type="button" @click="tab = 'conducente'" :aria-pressed="tab === 'conducente'"
        class="min-h-12 rounded-lg font-semibold border-2 border-bo" :class="tab === 'conducente' ? 'bg-bo text-white' : 'bg-white text-bo-dark'">
        I miei viaggi<span v-if="inAttesa"> ({{ inAttesa }} da gestire)</span></button>
    </div>

    <p role="status" aria-live="polite" class="mb-3" :class="msg ? (msgErr ? 'bg-bo-light text-bo-dark border border-bo rounded-lg p-3' : 'bg-green-50 text-green-900 border border-green-700 rounded-lg p-3') : ''">
      <template v-if="msg"><span aria-hidden="true">{{ msgErr ? '⚠ ' : '✓ ' }}</span>{{ msg }}</template>
    </p>
    <p v-if="loading">Caricamento…</p>

    <!-- Passeggero -->
    <div v-else-if="tab === 'inviate'">
      <p v-if="!inviate.length" class="bg-white rounded-xl shadow p-4">Non hai ancora inviato richieste. Usa «Cerca» per trovare un passaggio.</p>
      <ul class="grid gap-4 md:grid-cols-2" aria-label="Richieste inviate">
        <li v-for="r in inviate" :key="r.id" class="bg-white rounded-xl shadow p-4 flex flex-col gap-2">
          <h2 class="text-lg font-semibold">{{ r.partenza }} → {{ r.destinazione }}</h2>
          <p class="capitalize">{{ formatData(r.data_partenza) }}</p>
          <p>Conducente: <button type="button" @click="$emit('profilo', r.driver_id)" class="underline text-bo-dark font-semibold" :aria-label="'Vedi il profilo di ' + (r.driver_nome + ' ' + r.driver_cognome)">{{ (r.driver_nome + ' ' + r.driver_cognome) }}</button> · {{ Number(r.contributo).toFixed(2) }} €</p>
          <p><span class="inline-flex gap-1 border rounded-full px-3 py-1 text-sm font-semibold" :class="stato(r.stato).c"><span aria-hidden="true">{{ stato(r.stato).i }}</span>{{ stato(r.stato).t }}</span></p>
          <p v-if="r.stato_viaggio === 'annullato'" class="text-bo-dark font-semibold">Il conducente ha annullato il viaggio.</p>
          <p v-if="r.stato_viaggio === 'rimosso'" class="text-bo-dark font-semibold">Il viaggio non è più disponibile.</p>
          <div class="mt-auto flex flex-col gap-2 sm:flex-row">
            <a v-if="r.stato === 'accettata'" :href="'mailto:' + r.driver_email" class="min-h-12 px-5 flex items-center justify-center bg-bo text-white font-semibold rounded-lg hover:bg-bo-dark">Contatta conducente</a>
            <button v-if="['in_attesa', 'accettata'].includes(r.stato) && r.stato_viaggio === 'attivo'" type="button" @click="annullaRichiesta(r)" class="min-h-12 px-5 border-2 border-slate-500 rounded-lg font-semibold hover:bg-slate-100">Annulla richiesta</button>
          </div>
        </li>
      </ul>
    </div>

    <!-- Conducente -->
    <div v-else class="space-y-6">
      <section aria-labelledby="t-ricevute">
        <h2 id="t-ricevute" class="text-xl font-semibold mb-2">Richieste ricevute</h2>
        <p v-if="!ricevute.length" class="bg-white rounded-xl shadow p-4">Nessuna richiesta ricevuta per ora.</p>
        <ul class="grid gap-4 md:grid-cols-2" aria-label="Richieste ricevute">
          <li v-for="r in ricevute" :key="r.id" class="bg-white rounded-xl shadow p-4 flex flex-col gap-2">
            <p><button type="button" @click="$emit('profilo', r.passeggero_id)" class="underline text-bo-dark font-semibold" :aria-label="'Vedi il profilo di ' + (r.passeggero_nome + ' ' + r.passeggero_cognome)">{{ (r.passeggero_nome + ' ' + r.passeggero_cognome) }}</button> vuole un passaggio</p>
            <p>{{ r.partenza }} → {{ r.destinazione }}</p>
            <p class="capitalize">{{ formatData(r.data_partenza) }}</p>
            <p v-if="r.messaggio" class="text-slate-700">«{{ r.messaggio }}»</p>
            <p><span class="inline-flex gap-1 border rounded-full px-3 py-1 text-sm font-semibold" :class="stato(r.stato).c"><span aria-hidden="true">{{ stato(r.stato).i }}</span>{{ stato(r.stato).t }}</span></p>
            <div v-if="r.stato === 'in_attesa'" class="mt-auto flex gap-2">
              <button type="button" @click="rispondi(r, 'accettata')" class="flex-1 min-h-12 bg-bo text-white font-semibold rounded-lg hover:bg-bo-dark" :aria-label="'Accetta la richiesta di ' + r.passeggero_nome">Accetta</button>
              <button type="button" @click="rispondi(r, 'rifiutata')" class="flex-1 min-h-12 border-2 border-slate-500 rounded-lg font-semibold hover:bg-slate-100" :aria-label="'Rifiuta la richiesta di ' + r.passeggero_nome">Rifiuta</button>
            </div>
          </li>
        </ul>
      </section>

      <section aria-labelledby="t-miei">
        <h2 id="t-miei" class="text-xl font-semibold mb-2">Viaggi pubblicati</h2>
        <p v-if="!miei.length" class="bg-white rounded-xl shadow p-4">Non hai ancora pubblicato viaggi.</p>
        <ul class="grid gap-4 md:grid-cols-2" aria-label="Viaggi pubblicati">
          <li v-for="t in miei" :key="t.id" class="bg-white rounded-xl shadow p-4 flex flex-col gap-2">
            <h3 class="text-lg font-semibold">{{ t.partenza }} → {{ t.destinazione }}</h3>
            <p class="capitalize">{{ formatData(t.data_partenza) }}</p>
            <p>{{ t.posti_liberi }} di {{ t.posti_totali }} posti liberi · {{ Number(t.contributo).toFixed(2) }} €</p>
            <p><span class="inline-flex gap-1 border rounded-full px-3 py-1 text-sm font-semibold" :class="stato(t.stato).c"><span aria-hidden="true">{{ stato(t.stato).i }}</span>{{ stato(t.stato).t }}</span></p>
            <button v-if="t.stato === 'attivo'" type="button" @click="annullaViaggio(t)" class="mt-auto min-h-12 border-2 border-slate-500 rounded-lg font-semibold hover:bg-slate-100">Annulla viaggio</button>
          </li>
        </ul>
      </section>
    </div>
  </section>`,
};
