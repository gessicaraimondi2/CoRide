const { createApp } = Vue;

createApp({
  data() {
    return {
      user: null, ready: false, view: 'home', daRecensire: 0,
      profiloId: null, vistaPrec: 'home',
    };
  },
  computed: {
    // La voce «Gestione» compare solo per il gestore del servizio
    voci() {
      const v = [
        { key: 'home',    label: 'Home',    icona: '🏠' },
        { key: 'cerca',   label: 'Cerca',   icona: '🔍' },
        { key: 'offri',   label: 'Offri',   icona: '➕' },
        { key: 'viaggi',  label: 'Viaggi',  icona: '🚗' },
      ];
      if (this.user && this.user.ruolo === 'gestore') v.push({ key: 'gestione', label: 'Gestione', icona: '🛠️' });
      v.push({ key: 'profilo', label: 'Profilo', icona: '👤' });
      return v;
    },
  },
  async mounted() {
    try { this.user = await api.call('auth', 'me'); } catch (e) { this.user = null; }
    this.ready = true;
    if (this.user) this.contaDaRecensire();
  },
  methods: {
    async contaDaRecensire() {
      try { this.daRecensire = (await api.call('reviews', 'pending')).length; } catch (e) { this.daRecensire = 0; }
    },
    apriProfilo(id) { this.profiloId = id; this.vistaPrec = this.view; this.view = 'utente'; },
    async logout() {
      await api.call('auth', 'logout', { method: 'POST' });
      this.user = null; this.view = 'home';
    },
  },
  components: { LoginView, SearchView, OfferView, TripsView, AdminView, ReviewsView, UserProfileView },
  template: `
  <p v-if="!ready" class="p-6">Caricamento…</p>
  <login-view v-else-if="!user" @logged="u => { user = u; view = 'home'; contaDaRecensire() }"></login-view>

  <div v-else class="min-h-screen flex flex-col">
    <header class="bg-bo text-white">
      <div class="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
        <span class="font-bold text-lg">CoRide universitario</span>
        <span class="hidden md:inline">{{ user.nome }} {{ user.cognome }}</span>
      </div>
    </header>

    <!-- Una sola barra: in basso su mobile, in alto su desktop -->
    <nav aria-label="Navigazione principale"
         class="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-300 md:static md:border-t-0 md:border-b md:order-none">
      <ul class="max-w-5xl mx-auto flex justify-around md:justify-start md:gap-2">
        <li v-for="v in voci" :key="v.key" class="flex-1 md:flex-none">
          <button type="button" @click="view = v.key" :aria-current="view === v.key ? 'page' : null"
            class="w-full min-h-14 px-1 md:px-4 flex flex-col md:flex-row md:gap-2 items-center justify-center text-sm md:text-base"
            :class="view === v.key ? 'text-bo font-bold border-t-4 md:border-t-0 md:border-b-4 border-bo' : 'text-slate-800'">
            <span aria-hidden="true">{{ v.icona }}</span><span>{{ v.label }}</span>
          </button>
        </li>
      </ul>
    </nav>

    <main id="contenuto" class="flex-1 max-w-5xl w-full mx-auto p-4 pb-24 md:pb-8">
      <section v-if="view === 'home'" aria-labelledby="t-home">
        <h1 id="t-home" class="text-2xl font-bold mb-4">Ciao {{ user.nome }}, dove vai?</h1>
        <p v-if="daRecensire" class="mb-4 bg-amber-50 text-amber-900 border border-amber-700 rounded-lg p-3">
          <span aria-hidden="true">★ </span>Hai {{ daRecensire }} {{ daRecensire == 1 ? 'recensione' : 'recensioni' }} da scrivere.
          <button type="button" @click="view = 'profilo'" class="underline font-semibold">Vai al profilo</button>
        </p>
        <div class="grid gap-4 md:grid-cols-2">
          <button type="button" @click="view = 'cerca'" class="min-h-24 bg-bo text-white font-semibold text-lg rounded-xl hover:bg-bo-dark">Trova un passaggio</button>
          <button type="button" @click="view = 'offri'" class="min-h-24 bg-white border-2 border-bo text-bo-dark font-semibold text-lg rounded-xl hover:bg-bo-light">Offri un passaggio</button>
        </div>
      </section>

      <search-view v-else-if="view === 'cerca'" @profilo="apriProfilo"></search-view>

      <trips-view v-else-if="view === 'viaggi'" @profilo="apriProfilo"></trips-view>
      <user-profile-view v-else-if="view === 'utente'" :user-id="profiloId" @back="view = vistaPrec"></user-profile-view>
      <offer-view v-else-if="view === 'offri'" @navigate="v => view = v"></offer-view>
      <admin-view v-else-if="view === 'gestione' && user.ruolo === 'gestore'"></admin-view>

      <section v-else-if="view === 'profilo'" aria-labelledby="t-prof">
        <h1 id="t-prof" class="text-2xl font-bold mb-4">Profilo</h1>
        <div class="bg-white rounded-xl shadow p-4 space-y-2">
          <p class="text-lg font-semibold">{{ user.nome }} {{ user.cognome }}</p>
          <p>{{ user.email }}</p>
          <p><span aria-hidden="true">✓ </span>Profilo universitario verificato</p>
          <p v-if="user.ruolo === 'gestore'" class="font-semibold">Ruolo: gestore del servizio</p>
          <button type="button" @click="logout" class="min-h-12 px-5 border-2 border-bo text-bo-dark font-semibold rounded-lg hover:bg-bo-light">Esci</button>
        </div>
        <reviews-view @changed="contaDaRecensire"></reviews-view>
      </section>
    </main>
  </div>`,
}).mount('#app');
