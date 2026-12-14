import nodemailer from "nodemailer";
import type { ConfiguracaoEmail } from "../config/email.js";
import { env } from "../config/env.js";

export async function enviarEmailDaLoja(config: ConfiguracaoEmail, destinatario: string, assunto: string, texto: string, messageId?: string) {
    const transporte = nodemailer.createTransport({
        host: config.host, port: config.port, secure: config.port === 465,
        requireTLS: true, auth: { user: config.user, pass: config.password },
        connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000,
        disableFileAccess: true, disableUrlAccess: true
    });
    const resultado = await transporte.sendMail({
        from: { name: env.APP_NOME, address: config.remetente },
        to: { address: destinatario, name: "" },
        subject: assunto,
        text: texto,
        ...(messageId ? { messageId } : {})
    });
    if (!resultado.accepted.length) throw new Error("E-mail não aceito pelo provedor.");
}
