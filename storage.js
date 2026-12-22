/* CrazyGames HTML5 SDK v3 Data Module adapter with local development storage. */
(function exposeBhowdokuStorage(global) {
  class BhowdokuStorageAdapter {
    constructor() {
      this.mode = 'memory';
      this.backend = new Map();
      this.warning = '';
    }

    isCrazyGamesHost() {
      const hostname = global.location?.hostname || '';
      return hostname === 'crazygames.com' || hostname.endsWith('.crazygames.com');
    }

    async loadSdk() {
      if (global.CrazyGames?.SDK) return;
      await new Promise((resolve, reject) => {
        const script = global.document.createElement('script');
        script.src = 'https://sdk.crazygames.com/crazygames-sdk-v3.js';
        script.async = true;
        script.onload = resolve;
        script.onerror = () => reject(new Error('CrazyGames SDK could not be loaded.'));
        global.document.head.append(script);
      });
      if (!global.CrazyGames?.SDK) throw new Error('CrazyGames SDK did not expose its API.');
    }

    async init() {
      if (!this.isCrazyGamesHost()) {
        try {
          this.backend = global.localStorage;
          this.mode = 'local';
        } catch {
          this.backend = new Map();
          this.mode = 'memory';
          this.warning = 'Browser storage is unavailable; progress lasts only for this session.';
        }
        return this;
      }

      try {
        await this.loadSdk();
        const sdk = global.CrazyGames.SDK;
        await sdk.init();
        if (sdk.environment !== 'crazygames' || !sdk.data) {
          throw new Error(`CrazyGames SDK environment is ${sdk.environment || 'unknown'}.`);
        }
        if (sdk.data.getItem('bhowdoku-player-v3') === null) {
          const legacyProgress = global.localStorage?.getItem('bhowdoku-progress-v2');
          if (legacyProgress !== null && legacyProgress !== undefined) {
            sdk.data.setItem('bhowdoku-player-v3', legacyProgress);
          }
        }
        this.backend = sdk.data;
        this.mode = 'crazygames';
      } catch (error) {
        /* Do not create a competing local save on CrazyGames if Data is unavailable. */
        this.backend = new Map();
        this.mode = 'memory';
        this.warning = 'CrazyGames cloud save is unavailable in this session.';
        console.warn('Bhowdoku storage:', error);
      }
      return this;
    }

    getItem(key) {
      try {
        return this.backend.getItem ? this.backend.getItem(key) : (this.backend.get(key) ?? null);
      } catch (error) {
        this.fallBackToMemory(error);
        return this.backend.get(key) ?? null;
      }
    }

    setItem(key, value) {
      try {
        if (this.backend.setItem) this.backend.setItem(key, String(value));
        else this.backend.set(key, String(value));
      } catch (error) {
        this.fallBackToMemory(error);
        this.backend.set(key, String(value));
      }
    }

    fallBackToMemory(error) {
      this.mode = 'memory';
      this.backend = new Map();
      this.warning = 'Progress storage is unavailable; progress lasts only for this session.';
      console.warn('Bhowdoku storage:', error);
    }
  }

  global.BhowdokuStorage = BhowdokuStorageAdapter;
})(window);
