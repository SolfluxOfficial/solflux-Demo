// ===== SOLFLUX — Core App =====
const SolfluxApp = {
  walletConnected: false,
  walletAddress: '',
  sfxBalance: 0,
  stakedNFTs: [],
  ownedNFTs: [],

  async connectWallet() {
    try {
      const provider = window?.phantom?.solana ?? window?.solana;
      if (!provider || !provider.isPhantom) {
        showToast('Phantom Wallet not found. Installing...', 'warning');
        setTimeout(() => window.open('https://phantom.app/', '_blank'), 800);
        return null;
      }
      const response = await provider.connect();
      this.walletAddress = response.publicKey.toString();
      this.walletConnected = true;
      this.sfxBalance = Math.floor(Math.random() * 5000) + 500;
      this.saveState();
      return this.walletAddress;
    } catch (err) {
      if (err.code === 4001) {
        showToast('Connection cancelled.', 'error');
      } else {
        showToast('Wallet error. Try again.', 'error');
      }
      return null;
    }
  },

  async signMessage(message) {
    try {
      const provider = window?.phantom?.solana ?? window?.solana;
      if (!provider) return null;
      const encoded = new TextEncoder().encode(message);
      const { signature } = await provider.signMessage(encoded, 'utf8');
      return signature;
    } catch (err) {
      if (err.code === 4001) showToast('Signature rejected.', 'error');
      return null;
    }
  },

  async disconnect() {
    try {
      const provider = window?.phantom?.solana ?? window?.solana;
      if (provider) await provider.disconnect();
    } catch (e) {}
    this.walletConnected = false;
    this.walletAddress = '';
    this.sfxBalance = 0;
    this.stakedNFTs = [];
    this.ownedNFTs = [];
    localStorage.removeItem('sfx_state');
    updateWalletUI();
    showToast('Wallet disconnected.', 'info');
    // Reload page to reset state
    setTimeout(() => location.reload(), 800);
  },

  saveState() {
    localStorage.setItem('sfx_state', JSON.stringify({
      connected: this.walletConnected,
      address: this.walletAddress,
      balance: this.sfxBalance,
      stakedNFTs: this.stakedNFTs,
      ownedNFTs: this.ownedNFTs,
    }));
  },

  loadState() {
    try {
      const s = localStorage.getItem('sfx_state');
      if (s) {
        const d = JSON.parse(s);
        this.walletConnected = d.connected || false;
        this.walletAddress   = d.address || '';
        this.sfxBalance      = d.balance || 0;
        this.stakedNFTs      = d.stakedNFTs || [];
        this.ownedNFTs       = d.ownedNFTs || [];
      }
    } catch (e) {}
  }
};

SolfluxApp.loadState();

// ===== TOAST =====
function showToast(msg, type = 'info') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const colors = { success:'#00ffb3', error:'#ff4d6d', warning:'#ffc857', info:'#00d4ff' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.style.borderLeftColor = colors[type] || colors.info;
  toast.innerHTML = `
    <span style="display:inline-block;width:6px;height:6px;border-radius:50%;
      background:${colors[type]};margin-right:10px;flex-shrink:0;"></span>
    ${msg}`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(20px)';
    toast.style.transition = 'all 0.4s';
    setTimeout(() => toast.remove(), 400);
  }, 3200);
}

// ===== WALLET UI =====
function initWalletBtn() {
  document.querySelectorAll('.btn-connect, [data-connect-wallet]').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (SolfluxApp.walletConnected) return;
      const orig = btn.textContent;
      btn.textContent = 'Connecting...';
      btn.disabled = true;
      const addr = await SolfluxApp.connectWallet();
      btn.disabled = false;
      btn.textContent = orig;
      if (addr) {
        // Sign welcome message
        showToast('Please sign the message in Phantom...', 'info');
        const sig = await SolfluxApp.signMessage(
          `Welcome to Solflux!\n\nSigning this message verifies your wallet ownership.\n\nWallet: ${addr}\nTimestamp: ${Date.now()}`
        );
        if (sig) {
          showToast(`Wallet verified — ${addr.slice(0,4)}...${addr.slice(-4)}`, 'success');
          updateWalletUI();
          if (typeof onWalletConnect === 'function') onWalletConnect(addr);
        } else {
          // Still allow even if sign cancelled
          showToast(`Connected — ${addr.slice(0,4)}...${addr.slice(-4)}`, 'success');
          updateWalletUI();
        }
      }
    });
  });
}

