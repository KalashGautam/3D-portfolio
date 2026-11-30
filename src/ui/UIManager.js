import { ZONES_DATA } from '../data/zonesData.js';
import { NPC_ENGINEERS } from '../world/WorldBuilder.js';

export class UIManager {
  constructor() {
    const staleBar = document.getElementById('npc-chat-bar');
    if (staleBar) staleBar.remove();

    this.npcChatBar = document.createElement('div');
    this.npcChatBar.id = 'npc-chat-bar';
    this.npcChatBar.className = 'npc-chat-dock';
    this.npcChatBar.style.display = 'none';

    this.npcChatBar.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:center;gap:8px;margin-bottom:2px;">
        <span id="npc-chat-badge" class="npc-chat-badge">Nikhil</span>
        <button type="button" id="npc-close-btn" class="npc-close-btn" aria-label="Close Chat">✕</button>
      </div>
      <div id="npc-quick-replies" class="npc-quick-replies"></div>
    `;
    document.body.appendChild(this.npcChatBar);

    const staleCounter = document.getElementById('orb-counter-pill');
    if (staleCounter) staleCounter.remove();
    this.orbCounterPill = document.createElement('div');
    this.orbCounterPill.id = 'orb-counter-pill';
    Object.assign(this.orbCounterPill.style, {
      position: 'fixed',
      top: '56px',
      left: '14px',
      background: 'rgba(20, 22, 34, 0.88)',
      color: '#facc15',
      border: '1px solid rgba(250, 204, 21, 0.35)',
      padding: '5px 12px',
      borderRadius: '999px',
      fontSize: '0.78rem',
      fontWeight: '700',
      zIndex: '24',
      backdropFilter: 'blur(6px)'
    });
    this.orbCounterPill.textContent = '✦ 0 / 15 Orbs';
    document.body.appendChild(this.orbCounterPill);

    // Sound toggle button below 2D Quick View (acts as direct user gesture for WebAudio)
    const staleAudioBtn = document.getElementById('audio-toggle-btn');
    if (staleAudioBtn) staleAudioBtn.remove();
    this.audioToggleBtn = document.createElement('button');
    this.audioToggleBtn.id = 'audio-toggle-btn';
    this.audioToggleBtn.type = 'button';
    Object.assign(this.audioToggleBtn.style, {
      position: 'fixed',
      top: '56px',
      right: '14px',
      background: 'rgba(20, 22, 34, 0.88)',
      color: '#f8fafc',
      border: '1px solid rgba(255, 255, 255, 0.22)',
      padding: '5px 12px',
      borderRadius: '999px',
      fontSize: '0.78rem',
      fontWeight: '700',
      cursor: 'pointer',
      zIndex: '24',
      backdropFilter: 'blur(6px)'
    });
    this.audioToggleBtn.textContent = '🔊 Sound On';
    document.body.appendChild(this.audioToggleBtn);

    this.npcQuickReplies = this.npcChatBar.querySelector('#npc-quick-replies');
    this.npcChatBadge = this.npcChatBar.querySelector('#npc-chat-badge');
    this.npcCloseBtn = this.npcChatBar.querySelector('#npc-close-btn');

    this.controlsHud = document.querySelector('.controls-hud');
    this.zonePrompt = document.getElementById('zone-prompt');
    this.promptZoneName = document.getElementById('prompt-zone-name');
    this.exhibitCard = document.getElementById('exhibit-card');
    this.recruiterView = document.getElementById('recruiter-view');
    this.toggle2dBtn = document.getElementById('toggle-2d-btn');
    this.return3dBtn = document.getElementById('return-3d-btn');

    this.isModalOpen = false;
    this.currentExhibitId = null;
    this.activeNPCId = null;
    this.dismissedNPCId = null;
    this.replyTimer = null;

    this.onPlayerSpeak = null;
    this.onNPCTyping = null;
    this.onNPCSpeak = null;
    this.onToggleAudio = null;

    this.populateRecruiterView();
    this.bindEvents();
  }

  setAudioLabel(isSoundOn) {
    if (!this.audioToggleBtn) return;
    this.audioToggleBtn.textContent = isSoundOn ? '🔊 Sound On' : '🔇 Muted';
  }

  updateTokenCounter(count, total, isStuntRing = false) {
    if (!this.orbCounterPill) return;

    if (count >= total) {
      this.orbCounterPill.style.background = 'linear-gradient(135deg, #facc15, #f59e0b)';
      this.orbCounterPill.style.color = '#090d16';
      this.orbCounterPill.textContent = '★ Golden Turbo Jeep Unlocked!';
      return;
    }

    if (isStuntRing) {
      this.orbCounterPill.textContent = `⚡ Stunt Ring! • ✦ ${count} / ${total}`;
      setTimeout(() => {
        if (this.orbCounterPill && !this.orbCounterPill.textContent.includes('Golden Turbo')) {
          this.orbCounterPill.textContent = `✦ ${count} / ${total} Orbs`;
        }
      }, 2000);
      return;
    }

    this.orbCounterPill.textContent = `✦ ${count} / ${total} Orbs`;
  }

  bindEvents() {
    if (this.audioToggleBtn) {
      this.audioToggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.onToggleAudio) {
          const isOn = this.onToggleAudio();
          this.setAudioLabel(isOn);
        }
      });
    }

    if (this.toggle2dBtn) {
      this.toggle2dBtn.addEventListener('click', () => {
        this.recruiterView.classList.remove('hidden');
        this.isModalOpen = true;
      });
    }

    if (this.return3dBtn) {
      this.return3dBtn.addEventListener('click', () => {
        this.recruiterView.classList.add('hidden');
        this.isModalOpen = false;
      });
    }

    ['mousedown', 'pointerdown', 'touchstart', 'click'].forEach((evt) => {
      this.npcChatBar.addEventListener(evt, (e) => e.stopPropagation());
    });

    this.npcCloseBtn.addEventListener('click', () => {
      this.dismissedNPCId = this.activeNPCId;
      this.hideNPCDialogue();
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (this.isModalOpen) {
          this.recruiterView.classList.add('hidden');
          this.isModalOpen = false;
        }
        if (this.activeNPCId) {
          this.dismissedNPCId = this.activeNPCId;
          this.hideNPCDialogue();
        }
      }

      if (this.activeNPCId && !this.isModalOpen) {
        if (['Digit1', 'Digit2', 'Digit3'].includes(e.code)) {
          const idx = Number(e.code.replace('Digit', '')) - 1;
          const btn = this.npcQuickReplies.querySelectorAll('button')[idx];
          if (btn) btn.click();
        }
      }
    });
  }

  triggerExchange(npcId, playerText, presetReply) {
    if (this.replyTimer) clearTimeout(this.replyTimer);

    if (this.onPlayerSpeak) {
      this.onPlayerSpeak(playerText);
    }

    if (this.onNPCTyping) {
      this.onNPCTyping(npcId);
    }

    this.replyTimer = setTimeout(() => {
      if (this.activeNPCId !== npcId) return;

      if (this.onNPCSpeak) {
        this.onNPCSpeak(npcId, presetReply);
      }
      this.refreshFollowUpChips(npcId);
    }, 650);
  }

  refreshFollowUpChips(npcId) {
    const followUps =
      npcId === 'nikhil'
        ? [
            {
              label: 'How’s Cloud Run holding up?',
              player: 'How’s Cloud Run holding up?',
              reply: 'Zero cold-start lag! Auto-scaling handles traffic bursts cleanly.'
            },
            {
              label: 'Let’s hit the jump ramps!',
              player: 'Let’s hit the jump ramps!',
              reply: 'You lead! Hit Shift right as you climb the orange deck and aim for the cyan ring!'
            },
            {
              label: 'Catch you later!',
              player: 'Catch you later!',
              reply: 'Later bro! Ping me if you need another load test.'
            }
          ]
        : [
            {
              label: 'How’s the PII scrubber?',
              player: 'How’s the PII scrubber?',
              reply: 'Catching phone numbers, emails, and IDs in under 2ms!'
            },
            {
              label: 'Any new hackathon plans?',
              player: 'Any new hackathon plans?',
              reply: 'Always down! Let’s build an agentic demo for the next one.'
            },
            {
              label: 'See you around!',
              player: 'See you around!',
              reply: 'Peace out! Don’t wreck all your name blocks on the way back!'
            }
          ];

    this.renderChips(npcId, followUps);
  }

  renderChips(npcId, items) {
    this.npcQuickReplies.innerHTML = items
      .map(
        (item, idx) =>
          `<button type="button" class="npc-chip" data-idx="${idx}">[${idx + 1}] ${item.label || item.player}</button>`
      )
      .join('');

    this.npcQuickReplies.querySelectorAll('button').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(btn.getAttribute('data-idx'));
        const chosen = items[idx];
        if (chosen) {
          this.triggerExchange(npcId, chosen.player || chosen.label, chosen.reply);
        }
      });
    });
  }

  showGatePrompt(zone) {
    if (zone && !this.isModalOpen) {
      this.promptZoneName.textContent = `Drive into the open gate to enter ${zone.badge}`;
      this.zonePrompt.classList.remove('hidden');
    } else {
      this.zonePrompt.classList.add('hidden');
    }
  }

  updateNPCDialogue(npcInput) {
    if (!npcInput || this.isModalOpen) {
      if (!npcInput) this.dismissedNPCId = null;
      this.hideNPCDialogue();
      return;
    }

    const npc =
      NPC_ENGINEERS.find((n) => n.id === npcInput.id || n.name === npcInput.name) ||
      npcInput;

    if (!npc) {
      this.hideNPCDialogue();
      return;
    }

    if (this.dismissedNPCId === npc.id) return;
    if (this.activeNPCId === npc.id) return;

    this.activeNPCId = npc.id;

    if (this.npcChatBadge) {
      this.npcChatBadge.textContent = `Chatting with ${npc.name}`;
      this.npcChatBadge.style.background = `#${(npc.color || 0x2563eb).toString(16).padStart(6, '0')}`;
    }

