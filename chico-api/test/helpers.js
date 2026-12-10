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
