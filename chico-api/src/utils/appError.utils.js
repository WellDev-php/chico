// Erro operacional que carrega o status HTTP correto.
// Resolve o problema do "400 pra tudo" que vimos nos controllers.
export default class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true; // distingue erro esperado de bug
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}