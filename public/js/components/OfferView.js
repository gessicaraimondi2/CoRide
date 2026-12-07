const OfferView = {
  emits: ['navigate'],
  data() {
    return {
      step: 1, done: false, busy: false, formErr: '', errors: {},
      nomiPassi: ['Itinerario', 'Data e orario', 'Contributo'],
      f: { partenza: '', destinazione: '', data: '', ora: '', posti: 1, contributo: '', note: '', conferma: false },
      oggi: new Date(new Date().getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10),
    };
  },
  methods: {
    formatData,
    focusTitolo() { this.$nextTick(() => this.$refs.titolo && this.$refs.titolo.focus()); },
    validate(n) {
      const e = {}, f = this.f;
      if (n === 1) {
        if (!f.partenza.trim()) e.partenza = 'Indica da dove parti.';
        if (!f.destinazione.trim()) e.destinazione = 'Indica dove vai.';
        else if (f.partenza.trim().toLowerCase() === f.destinazione.trim().toLowerCase()) e.destinazione = 'Partenza e destinazione devono essere diverse.';
      }
      if (n === 2) {
        if (!f.data) e.data = 'Scegli la data.';
        if (!f.ora) e.ora = 'Scegli l\'orario.';
        if (f.data && f.ora && new Date(`${f.data}T${f.ora}`) <= new Date()) e.data = 'Data e ora devono essere future.';
        if (!(f.posti >= 1 && f.posti <= 6)) e.posti = 'Inserisci da 1 a 6 posti.';
      }
      if (n === 3) {
        const c = Number(f.contributo);
        if (f.contributo === '' || isNaN(c) || c < 0 || c > 50) e.contributo = 'Inserisci un importo da 0 a 50 €.';
        if (!f.conferma) e.conferma = 'Devi confermare che il contributo è solo condivisione delle spese.';
      }
      return e;
    },
    avanti() {
      this.errors = this.validate(this.step);
      if (Object.keys(this.errors).length) return;
      this.step++; this.focusTitolo();
    },
    indietro() { this.errors = {}; this.step--; this.focusTitolo(); },
    async pubblica() {
      this.formErr = '';
      for (const n of [1, 2, 3]) {
        const e = this.validate(n);
        if (Object.keys(e).length) { this.errors = e; this.step = n; this.focusTitolo(); return; }
      }
      this.busy = true;
      try {
        const f = this.f;
        await api.call('trips', 'create', { method: 'POST', body: {
          partenza: f.partenza, destinazione: f.destinazione, data: f.data, ora: f.ora,
          posti: f.posti, contributo: f.contributo, note: f.note, conferma_spese: f.conferma } });
        this.done = true; this.focusTitolo();
      } catch (e) {
        this.errors = e.campi || {};
        const k = Object.keys(this.errors);
        if (k.some(x => ['partenza', 'destinazione'].includes(x))) this.step = 1;
        else if (k.some(x => ['data', 'ora', 'posti'].includes(x))) this.step = 2;
        this.formErr = e.message;
      } finally { this.busy = false; }
    },
    nuovo() {
      this.f = { partenza: '', destinazione: '', data: '', ora: '', posti: 1, contributo: '', note: '', conferma: false };
      this.step = 1; this.done = false; this.errors = {}; this.formErr = '';
    },
  },
  template: `
  <section aria-labelledby="titolo-offri">
    <h1 id="titolo-offri" class="text-2xl font-bold mb-4">Offri un passaggio</h1>

    <!-- Conferma finale -->
    <div v-if="done" class="max-w-xl">
      <h2 ref="titolo" tabindex="-1" class="text-xl font-semibold text-green-900 bg-green-50 border border-green-700 rounded-lg p-4 mb-4">
        <span aria-hidden="true">✓ </span>Passaggio pubblicato!
      </h2>
      <p class="mb-4">Da <strong>{{ f.partenza }}</strong> a <strong>{{ f.destinazione }}</strong>, <span class="capitalize">{{ formatData(f.data + ' ' + f.ora) }}</span>. Riceverai le richieste degli studenti nella sezione Viaggi.</p>
      <div class="grid gap-3 sm:grid-cols-2">
        <button type="button" @click="$emit('navigate', 'viaggi')" class="min-h-12 bg-bo text-white font-semibold rounded-lg hover:bg-bo-dark">Vai ai tuoi viaggi</button>
        <button type="button" @click="nuovo" class="min-h-12 border-2 border-bo text-bo-dark font-semibold rounded-lg hover:bg-bo-light">Pubblica un altro passaggio</button>
      </div>
    </div>

    <div v-else class="grid gap-4 md:grid-cols-3 md:items-start">
      <div class="md:col-span-2">
        <ol class="flex gap-2 mb-4" aria-label="Avanzamento">
          <li v-for="(n, i) in nomiPassi" :key="n" class="flex-1 text-center text-sm border-b-4 pb-1"
              :class="step === i + 1 ? 'border-bo font-bold text-bo-dark' : (step > i + 1 ? 'border-green-700' : 'border-slate-300')"
              :aria-current="step === i + 1 ? 'step' : null">
            <span aria-hidden="true">{{ step > i + 1 ? '✓' : i + 1 }}</span> {{ n }}
          </li>
        </ol>

        <form @submit.prevent="step < 3 ? avanti() : pubblica()" class="bg-white rounded-xl shadow p-4 space-y-4" novalidate>
          <h2 ref="titolo" tabindex="-1" class="text-xl font-semibold">Passo {{ step }} di 3: {{ nomiPassi[step - 1] }}</h2>

          <template v-if="step === 1">
            <div>
              <label for="o-partenza" class="block font-medium mb-1">Partenza</label>
              <input id="o-partenza" v-model="f.partenza" placeholder="Es. Bologna" aria-describedby="e-partenza" :aria-invalid="!!errors.partenza" class="w-full min-h-12 border border-slate-500 rounded-lg px-3">
              <p id="e-partenza" v-if="errors.partenza" class="text-bo-dark text-sm mt-1"><span aria-hidden="true">⚠ </span>{{ errors.partenza }}</p>
            </div>
            <div>
              <label for="o-dest" class="block font-medium mb-1">Destinazione</label>
              <input id="o-dest" v-model="f.destinazione" placeholder="Es. Cesena, Campus" aria-describedby="e-dest" :aria-invalid="!!errors.destinazione" class="w-full min-h-12 border border-slate-500 rounded-lg px-3">
              <p id="e-dest" v-if="errors.destinazione" class="text-bo-dark text-sm mt-1"><span aria-hidden="true">⚠ </span>{{ errors.destinazione }}</p>
            </div>
          </template>

          <template v-if="step === 2">
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label for="o-data" class="block font-medium mb-1">Data</label>
                <input id="o-data" type="date" :min="oggi" v-model="f.data" aria-describedby="e-data" :aria-invalid="!!errors.data" class="w-full min-h-12 border border-slate-500 rounded-lg px-3">
                <p id="e-data" v-if="errors.data" class="text-bo-dark text-sm mt-1"><span aria-hidden="true">⚠ </span>{{ errors.data }}</p>
              </div>
              <div>
                <label for="o-ora" class="block font-medium mb-1">Orario di partenza</label>
                <input id="o-ora" type="time" v-model="f.ora" aria-describedby="e-ora" :aria-invalid="!!errors.ora" class="w-full min-h-12 border border-slate-500 rounded-lg px-3">
                <p id="e-ora" v-if="errors.ora" class="text-bo-dark text-sm mt-1"><span aria-hidden="true">⚠ </span>{{ errors.ora }}</p>
              </div>
            </div>
            <div>
              <label for="o-posti" class="block font-medium mb-1">Posti disponibili</label>
              <input id="o-posti" type="number" min="1" max="6" v-model.number="f.posti" aria-describedby="h-posti e-posti" :aria-invalid="!!errors.posti" class="w-full min-h-12 border border-slate-500 rounded-lg px-3">
              <p id="h-posti" class="text-sm text-slate-700 mt-1">Escluso il conducente, da 1 a 6.</p>
              <p id="e-posti" v-if="errors.posti" class="text-bo-dark text-sm mt-1"><span aria-hidden="true">⚠ </span>{{ errors.posti }}</p>
            </div>
          </template>

          <template v-if="step === 3">
            <div>
              <label for="o-contr" class="block font-medium mb-1">Contributo per passeggero (€)</label>
              <input id="o-contr" type="number" inputmode="decimal" min="0" max="50" step="0.5" v-model="f.contributo" aria-describedby="h-contr e-contr" :aria-invalid="!!errors.contributo" class="w-full min-h-12 border border-slate-500 rounded-lg px-3">
              <p id="h-contr" class="text-sm text-slate-700 mt-1">Solo carburante e pedaggi. Massimo 50 €.</p>
              <p id="e-contr" v-if="errors.contributo" class="text-bo-dark text-sm mt-1"><span aria-hidden="true">⚠ </span>{{ errors.contributo }}</p>
            </div>
            <div>
              <label for="o-note" class="block font-medium mb-1">Note (facoltative)</label>
              <textarea id="o-note" v-model="f.note" rows="3" maxlength="500" aria-describedby="h-note" class="w-full border border-slate-500 rounded-lg px-3 py-2"></textarea>
              <p id="h-note" class="text-sm text-slate-700 mt-1">Es. punto di ritrovo, bagaglio ammesso.</p>
            </div>
            <div>
              <label class="flex gap-3 items-start min-h-12">
                <input type="checkbox" v-model="f.conferma" aria-describedby="e-conf" class="mt-1 w-6 h-6 shrink-0">
                <span>Confermo che il contributo è solo una condivisione delle spese di viaggio, senza scopo di lucro.</span>
              </label>
              <p id="e-conf" v-if="errors.conferma" class="text-bo-dark text-sm mt-1"><span aria-hidden="true">⚠ </span>{{ errors.conferma }}</p>
            </div>
          </template>

          <p v-if="formErr" role="alert" class="bg-bo-light text-bo-dark border border-bo rounded-lg p-3"><span aria-hidden="true">⚠ </span>{{ formErr }}</p>

          <div class="flex gap-3">
            <button v-if="step > 1" type="button" @click="indietro" class="min-h-12 px-5 border-2 border-slate-500 rounded-lg font-semibold hover:bg-slate-100">Indietro</button>
            <button type="submit" :disabled="busy" class="flex-1 min-h-12 bg-bo text-white font-semibold rounded-lg hover:bg-bo-dark disabled:opacity-60">
              {{ step < 3 ? 'Avanti' : (busy ? 'Pubblico…' : 'Pubblica passaggio') }}
            </button>
          </div>
        </form>
      </div>

      <!-- Riepilogo: in fondo su mobile, colonna laterale su desktop -->
      <aside aria-labelledby="t-riep" class="bg-white rounded-xl shadow p-4 md:sticky md:top-4">
        <h2 id="t-riep" class="text-lg font-semibold mb-2">Riepilogo</h2>
        <dl class="space-y-1">
          <div><dt class="text-sm text-slate-700">Itinerario</dt><dd>{{ f.partenza || '—' }} → {{ f.destinazione || '—' }}</dd></div>
          <div><dt class="text-sm text-slate-700">Data e ora</dt><dd>{{ f.data && f.ora ? formatData(f.data + ' ' + f.ora) : '—' }}</dd></div>
          <div><dt class="text-sm text-slate-700">Posti</dt><dd>{{ f.posti || '—' }}</dd></div>
          <div><dt class="text-sm text-slate-700">Contributo</dt><dd>{{ f.contributo !== '' ? Number(f.contributo).toFixed(2) + ' €' : '—' }}</dd></div>
        </dl>
      </aside>
    </div>
  </section>`,
};