    if (Array.isArray(npc.quickReplies)) {
      this.renderChips(npc.id, npc.quickReplies);
    }

    if (this.controlsHud) {
      this.controlsHud.style.opacity = '0';
      this.controlsHud.style.pointerEvents = 'none';
    }

    this.npcChatBar.style.display = 'flex';
  }

  hideNPCDialogue() {
    if (this.replyTimer) clearTimeout(this.replyTimer);
    this.activeNPCId = null;
    if (this.npcChatBar) {
      this.npcChatBar.style.display = 'none';
    }
    if (this.controlsHud) {
      this.controlsHud.style.opacity = '1';
      this.controlsHud.style.pointerEvents = 'auto';
    }
  }

  showExhibitCard(exhibit) {
    if (!exhibit || this.isModalOpen) {
      this.currentExhibitId = null;
      this.exhibitCard.classList.add('hidden');
      return;
    }

    if (this.currentExhibitId === exhibit.id) return;
    this.currentExhibitId = exhibit.id;

    document.getElementById('exhibit-badge').textContent = exhibit.badge;
    document.getElementById('exhibit-title').textContent = exhibit.title;
    document.getElementById('exhibit-desc').textContent = exhibit.description;

    document.getElementById('exhibit-tags').innerHTML = exhibit.tags
      .map((t) => `<span class="tag">${t}</span>`)
      .join('');

    document.getElementById('exhibit-links').innerHTML = (exhibit.links || [])
      .map(
        (l) =>
          `<a href="${l.url}" target="_blank" rel="noopener noreferrer" class="action-link ${
            l.primary ? 'primary' : ''
          }">${l.label}</a>`
      )
      .join('');

    this.exhibitCard.classList.remove('hidden');
  }

  populateRecruiterView() {
    const grid = document.getElementById('recruiter-projects-grid');
    if (!grid) return;
    grid.innerHTML = ZONES_DATA.map(
      (z) => `
      <article class="project-card">
        <div>
          <span class="badge">${z.badge}</span>
          <h3>${z.title}</h3>
          <p>${z.description}</p>
          <div class="tags">
            ${z.tags.map((t) => `<span class="tag">${t}</span>`).join('')}
          </div>
        </div>
        <div class="modal-actions">
          ${z.links
            .map(
              (l) =>
                `<a href="${l.url}" target="_blank" rel="noopener noreferrer" class="action-link ${
                  l.primary ? 'primary' : ''
                }">${l.label}</a>`
            )
            .join('')}
        </div>
      </article>
    `
    ).join('');
  }
}