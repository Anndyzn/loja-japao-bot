import { env } from "../config/env.js";
import { enviarEmailDaLoja } from "./email.service.js";

// Credenciais e links nunca sao registrados nos logs.
export const emailRecuperacao = {
    disponivel: () => env.EMAIL_RECUPERACAO !== null,
    async enviar(destinatario: string, token: string) {
        const config = env.EMAIL_RECUPERACAO;
        if (!config) throw new Error("E-mail de recuperacao nao configurado");
        const link = new URL("/loja/conta", config.origem);
        link.hash = "recuperacao=" + token;
        await enviarEmailDaLoja(config, destinatario, "Redefina sua senha - " + env.APP_NOME,
            "Recebemos um pedido para redefinir a senha da sua conta.\n\n" + link.href +
                "\n\nO link vale por 30 minutos e so pode ser usado uma vez. Depois de salvar a nova senha, entre novamente na loja." +
                "\nSe voce nao solicitou a troca, ignore este e-mail. Sua senha continua a mesma."
        );
    }
};
