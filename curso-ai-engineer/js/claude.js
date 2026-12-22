// Acesso ao que o artefato oferece além da página: perguntar ao Claude, baixar arquivo.
// Tudo aqui pode faltar (fora do claude.ai, sem permissão, plano sem o recurso):
// quem chama trata null como "recurso indisponível" e esconde o botão.

const cache = new Map();

/** Resolve a capacidade ou null. Nunca rejeita. */
export function usar(nome) {
  if (!cache.has(nome)) {
    const p = (async () => {
      try { return (await window.claude?.use?.(nome)) ?? null; } catch { return null; }
    })();
    cache.set(nome, p);
  }
  return cache.get(nome);
}

/** Mensagem para a pessoa a partir do código de erro de sample(). */
export function textoDoErro(e) {
  switch (e?.code) {
    case 'cancelled': return '';
    case 'not_granted': return 'Para usar esta parte, permita que a página pergunte ao Claude quando o pedido aparecer.';
    case 'sampling_disabled':
    case 'not_declared':
    case 'capability_disabled':
    case 'capability_removed':
    case 'tools_unavailable': return 'Este recurso não está disponível nesta conta ou neste aplicativo.';
    case 'rate_limited': return e.reason === 'usage_limit'
      ? 'Você chegou ao limite de uso do Claude por agora. Tente de novo mais tarde.'
      : 'Muitos pedidos em pouco tempo. Espere um pouco e tente de novo.';
    case 'session_expired': return 'A sessão expirou. Entre de novo no Claude e recarregue a página.';
    case 'refused': return 'O Claude não respondeu a este pedido. Mude o texto e tente de novo.';
    case 'empty_completion': return 'Não veio resposta. Simplifique o pedido e tente de novo.';
    case 'invalid_json': return 'A resposta não veio no formato esperado. Tente de novo.';
    case 'prompt_too_large': return 'O texto ficou grande demais. Encurte e tente de novo.';
    default: return 'A resposta foi interrompida por uma falha de conexão. Tente de novo.';
  }
}

/** Erros depois dos quais não adianta mostrar o recurso de novo nesta visita. */
export function erroDefinitivo(e) {
  return ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(e?.code);
}
