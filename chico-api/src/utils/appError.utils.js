// Erro operacional (esperado) que carrega o status HTTP correto.
// Erros sem isOperational são tratados como bug e viram 500 genérico.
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