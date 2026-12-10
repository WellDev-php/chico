import AuthService from "../services/auth.service.js";
import DemoService from "../services/demo.service.js";

export const signupController = async (req, res) => {
  try {
    const { name, email, password, farmName } = req.body;
    const result = await AuthService.signup({
      name,
      email,
      password,
      farmName,
    });
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.message });
  }
};

export const loginController = async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await AuthService.login({ email, password });
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.message });
  }
};

export const forgotPasswordController = async (req, res) => {
  try {
    const { email } = req.body;
    await AuthService.forgotPassword({ email });
    // Resposta sempre genérica para não permitir enumeração de e-mails
    res.status(200).json({
      success: true,
      message:
        "Se houver uma conta com este e-mail, enviaremos as instruções de redefinição.",
    });
  } catch (error) {
    res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.message });
  }
};

export const resetPasswordController = async (req, res) => {
  try {
    // token pode vir no body ou na URL (?token=) — aceitamos os dois
    const token = req.body.token || req.query.token;
    const { password } = req.body;
    const result = await AuthService.resetPassword({ token, password });
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.message });
  }
};

export const meController = async (req, res) => {
  try {
    // req.user é populado pelo authMiddleware
    const user = await AuthService.getMe(req.user._id);
    res.status(200).json({ success: true, data: user });
  } catch (error) {
    res
      .status(error.statusCode || 500)
      .json({ success: false, message: error.message });
  }
};

export const demoController = async (req, res) => {
  try {
    const result = await DemoService.entrarComoVisitante();
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    if (!error.isOperational) console.error(error);
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.isOperational ? error.message : "Erro interno do servidor",
    });
  }
};
