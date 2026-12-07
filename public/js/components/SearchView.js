const SearchView = {
  emits: ['profilo'],
  data() {
    return {
      q: { partenza: '', destinazione: '', data: '', posti: 1 },
      trips: [], loading: false, searched: false,
      msg: '', msgErr: false,
    };
  },
  mounted() { this.cerca(); },
  methods: {
    formatData,
    async cerca() {
      this.loading = true; this.msg = '';
      try { this.trips = await api.call('trips', 'search', { params: this.q }); this.searched = true; }
      catch (e) { this.msg = e.message; this.msgErr = true; }
      finally { this.loading = false; }
    },
    async richiedi(t) {
      this.msg = '';
      try {
        await api.call('requests', 'create', { method: 'POST', body: { trip_id: t.id } });
        t.mia_richiesta = 'in_attesa';
        this.msg = `Richiesta inviata a ${t.driver_nome} per ${t.partenza} → ${t.destinazione}.`; this.msgErr = false;
      } catch (e) {
        // 409: richiesta già esistente o posti esauriti -> riallinea la lista con il server
        if (e.status === 409) await this.cerca();
        this.msg = e.message; this.msgErr = true;
      }
    },
  },
  template: `
  <section aria-labelledby="titolo-cerca">
    <h1 id="titolo-cerca" class="text-2xl font-bold mb-4">Trova un passaggio</h1>

    <form @submit.prevent="cerca" class="bg-white rounded-xl shadow p-4 mb-4 grid gap-4 md:grid-cols-5 md:items-end">
      <div>
        <label for="partenza" class="block font-medium mb-1">Partenza</label>
        <input id="partenza" v-model="q.partenza" placeholder="Es. Bologna" class="w-full min-h-12 border border-slate-500 rounded-lg px-3">
      </div>
      <div>
        <label for="destinazione" class="block font-medium mb-1">Destinazione</label>
        <input id="destinazione" v-model="q.destinazione" placeholder="Es. Cesena" class="w-full min-h-12 border border-slate-500 rounded-lg px-3">
      </div>
      <div>
        <label for="data" class="block font-medium mb-1">Data</label>
        <input id="data" type="date" v-model="q.data" class="w-full min-h-12 border border-slate-500 rounded-lg px-3">
      </div>
      <div>
        <label for="posti" class="block font-medium mb-1">Posti</label>
        <input id="posti" type="number" min="1" max="6" v-model.number="q.posti" class="w-full min-h-12 border border-slate-500 rounded-lg px-3">
      </div>
      <button type="submit" class="min-h-12 bg-bo text-white font-semibold rounded-lg hover:bg-bo-dark">Cerca</button>
    </form>

    <p role="status" aria-live="polite" class="mb-3" :class="msg ? (msgErr ? 'bg-bo-light text-bo-dark border border-bo rounded-lg p-3' : 'bg-green-50 text-green-900 border border-green-700 rounded-lg p-3') : ''">
      <template v-if="msg"><span aria-hidden="true">{{ msgErr ? '⚠ ' : '✓ ' }}</span>{{ msg }}</template>
    </p>

    <p v-if="loading">Caricamento…</p>
    <p v-else-if="searched && !trips.length" class="bg-white rounded-xl shadow p-4">Nessun passaggio trovato. Prova a cambiare data o destinazione.</p>

    <ul class="grid gap-4 md:grid-cols-2" aria-label="Risultati della ricerca">
      <li v-for="t in trips" :key="t.id" class="bg-white rounded-xl shadow p-4 flex flex-col gap-2">
        <h2 class="text-lg font-semibold">{{ t.partenza }} → {{ t.destinazione }}</h2>
        <p class="capitalize">{{ formatData(t.data_partenza) }}</p>
        <p>Conducente: <button type="button" @click="$emit('profilo', t.driver_id)" class="underline text-bo-dark font-semibold" :aria-label="'Vedi il profilo di ' + (t.driver_nome + ' ' + t.driver_cognome)">{{ (t.driver_nome + ' ' + t.driver_cognome) }}</button>
          · {{ t.driver_voto ? 'Valutazione ' + t.driver_voto + '/5' : 'Nessuna valutazione' }}
          · {{ t.driver_viaggi }} {{ t.driver_viaggi == 1 ? 'viaggio' : 'viaggi' }}</p>
        <p class="text-sm"><span aria-hidden="true">✓ </span>Profilo universitario verificato</p>
        <p>{{ t.posti_liberi }} {{ t.posti_liberi == 1 ? 'posto libero' : 'posti liberi' }} · Contributo spese: <strong>{{ Number(t.contributo).toFixed(2) }} €</strong></p>
        <p v-if="t.note" class="text-slate-700">{{ t.note }}</p>

        <p v-if="t.mia_richiesta" class="mt-auto font-semibold">
          <template v-if="t.mia_richiesta === 'accettata'"><span aria-hidden="true">✓ </span>Richiesta accettata: trovi il contatto in Viaggi</template>
          <template v-else-if="t.mia_richiesta === 'rifiutata'"><span aria-hidden="true">✕ </span>Richiesta rifiutata dal conducente</template>
          <template v-else><span aria-hidden="true">⏳ </span>In attesa di risposta</template>
        </p>
        <button v-else type="button" @click="richiedi(t)" class="mt-auto min-h-12 bg-bo text-white font-semibold rounded-lg hover:bg-bo-dark"
          :aria-label="'Richiedi passaggio da ' + t.partenza + ' a ' + t.destinazione">Richiedi passaggio</button>
      </li>
    </ul>
  </section>`,
};
