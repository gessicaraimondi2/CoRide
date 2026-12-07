const LoginView = {
  emits: ['logged'],
  data() {
    return { mode: 'login', f: { nome: '', cognome: '', email: '', password: '' }, err: '', busy: false };
  },
  methods: {
    async submit() {
      this.err = ''; this.busy = true;
      try {
        const body = this.mode === 'login' ? { email: this.f.email, password: this.f.password } : { ...this.f };
        const user = await api.call('auth', this.mode, { method: 'POST', body });
        this.$emit('logged', user);
      } catch (e) { this.err = e.message; }
      finally { this.busy = false; }
    },
  },
  template: `
  <main id="contenuto" class="max-w-md mx-auto p-4 pt-10">
    <h1 class="text-3xl font-bold text-bo mb-1">CoRide universitario</h1>
    <p class="mb-6 text-slate-700">Il carpooling per la comunità del Campus. Accedi con la tua email istituzionale.</p>

    <form @submit.prevent="submit" class="bg-white rounded-xl shadow p-5 space-y-4" novalidate>
      <h2 class="text-xl font-semibold">{{ mode === 'login' ? 'Accedi' : 'Crea il tuo profilo' }}</h2>

      <template v-if="mode === 'register'">
        <div>
          <label for="nome" class="block font-medium mb-1">Nome</label>
          <input id="nome" v-model="f.nome" required autocomplete="given-name" class="w-full min-h-12 border border-slate-500 rounded-lg px-3">
        </div>
        <div>
          <label for="cognome" class="block font-medium mb-1">Cognome</label>
          <input id="cognome" v-model="f.cognome" required autocomplete="family-name" class="w-full min-h-12 border border-slate-500 rounded-lg px-3">
        </div>
      </template>

      <div>
        <label for="email" class="block font-medium mb-1">Email istituzionale</label>
        <input id="email" type="email" v-model="f.email" required autocomplete="email" aria-describedby="email-aiuto" class="w-full min-h-12 border border-slate-500 rounded-lg px-3">
        <p id="email-aiuto" class="text-sm text-slate-700 mt-1">Esempio: nome.cognome@studio.unibo.it</p>
      </div>
      <div>
        <label for="password" class="block font-medium mb-1">Password</label>
        <input id="password" type="password" v-model="f.password" required :autocomplete="mode === 'login' ? 'current-password' : 'new-password'" aria-describedby="pwd-aiuto" class="w-full min-h-12 border border-slate-500 rounded-lg px-3">
        <p v-if="mode === 'register'" id="pwd-aiuto" class="text-sm text-slate-700 mt-1">Almeno 8 caratteri.</p>
      </div>

      <p v-if="err" role="alert" class="bg-bo-light text-bo-dark border border-bo rounded-lg p-3"><span aria-hidden="true">⚠ </span>{{ err }}</p>

      <button type="submit" :disabled="busy" class="w-full min-h-12 bg-bo text-white font-semibold rounded-lg hover:bg-bo-dark disabled:opacity-60">
        {{ busy ? 'Attendi…' : (mode === 'login' ? 'Accedi' : 'Registrati') }}
      </button>
    </form>

    <p class="text-center mt-4">
      <button type="button" @click="mode = mode === 'login' ? 'register' : 'login'; err = ''" class="underline text-bo-dark min-h-12 px-3">
        {{ mode === 'login' ? 'Non hai un profilo? Registrati' : 'Hai già un profilo? Accedi' }}
      </button>
    </p>
  </main>`,
};
