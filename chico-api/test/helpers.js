// Substitui métodos de um objeto (ex.: repositórios singleton) durante um teste
// e devolve uma função que restaura os originais.
export function stub(target, overrides) {
  const originais = {};
  for (const [nome, fn] of Object.entries(overrides)) {
    originais[nome] = target[nome];
    target[nome] = fn;
  }
  return () => Object.assign(target, originais);
}

// Resposta HTTP falsa para testar middlewares isoladamente.
export function fakeRes() {
  const res = { statusCode: 200, body: undefined };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (body) => {
    res.body = body;
    return res;
  };
  return res;
}

// Coleção em memória para testes de service: guarda o que foi criado/salvo.
export function colecao(iniciais = []) {
  const itens = [...iniciais];
  let seq = itens.length;
  return {
    itens,
    porId: (id) => itens.find((i) => String(i._id) === String(id)) ?? null,
    criar: async (data) => {
      const doc = { _id: `id-${++seq}`, ...data };
      itens.push(doc);
      return doc;
    },
    salvar: async (doc) => doc
  };
}

// Executa fn com os stubs aplicados e restaura tudo ao final.
export async function comStubs(pares, fn) {
  const restauradores = pares.map(([alvo, overrides]) => stub(alvo, overrides));
  try {
    return await fn();
  } finally {
    restauradores.reverse().forEach((r) => r());
  }
}
