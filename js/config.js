/**
 * Configurações do site — edite aqui, sem mexer no restante do código.
 * Nada aqui é secreto: este arquivo é público. A chave do Resend fica
 * apenas como secret no Cloudflare (veja README).
 */
window.SITE_CONFIG = {
  // PRÉVIA no GitHub Pages: o formulário não envia (não há Worker aqui)
  previewMode: true,

  // Número do WhatsApp com DDI + DDD, só dígitos. Ex.: 5511987654321
  whatsappNumber: '5511973150980',

  // Mensagem padrão (cada botão pode sobrescrever com data-wa-msg)
  whatsappMessage: 'Olá! Vim pelo site da Treinna Fit e gostaria de mais informações 💜',

  // ID de medição do Google Analytics 4 (ex.: G-XXXXXXXXXX). Vazio = desativado.
  ga4Id: '',

  // Site key pública do Cloudflare Turnstile. Vazio = desativado.
  turnstileSiteKey: '',

  // Endpoint do Worker que processa o formulário
  contactEndpoint: '/api/contact'
};
