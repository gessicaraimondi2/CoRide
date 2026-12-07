// Profilo pubblico di un altro studente (raggiungibile da ricerca, richieste inviate e ricevute)
const UserProfileView = {
  props: { userId: { type: Number, required: true } },
  emits: ['back'],
  data() { return { p: null, loading: true, err: '' }; },
  async mounted() {
    try { this.p = await api.call('users', 'profile', { params: { id: this.userId } }); }
    catch (e) { this.err = e.message; }
    finally { this.loading = false; this.$nextTick(() => this.$refs.titolo && this.$refs.titolo.focus()); }
  },
  methods: {
    iscritto(s) { return new Date(s.replace(' ', 'T')).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' }); },
    giorno(s) { return new Date(s.replace(' ', 'T')).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }); },
  },
  template: `
  <section aria-labelledby="t-utente">
    <button type="button" @click="$emit('back')" class="min-h-12 px-3 mb-2 underline text-bo-dark font-semibold"><span aria-hidden="true">← </span>Indietro</button>
    <h1 id="t-utente" ref="titolo" tabindex="-1" class="text-2xl font-bold mb-4">{{ p ? p.nome + ' ' + p.cognome : 'Profilo' }}</h1>

    <p v-if="loading">Caricamento…</p>
    <p v-else-if="err" role="alert" class="bg-bo-light text-bo-dark border border-bo rounded-lg p-3"><span aria-hidden="true">⚠ </span>{{ err }}</p>

    <div v-else class="space-y-4">
      <dl class="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div class="bg-white rounded-xl shadow p-4">
          <dt class="text-slate-700">Valutazione media</dt>
          <dd class="text-2xl font-bold">
            <template v-if="p.media">{{ p.media }}/5 <span class="text-base font-normal text-slate-700">({{ p.recensioni_totali }} {{ p.recensioni_totali == 1 ? 'recensione' : 'recensioni' }})</span></template>
            <template v-else>Nessuna valutazione</template>
          </dd>
        </div>
        <div class="bg-white rounded-xl shadow p-4">
          <dt class="text-slate-700">Viaggi pubblicati</dt>
          <dd class="text-2xl font-bold">{{ p.viaggi_pubblicati }}</dd>
        </div>
        <div class="bg-white rounded-xl shadow p-4 col-span-2 md:col-span-1">
          <dt class="text-slate-700">Iscritto da</dt>
          <dd class="text-2xl font-bold capitalize">{{ iscritto(p.iscritto_dal) }}</dd>
        </div>
      </dl>
      <p><span aria-hidden="true">✓ </span>Profilo universitario verificato</p>

      <section aria-labelledby="t-rec-utente" class="bg-white rounded-xl shadow p-4">
        <h2 id="t-rec-utente" class="text-xl font-semibold mb-2">Recensioni ricevute</h2>
        <p v-if="!p.recensioni.length">Nessuna recensione per ora.</p>
        <ul class="space-y-3">
          <li v-for="(r, i) in p.recensioni" :key="i" class="border-t pt-2 first:border-t-0 first:pt-0">
            <p><strong>{{ r.voto }}/5</strong> <span aria-hidden="true">{{ '★'.repeat(r.voto) }}</span> · {{ r.autore }} · {{ giorno(r.created_at) }}</p>
            <p class="text-slate-700">{{ r.partenza }} → {{ r.destinazione }}</p>
            <p v-if="r.commento" class="text-slate-700">«{{ r.commento }}»</p>
          </li>
        </ul>
      </section>
    </div>
  </section>`,
};