function updateWalletUI() {
  const navRight = document.querySelector('.nav-right');
  if (!navRight) return;

  if (SolfluxApp.walletConnected) {
    const addr = SolfluxApp.walletAddress;
    const short = `${addr.slice(0,4)}...${addr.slice(-4)}`;

    // Replace connect button with wallet badge + disconnect
    navRight.innerHTML = `
      <div style="display:flex; align-items:center; gap:10px;">
        <div class="wallet-badge" style="cursor:default;">
          <span class="wallet-dot"></span>
          ${short}
        </div>
        <button onclick="SolfluxApp.disconnect()" style="
          padding:7px 14px; border-radius:6px;
          background:rgba(255,77,109,0.1); border:1px solid rgba(255,77,109,0.3);
          color:#ff4d6d; font-family:var(--font-body); font-weight:700;
          font-size:0.82rem; cursor:pointer; letter-spacing:0.5px;
          transition:all 0.2s;
        " onmouseover="this.style.background='rgba(255,77,109,0.2)'"
           onmouseout="this.style.background='rgba(255,77,109,0.1)'">
          Disconnect
        </button>
      </div>
    `;
  } else {
    navRight.innerHTML = `<button class="btn-connect">Connect Wallet</button>`;
    // Re-init listener
    navRight.querySelector('.btn-connect').addEventListener('click', async () => {
      const btn = navRight.querySelector('.btn-connect');
      const orig = btn.textContent;
      btn.textContent = 'Connecting...';
      btn.disabled = true;
      const addr = await SolfluxApp.connectWallet();
      btn.disabled = false;
      btn.textContent = orig;
      if (addr) {
        showToast('Please sign the message in Phantom...', 'info');
        await SolfluxApp.signMessage(
          `Welcome to Solflux!\n\nWallet: ${addr}\nTimestamp: ${Date.now()}`
        );
        showToast(`Connected — ${addr.slice(0,4)}...${addr.slice(-4)}`, 'success');
        updateWalletUI();
        if (typeof onWalletConnect === 'function') onWalletConnect(addr);
      }
    });
  }
}

// ===== MODALS =====
function openModal(id) {
  const m = document.getElementById(id);
  if (m) { m.classList.add('open'); document.body.style.overflow = 'hidden'; }
}
function closeModal(id) {
  const m = document.getElementById(id);
  if (m) { m.classList.remove('open'); document.body.style.overflow = ''; }
}
document.addEventListener('click', e => {
  if (e.target.classList.contains('modal-overlay')) {
    e.target.classList.remove('open');
    document.body.style.overflow = '';
  }
  if (e.target.classList.contains('modal-close')) {
    const overlay = e.target.closest('.modal-overlay');
    if (overlay) { overlay.classList.remove('open'); document.body.style.overflow = ''; }
  }
});

// ===== TABS =====
function initTabs() {
  document.querySelectorAll('.tabs-container').forEach(container => {
    const tabs   = container.querySelectorAll('.tab-btn');
    const panels = container.querySelectorAll('.tab-panel');
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        panels.forEach(p => p.style.display = 'none');
        tab.classList.add('active');
        if (panels[i]) panels[i].style.display = 'block';
      });
    });
    if (tabs[0]) tabs[0].click();
  });
}

