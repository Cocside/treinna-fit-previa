(function () {
  'use strict';

  // Cópia congelada da configuração: scripts de terceiros carregados depois
  // (ex.: Analytics) não conseguem trocar o número do WhatsApp nem o endpoint.
  var cfg = Object.freeze(Object.assign({}, window.SITE_CONFIG || {}));
  var CONSENT_KEY = 'treinna-consent';

  /* ------------------------------------------------------------------
   * Analytics (GA4) — só carrega após consentimento (LGPD)
   * ------------------------------------------------------------------ */
  var gaLoaded = false;

  function loadAnalytics() {
    if (gaLoaded || !cfg.ga4Id) return;
    gaLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', cfg.ga4Id, { anonymize_ip: true });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(cfg.ga4Id);
    document.head.appendChild(s);
  }

  /** Envia um evento ao GA4, se ele estiver ativo. */
  function track(eventName, params) {
    if (gaLoaded && typeof window.gtag === 'function') {
      window.gtag('event', eventName, params || {});
    }
  }

  function getConsent() {
    try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; }
  }
  function setConsent(value) {
    try { localStorage.setItem(CONSENT_KEY, value); } catch (e) { /* ignora */ }
  }

  /** Apaga os cookies do Google Analytics (_ga, _ga_XXXX) ao recusar. */
  function clearAnalyticsCookies() {
    var host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (!/^_ga(_|$)/.test(name)) return;
      [location.hostname, '.' + host, ''].forEach(function (domain) {
        document.cookie = name + '=; Max-Age=0; path=/' + (domain ? '; domain=' + domain : '');
      });
    });
  }

  /** Aplica uma decisão de consentimento (desta aba ou de outra). */
  function applyConsent(value) {
    if (value === 'granted') {
      loadAnalytics();
    } else if (value === 'denied') {
      clearAnalyticsCookies();
      if (gaLoaded) window.location.reload(); // tira o GA já carregado desta aba
    }
  }

  function initConsent() {
    var banner = document.getElementById('consent');
    if (!banner) return;

    function show() { banner.hidden = false; document.body.classList.add('has-consent-open'); }
    function hide() { banner.hidden = true; document.body.classList.remove('has-consent-open'); }

    var current = getConsent();
    if (current === 'granted') loadAnalytics();
    else if (current === 'denied') clearAnalyticsCookies();
    else if (cfg.ga4Id) show();

    banner.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-consent]');
      if (!btn) return;
      var value = btn.getAttribute('data-consent');
      setConsent(value);
      hide();
      applyConsent(value);
    });

    // Comunicação entre abas: o navegador dispara "storage" nas OUTRAS abas
    // do mesmo site quando o consentimento muda. Assim todas ficam iguais.
    window.addEventListener('storage', function (e) {
      if (e.key !== CONSENT_KEY) return;
      if (e.newValue === 'granted' || e.newValue === 'denied') {
        hide();
        applyConsent(e.newValue);
      }
    });

    document.querySelectorAll('[data-open-consent]').forEach(function (el) {
      el.addEventListener('click', show);
    });
  }

  /* ------------------------------------------------------------------
   * WhatsApp (Click to Chat)
   * ------------------------------------------------------------------ */
  function whatsappUrl(message) {
    var number = String(cfg.whatsappNumber || '').replace(/\D/g, '');
    var text = encodeURIComponent(message || cfg.whatsappMessage || '');
    return 'https://wa.me/' + number + (text ? '?text=' + text : '');
  }

  function initWhatsApp() {
    document.querySelectorAll('[data-whatsapp]').forEach(function (el) {
      el.setAttribute('href', whatsappUrl(el.getAttribute('data-wa-msg')));
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener');
      el.addEventListener('click', function () {
        track('whatsapp_click', {
          link_location: el.getAttribute('data-wa-source') || 'desconhecido'
        });
      });
    });
  }

  /* ------------------------------------------------------------------
   * Navegação
   * ------------------------------------------------------------------ */
  function initNav() {
    var header = document.querySelector('.site-header');
    var toggle = document.querySelector('.nav-toggle');
    var nav = document.getElementById('menu');

    function setOpen(open) {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
      nav.classList.toggle('is-open', open);
    }

    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        setOpen(toggle.getAttribute('aria-expanded') !== 'true');
      });
      nav.addEventListener('click', function (e) {
        if (e.target.closest('a')) setOpen(false);
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
      });
    }

    var onScroll = function () { header && header.classList.toggle('is-scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Destaca o item do menu da seção visível
    if ('IntersectionObserver' in window) {
      var links = {};
      document.querySelectorAll('.nav ul a[href^="#"]').forEach(function (a) { links[a.hash.slice(1)] = a; });
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          var link = links[entry.target.id];
          if (!link) return;
          if (entry.isIntersecting) {
            Object.keys(links).forEach(function (k) { links[k].classList.remove('is-active'); });
            link.classList.add('is-active');
          }
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      Object.keys(links).forEach(function (id) {
        var section = document.getElementById(id);
        if (section) obs.observe(section);
      });
    }
  }

  /* ------------------------------------------------------------------
   * Animação de entrada
   * ------------------------------------------------------------------ */
  function initReveal() {
    if (!('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var els = document.querySelectorAll('.section-head, .card, .plan, .gallery .media, .split > *');
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); obs.unobserve(entry.target); }
      });
    }, { threshold: 0.12 });
    els.forEach(function (el) { el.classList.add('reveal'); obs.observe(el); });
  }

  /* ------------------------------------------------------------------
   * Formulário de contato
   * ------------------------------------------------------------------ */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var turnstileWidget = null;

  function loadTurnstile() {
    if (!cfg.turnstileSiteKey) return;
    window.onTurnstileLoad = function () {
      turnstileWidget = window.turnstile.render('#turnstile', {
        sitekey: cfg.turnstileSiteKey,
        theme: 'dark',
        language: 'pt-br'
      });
    };
    var s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTurnstileLoad&render=explicit';
    s.async = true;
    s.defer = true;
    document.head.appendChild(s);
  }

  function validate(form) {
    var errors = {};
    var nome = form.nome.value.trim();
    var email = form.email.value.trim();
    var assunto = form.assunto.value.trim();
    var mensagem = form.mensagem.value.trim();

    if (nome.length < 2) errors.nome = 'Informe seu nome.';
    if (!email) errors.email = 'Informe seu e-mail.';
    else if (!EMAIL_RE.test(email)) errors.email = 'Informe um e-mail válido.';
    if (assunto.length < 3) errors.assunto = 'Informe o assunto.';
    if (mensagem.length < 10) errors.mensagem = 'Escreva uma mensagem com pelo menos 10 caracteres.';
    if (!form.consentimento.checked) errors.consentimento = 'É necessário concordar para enviarmos o retorno.';

    ['nome', 'email', 'assunto', 'mensagem', 'consentimento'].forEach(function (name) {
      var input = form[name];
      var msg = document.getElementById(name + '-erro');
      if (errors[name]) {
        input.setAttribute('aria-invalid', 'true');
        msg.textContent = errors[name];
      } else {
        input.removeAttribute('aria-invalid');
        msg.textContent = '';
      }
    });

    return {
      ok: Object.keys(errors).length === 0,
      firstError: Object.keys(errors)[0],
      data: { nome: nome, email: email, assunto: assunto, mensagem: mensagem }
    };
  }

  function initForm() {
    var form = document.getElementById('contact-form');
    if (!form) return;
    var status = form.querySelector('.form-status');
    var button = form.querySelector('button[type="submit"]');
    var startedAt = Date.now();

    loadTurnstile();

    function setStatus(text, type) {
      status.textContent = text;
      status.className = 'form-status' + (type ? ' is-' + type : '');
    }

    // Revalida o campo ao sair dele, depois da primeira tentativa
    var attempted = false;
    form.addEventListener('focusout', function () { if (attempted) validate(form); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      attempted = true;
      setStatus('');

      var result = validate(form);
      if (!result.ok) {
        form[result.firstError].focus();
        setStatus('Confira os campos destacados.', 'error');
        return;
      }

      if (cfg.previewMode) {
        setStatus('Esta é uma prévia do site: o envio do formulário será ativado no site oficial. Por enquanto, fale com a gente pelo WhatsApp 💜', 'success');
        return;
      }

      var payload = result.data;
      payload.website = form.website.value;            // honeypot
      payload.elapsedMs = Date.now() - startedAt;      // tempo de preenchimento
      payload.consentimento = true;
      if (cfg.turnstileSiteKey) {
        payload.turnstileToken = window.turnstile && turnstileWidget !== null
          ? window.turnstile.getResponse(turnstileWidget) : '';
        if (!payload.turnstileToken) {
          setStatus('Confirme a verificação de segurança antes de enviar.', 'error');
          return;
        }
      }

      button.disabled = true;
      button.textContent = 'Enviando…';

      fetch(cfg.contactEndpoint || '/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (body) {
            return { ok: res.ok, body: body };
          });
        })
        .then(function (r) {
          if (r.ok) {
            form.reset();
            attempted = false;
            startedAt = Date.now();
            setStatus('Mensagem enviada! Retornaremos em breve.', 'success');
            track('generate_lead', { form_name: 'contato' });
          } else {
            setStatus(r.body.error || 'Não foi possível enviar agora. Tente novamente ou fale pelo WhatsApp.', 'error');
            track('form_error', { form_name: 'contato' });
          }
        })
        .catch(function () {
          setStatus('Falha de conexão. Verifique sua internet ou fale conosco pelo WhatsApp.', 'error');
        })
        .finally(function () {
          button.disabled = false;
          button.textContent = 'Enviar mensagem';
          if (window.turnstile && turnstileWidget !== null) window.turnstile.reset(turnstileWidget);
        });
    });
  }

  /* ------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', function () {
    var ano = document.getElementById('ano');
    if (ano) ano.textContent = new Date().getFullYear();
    initConsent();
    initWhatsApp();
    initNav();
    initReveal();
    initForm();
  });
})();
