// Sezione del Profilo: recensioni da scrivere + recensioni ricevute
const ReviewsView = {
  emits: ['changed'],
  data() {
    return { pending: [], ricevute: { media: null, recensioni: [] }, form: {}, loading: true, msg: '', msgErr: false };
  },
  mounted() { this.carica(); },
  methods: {
    formatData,
    chiave(p) { return p.trip_id + '-' + p.destinatario_id; },
    async carica() {
      try {
        [this.pending, this.ricevute] = await Promise.all([api.call('reviews', 'pending'), api.call('reviews', 'received')]);
        for (const p of this.pending) if (!this.form[this.chiave(p)]) this.form[this.chiave(p)] = { voto: 0, commento: '' };
      } catch (e) { this.msg = e.message; this.msgErr = true; }
      finally { this.loading = false; }
    },
    async invia(p) {
      const f = this.form[this.chiave(p)];
      this.msg = '';
      if (!f.voto) { this.msg = 'Scegli un voto da 1 a 5 stelle.'; this.msgErr = true; return; }
      try {
        await api.call('reviews', 'create', { method: 'POST', body: { trip_id: p.trip_id, destinatario_id: p.destinatario_id, voto: f.voto, commento: f.commento } });
        this.msg = `Recensione per ${p.destinatario} inviata. Grazie!`; this.msgErr = false;
        await this.carica(); this.$emit('changed');
      } catch (e) { this.msg = e.message; this.msgErr = true; }
    },
  },
  template: `
  <section aria-labelledby="t-recensioni" class="mt-6 space-y-4">
    <h2 id="t-recensioni" class="text-xl font-semibold">Recensioni</h2>
    <p role="status" aria-live="polite" :class="msg ? (msgErr ? 'bg-bo-light text-bo-dark border border-bo rounded-lg p-3' : 'bg-green-50 text-green-900 border border-green-700 rounded-lg p-3') : ''">
      <template v-if="msg"><span aria-hidden="true">{{ msgErr ? '⚠ ' : '✓ ' }}</span>{{ msg }}</template>
    </p>
    <p v-if="loading">Caricamento…</p>
    <template v-else>
      <div v-if="pending.length" class="space-y-4">
        <h3 class="font-semibold">Da scrivere ({{ pending.length }})</h3>
        <form v-for="p in pending" :key="chiave(p)" @submit.prevent="invia(p)" class="bg-white rounded-xl shadow p-4 space-y-3">
          <fieldset>
            <legend class="font-semibold">Com'è andata con {{ p.destinatario }} ({{ p.ruolo_destinatario }})?</legend>
            <p class="text-slate-700">{{ p.partenza }} → {{ p.destinazione }} · <span class="capitalize">{{ formatData(p.data_partenza) }}</span></p>
            <div class="flex gap-2 mt-2" role="radiogroup">
              <label v-for="n in 5" :key="n" class="flex-1">
                <input type="radio" class="sr-only peer" :name="'voto-' + chiave(p)" :value="n" v-model="form[chiave(p)].voto">
                <span class="min-h-12 flex flex-col items-center justify-center border-2 border-slate-500 rounded-lg cursor-pointer peer-checked:bg-bo peer-checked:text-white peer-checked:border-bo peer-focus-visible:outline peer-focus-visible:outline-4 peer-focus-visible:outline-blue-700">
                  <span class="font-bold">{{ n }}</span><span class="text-xs"><span aria-hidden="true">{{ '★'.repeat(n) }}</span><span class="sr-only">{{ n }} su 5</span></span>
                </span>
              </label>
            </div>
          </fieldset>
          <div>
            <label :for="'c-' + chiave(p)" class="block font-medium mb-1">Commento (facoltativo)</label>
            <textarea :id="'c-' + chiave(p)" v-model="form[chiave(p)].commento" maxlength="300" rows="2" class="w-full border border-slate-500 rounded-lg px-3 py-2"></textarea>
          </div>
          <button type="submit" class="w-full min-h-12 bg-bo text-white font-semibold rounded-lg hover:bg-bo-dark">Invia recensione</button>
        </form>
      </div>
      <p v-else class="bg-white rounded-xl shadow p-4">Non hai recensioni da scrivere. Compaiono dopo un viaggio condiviso.</p>

      <div class="bg-white rounded-xl shadow p-4">
        <h3 class="font-semibold mb-2">Ricevute
          <span v-if="ricevute.media"> · media {{ ricevute.media }}/5</span></h3>
        <p v-if="!ricevute.recensioni.length">Nessuna recensione ricevuta per ora.</p>
        <ul class="space-y-3">
          <li v-for="(r, i) in ricevute.recensioni" :key="i" class="border-t pt-2 first:border-t-0 first:pt-0">
            <p><strong>{{ r.voto }}/5</strong> <span aria-hidden="true">{{ '★'.repeat(r.voto) }}</span> · {{ r.autore }} · {{ r.partenza }} → {{ r.destinazione }}</p>
            <p v-if="r.commento" class="text-slate-700">«{{ r.commento }}»</p>
          </li>
        </ul>
      </div>
    </template>
  </section>`,
};