// ===== COUNTER ANIMATION =====
function animateCounter(el, target, duration = 1600, prefix = '', suffix = '') {
  const start = performance.now();
  function tick(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 4);
    el.textContent = prefix + Math.floor(target * eased).toLocaleString() + suffix;
    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

// ===== SCROLL ANIMATIONS =====
function initScrollAnimations() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('fade-in');
      entry.target.querySelectorAll('[data-count]').forEach(el => {
        animateCounter(el, parseInt(el.dataset.count), 1600,
          el.dataset.prefix || '', el.dataset.suffix || '');
      });
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.animate-on-scroll').forEach(el => {
    el.style.opacity = '0';
    observer.observe(el);
  });
}

// ===== ACTIVE NAV =====
function setActiveNav() {
  const current = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(a => {
    a.classList.toggle('active', a.getAttribute('href') === current);
  });
}

// ===== NFT DATA =====
const NFT_DATA = [
  { id:1,  name:'Flux Sentinel #001',  rarity:'Legendary', stage:3, image:'🤖', price:12.5, xp:8500, maxXp:10000, traits:['Plasma Core','Void Wings','Neon Eyes'], rewards:85 },
  { id:2,  name:'Cyber Phoenix #088',  rarity:'Epic',      stage:2, image:'🦅', price:6.8,  xp:4200, maxXp:6000,  traits:['Fire Aura','Digital Feathers'],          rewards:42 },
  { id:3,  name:'Solana Specter #144', rarity:'Rare',      stage:1, image:'👻', price:2.4,  xp:1800, maxXp:3000,  traits:['Ghost Form','Solana Core'],              rewards:18 },
  { id:4,  name:'Quantum Drake #222',  rarity:'Epic',      stage:2, image:'🐉', price:7.2,  xp:4800, maxXp:6000,  traits:['Quantum Scales','Void Horns'],           rewards:48 },
  { id:5,  name:'Neural Nexus #307',   rarity:'Legendary', stage:3, image:'🧠', price:15.0, xp:9200, maxXp:10000, traits:['Synaptic Net','Omega Core'],             rewards:92 },
  { id:6,  name:'Flux Wraith #419',    rarity:'Common',    stage:1, image:'💀', price:0.8,  xp:500,  maxXp:3000,  traits:['Shadow Form'],                           rewards:5  },
  { id:7,  name:'Ion Titan #555',      rarity:'Rare',      stage:2, image:'⚡', price:3.9,  xp:3200, maxXp:6000,  traits:['Ion Armor','Thunder Strike'],            rewards:32 },
  { id:8,  name:'Void Phantom #616',   rarity:'Epic',      stage:2, image:'🌌', price:8.1,  xp:5100, maxXp:6000,  traits:['Void Cloak','Dark Matter'],              rewards:51 },
  { id:9,  name:'Solar Warden #707',   rarity:'Legendary', stage:3, image:'☀️', price:18.5, xp:9800, maxXp:10000, traits:['Photon Shield','Star Aura'],             rewards:98 },
  { id:10, name:'Data Specter #800',   rarity:'Common',    stage:1, image:'💾', price:0.6,  xp:200,  maxXp:3000,  traits:['Bit Form'],                              rewards:2  },
  { id:11, name:'Crypto Chimera #911', rarity:'Rare',      stage:1, image:'🦄', price:2.9,  xp:2100, maxXp:3000,  traits:['Rainbow Mane','Hash Tail'],              rewards:21 },
  { id:12, name:'Neon Golem #999',     rarity:'Epic',      stage:2, image:'🗿', price:6.5,  xp:4600, maxXp:6000,  traits:['Neon Runes','Glyph Armor'],              rewards:46 },
];

const RARITY_COLORS = {
  Common:    '#6a8aaa',
  Rare:      '#00d4ff',
  Epic:      '#7b5cff',
  Legendary: '#ffc857',
};

const STAGE_NAMES = { 1:'Genesis', 2:'Evolved', 3:'Ascended' };

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {
  initWalletBtn();
  updateWalletUI();
  initScrollAnimations();
  setActiveNav();
  initTabs();
});